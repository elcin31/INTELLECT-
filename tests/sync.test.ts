import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { it, expect, vi } from "vitest";
import Dexie from "dexie";
import { db, save, patch, switchDB } from "../lib/db";
import { sync, resolveConflict } from "../lib/sync";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
vi.mock("../lib/auth", () => ({
  cloud: {
    auth: {
      getSession: async () => ({
        data: {
          session: {
            user: { id: "00000000-0000-0000-0000-000000000001" },
            access_token: "test-only",
          },
        },
      }),
    },
  },
}));
it("synchronizes two isolated IndexedDB stores with PostgreSQL and resolves a concurrent edit", async () => {
  const id = "00000000-0000-0000-0000-000000000001";
  const sql = new PGlite();
  await sql.exec(
    "create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('00000000-0000-0000-0000-000000000001');create role authenticated;create role anon;create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;grant usage on schema auth to authenticated;",
  );
  await sql.exec(readFileSync("supabase/migrations/001_core.sql", "utf8"));
  await sql.exec("set role authenticated");
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("location", { hash: "" });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://fixture.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "non-secret");
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, options: RequestInit) => {
      const request = new Request(input, options);
      const url = new URL(request.url);
      if (url.origin !== "https://fixture.invalid")
        throw Error("Network disabled");
      if (url.pathname === "/rest/v1/rpc/save_record") {
        const { doc, expected } = await request.json();
        const result = await sql.query<{ rev: number }>(
          "select public.save_record($1::jsonb,$2)::int as rev",
          [JSON.stringify(doc), expected],
        );
        return Response.json(result.rows[0].rev);
      }
      if (url.pathname === "/rest/v1/records")
        return Response.json(
          (
            await sql.query(
              "select id,title,kind,payload,deleted,revision::int from public.records order by id",
            )
          ).rows,
        );
      throw Error("Unexpected request");
    },
  );
  const devices = [new IDBFactory(), new IDBFactory()];
  function device(index: number) {
    switchDB("device");
    Dexie.dependencies.indexedDB = devices[index];
    switchDB(id);
  }
  try {
    device(0);
    const record = await save({ kind: "note", title: "Original" });
    await save({ kind: "journal", title: "Private" });
    expect(await sync()).toBe(true);
    expect((await db.items.get(record.id))?.dirty).toBe(false);
    device(1);
    await sync();
    expect((await db.items.toArray()).map((x) => x.title)).toEqual([
      "Original",
    ]);
    vi.stubGlobal("navigator", { onLine: false });
    await patch(record.id, { title: "Offline" });
    expect(await sync()).toBe(false);
    vi.stubGlobal("navigator", { onLine: true });
    device(0);
    await patch(record.id, { title: "Online" });
    await sync();
    device(1);
    await sync();
    const conflict = await db.conflicts.get(record.id);
    expect(conflict?.title).toBe("Online");
    expect((await db.items.get(record.id))?.title).toBe("Offline");
    await resolveConflict(conflict!, true);
    await sync();
    device(0);
    await sync();
    expect((await db.items.get(record.id))?.title).toBe("Offline");
    switchDB("another");
    await expect(sync()).rejects.toThrow();
    expect(await db.items.count()).toBe(0);
  } finally {
    await sql.close();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
}, 60000);
it("migrates a local Dexie v1 database without losing books", async () => {
  const { Library } = await import("../lib/db");
  const old = new Dexie("intellect-upgrade");
  old.version(1).stores({
    items: "id,kind,updated,parent,due,hash,[kind+updated]",
    files: "id",
  });
  await old
    .table("items")
    .put({ id: "preserved", title: "Текст", kind: "book" });
  old.close();
  const upgraded = new Library("upgrade");
  expect((await upgraded.items.get("preserved"))?.title).toBe("Текст");
  expect(await upgraded.conflicts.count()).toBe(0);
  upgraded.close();
});
it("rolls back both stores after a simulated quota failure and permits retry", async () => {
  const { importBook } = await import("../lib/formats");
  const file = new File(["Локальный тест"], "Квота.txt", {
    type: "text/plain",
  });
  const before = await db.files.count();
  vi.spyOn(db.items, "put").mockRejectedValueOnce(
    new DOMException("Storage full", "QuotaExceededError"),
  );
  await expect(importBook(file)).rejects.toMatchObject({
    name: "QuotaExceededError",
  });
  expect(await db.files.count()).toBe(before);
  const entry = await importBook(file);
  expect((await db.files.get(entry.id))?.name).toBe("Квота.txt");
  vi.restoreAllMocks();
});
