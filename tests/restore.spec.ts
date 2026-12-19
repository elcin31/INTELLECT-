import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { zipSync, unzipSync } from "fflate";
import type { Entry } from "../lib/model";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const damaged =
  "Копия повреждена или скачана не полностью. Выберите другой файл резервной копии.";

async function restore(p: Page, buffer: Buffer, name = "test.intellect") {
  await p.goto("/#profile");
  const input = p.locator('input[accept=".intellect"]');
  await input.waitFor({ state: "attached" });
  p.once("dialog", (d) => d.accept());
  await input.setInputFiles({
    name,
    buffer,
    mimeType: "application/octet-stream",
  });
  const status = p.locator(".toast");
  await status.waitFor();
  return status.innerText();
}

// Independent v1 fixture: four-byte big-endian size followed by a UTF-8 manifest.
function v1(json: string) {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(Buffer.byteLength(json));
  return Buffer.concat([size, Buffer.from(json)]);
}

test("v1 note survives a truncated JSON manifest", async ({ page }) => {
  const note = {
    kind: "note",
    id: "old-note",
    title: "Старая запись",
    body: "До восстановления",
    rev: 0,
    created: 1,
    updated: 1,
  };
  const json = JSON.stringify({ version: 1, items: [note], files: [] });
  expect(await restore(page, v1(json))).toBe("Готово");
  await page.reload();
  const error = await restore(page, v1(json).subarray(0, -5));
  await page.goto("/#notes");
  await expect(page.locator(".prose")).toContainText(note.body);
  expect(error).toBe(damaged);
});

// Compare every row and the bytes of each small fixture, including after reload.
function snapshot(p: Page) {
  return p.evaluate(async () => {
    const read = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const db = await read(indexedDB.open("intellect-device"));
    try {
      const tx = db.transaction(["items", "files", "conflicts"]);
      const [items, files, conflicts] = await Promise.all(
        ["items", "files", "conflicts"].map((k) =>
          read(tx.objectStore(k).getAll()),
        ),
      );
      return {
        items: items as Entry[],
        conflicts,
        files: await Promise.all(
          files.map(async ({ data, ...file }) => ({
            ...file,
            type: data.type,
            bytes: Array.from(new Uint8Array(await data.arrayBuffer())),
          })),
        ),
      };
    } finally {
      db.close();
    }
  });
}

test("EPUB backup round-trip, duplicate and damaged files preserve all rows", async ({
  playwright,
  browserName,
  baseURL,
}) => {
  // A new temporary on-disk profile per launch permits IndexedDB Blobs in WebKit.
  const launch = () =>
    playwright[browserName].launchPersistentContext("", {
      baseURL,
      acceptDownloads: true,
      executablePath:
        browserName === "chromium"
          ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
          : undefined,
    });
  const fixture = "tests/fixtures/text3.epub";
  const epub = await readFile(fixture);
  let context = await launch();
  try {
    const p = context.pages()[0];
    await p.goto("/#library");
    await button(p, "Добавить книгу").click();
    await p.locator("dialog input[type=file]").setInputFiles(fixture);
    await expect(p.locator("dialog")).toContainText("✓ EPUB 3");
    await button(p, "Открыть библиотеку").click();
    await p.locator(".tile .plain").first().click();
    const reader = p.locator(".readscroll[data-ready]");
    await reader.waitFor();
    await button(p, "Далее").click();
    await expect(reader).toContainText("Глава 2");
    await reader.evaluate((el) => (el.scrollTop = 720));
    await expect
      .poll(
        async () =>
          (await snapshot(p)).items.find((x) => x.kind === "book")?.offset ?? 0,
      )
      .toBeGreaterThan(0);
    await button(p, "В библиотеку").click();
    await p.goto("/#notes");
    await button(p, "Создать").click();
    await p.getByLabel("Название", { exact: true }).fill("Тезис");
    await p.getByLabel("Текст", { exact: true }).fill("Синтетический ответ");
    await button(p, "Сохранить").click();
    await button(p, "Создать карточку").click();
    await button(p, "Сохранить").click();
    await expect(p.locator("dialog")).toHaveCount(0);
    await p.goto("/#profile");
    const download = p.waitForEvent("download");
    await button(p, "Скачать копию").click();
    const exported = await download;
    expect(exported.suggestedFilename()).toMatch(/\.intellect$/);
    const copy = await readFile(await exported.path());
    // ZIP is an external transport only. The application's v1 file stays intact.
    const archive = Buffer.from(zipSync({ "test.intellect": copy }));
    const unpacked = Buffer.from(unzipSync(archive)["test.intellect"]);
    expect(unpacked.equals(copy)).toBe(true);
    const at = 4 + copy.readUInt32BE();
    expect(copy.subarray(at).equals(epub)).toBe(true);
    const original = await snapshot(p);
    for (const k of ["book", "note", "card"])
      expect(original.items.filter((x) => x.kind === k)).toHaveLength(1);
    const book = original.items.find((x) => x.kind === "book")!;
    expect(book.chapter).toBe(1);
    expect(book.progress).toBeGreaterThan(0);
    await context.close();
    context = await launch();
    const fresh = context.pages()[0];
    expect(await restore(fresh, unpacked)).toBe("Готово");
    await fresh.reload();
    await fresh
      .locator('input[accept=".intellect"]')
      .waitFor({ state: "attached" });
    const restored = await snapshot(fresh);
    expect(restored).toEqual(original);
    expect(await restore(fresh, copy)).toContain("нужно пустое пространство");
    expect(await snapshot(fresh)).toStrictEqual(restored);
    const manifest = copy.subarray(4, at - 2);
    for (const [name, bytes] of [
      ["header.intellect", copy.subarray(0, 2)],
      ["manifest.intellect", copy.subarray(0, at - 2)],
      ["syntax.intellect", v1(manifest.toString())],
      ["payload.intellect", copy.subarray(0, -12)],
      ["broken.json", manifest],
      ["broken.zip", archive.subarray(0, -12)],
    ] as const) {
      await fresh.reload();
      expect(await restore(fresh, bytes, name), name).toBe(damaged);
      expect(await snapshot(fresh), name).toStrictEqual(restored);
    }
    await fresh.reload();
    await button(fresh, "Скачать копию").waitFor();
    await fresh.goto("/#memory");
    await expect(fresh.locator("main")).toContainText("Тезис");
    await fresh.goto("/#notes");
    await expect(fresh.locator(".prose")).toContainText("Синтетический ответ");
    await fresh.goto("/#home");
    await button(fresh, "Продолжить чтение").click();
    const resumed = fresh.locator(".readscroll[data-ready]");
    await expect(resumed).toContainText("Глава 2");
    await expect
      .poll(() => resumed.evaluate((el) => el.scrollTop))
      .toBeCloseTo(720, -1);
  } finally {
    await context.close();
  }
});
