import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
it("isolates owners, guards revisions and denies anonymous reads", async () => {
  const p = new PGlite();
  await p.exec(
    "create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');create role authenticated;create role anon;create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;grant usage on schema auth to authenticated;",
  );
  await p.exec(readFileSync("supabase/migrations/001_core.sql", "utf8"));
  await p.exec(`create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
 create table storage.objects(bucket_id text,name text);
 create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated; grant all on storage.objects to authenticated;`);
  await p.exec(readFileSync("supabase/migrations/002_storage.sql", "utf8"));
  await p.exec(readFileSync("supabase/migrations/003_domains.sql", "utf8"));
  await p.exec(
    "set role authenticated;set app.uid='00000000-0000-0000-0000-000000000001'",
  );
  const q = () =>
    p.query(
      'select public.save_record(\'{"id":"a","kind":"note","title":"private","tags":"a,b"}\',0)::int as v',
    );
  expect((await q()).rows).toEqual([{ v: 1 }]);
  expect((await q()).rows).toEqual([{ v: 0 }]);
  await p.exec(`select public.save_record('{"id":"b","kind":"book","title":"Test","collection":"A,B,A"}',0);
 insert into storage.objects values ('intellect-books',auth.uid()::text||'/'||repeat('a',64));`);
  expect((await p.query("select * from public.collections")).rows).toHaveLength(
    2,
  );
  await p.exec("set app.uid='00000000-0000-0000-0000-000000000002'");
  expect((await p.query("select * from public.records")).rows).toHaveLength(0);
  expect(
    (await p.query("update public.records set title='c' returning id")).rows,
  ).toHaveLength(0);
  expect((await p.query("select * from public.collections")).rows).toHaveLength(
    0,
  );
  expect((await p.query("select * from storage.objects")).rows).toHaveLength(0);
  await expect(
    p.query(
      "insert into storage.objects values ('intellect-books','00000000-0000-0000-0000-000000000001/'||repeat('a',64))",
    ),
  ).rejects.toThrow();
  await expect(
    p.query(
      "select public.delete_my_intellect_account('00000000-0000-0000-0000-000000000001')",
    ),
  ).rejects.toThrow();
  await expect(
    p.query(
      "insert into public.records(owner_id,id,kind,title,payload) values('00000000-0000-0000-0000-000000000001','z','book','x','{}')",
    ),
  ).rejects.toThrow();
  await p.exec("set role anon");
  await expect(p.query("select * from public.records")).rejects.toThrow();
  await p.close();
}, 30000);
