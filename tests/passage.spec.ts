import { expect, test as base } from "@playwright/test";
import { button, fixture, measure, quote, ready } from "./epub-fixture";

// Disposable disk-backed contexts support IndexedDB file storage in WebKit.
const test = base.extend({
  page: async ({ playwright, browserName, baseURL }, use) => {
    const ctx = await playwright[browserName].launchPersistentContext("", {
      baseURL,
      viewport: { width: 390, height: 760 },
      isMobile: true,
      hasTouch: true,
      executablePath:
        browserName === "chromium"
          ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
          : undefined,
    });
    try {
      await use(ctx.pages()[0]);
    } finally {
      await ctx.close();
    }
  },
});

test("EPUB note shows the selected range after reflow", async ({ page: p }) => {
  await p.goto("/#library");
  await button(p, "Добавить книгу").click();
  await p.locator("dialog input[type=file]").setInputFiles(await fixture());
  await expect(p.locator("dialog")).toContainText("✓ EPUB 3");
  await button(p, "Открыть библиотеку").click();
  await p.locator(".tile .plain").first().click();
  await ready(p).waitFor();
  await button(p, "Далее").click();
  await expect(ready(p)).toContainText("Глава 2");
  await expect(p.locator("article")).toHaveCSS("font-size", "21px");
  const before = await measure(p, true);
  expect(before.scroll).toBeGreaterThan(3000);
  expect(before.visible).toBe(true);
  await p
    .locator(".selection")
    .getByRole("button", { name: "Заметка", exact: true })
    .click();
  await expect(p.getByLabel("Текст", { exact: true })).toHaveValue(quote);
  await p.getByLabel("Название", { exact: true }).fill("Маяк");
  await button(p, "Сохранить").click();
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.setViewportSize({ width: 320, height: 760 });
  await button(p, "Настройки чтения").click();
  await p.getByRole("slider", { name: /Размер/ }).press("End");
  await expect(p.locator("article")).toHaveCSS("font-size", "36px");
  await button(p, "Закрыть").click();
  await button(p, "В библиотеку").click();
  await p.locator('.bottom a[href="#notes"]').click();
  await expect(p.locator(".prose")).toContainText(quote);
  await p.getByText(/^К месту в книге/).click();
  await expect(ready(p)).toContainText("Глава 2");
  await expect(p.locator("article")).toHaveCSS("font-size", "36px");
  const after = await measure(p);
  console.log(JSON.stringify({ before, after }));
  expect(after.visible, JSON.stringify(after)).toBe(true);

  // Compare the original fractional URL with an edited note that now
  // contains text found repeatedly elsewhere in this chapter.
  const legacy = p.url().split("/").slice(0, -1).join("/");
  await button(p, "В библиотеку").click();
  await p.goto(legacy);
  await expect(ready(p)).toContainText("Глава 2");
  const fallback = await measure(p);
  expect(fallback.visible).toBe(false);
  await button(p, "В библиотеку").click();
  await p.locator('.bottom a[href="#notes"]').click();
  // Model a pre-1.3 note without a separate source excerpt. Keep the
  // new note intact so we also check that the correct record is selected.
  await p.evaluate(async () => {
    const read = <T>(r: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    const db = await read(indexedDB.open("intellect-device"));
    const store = db.transaction("items", "readwrite").objectStore("items");
    const old = await read(store.index("kind").get("note"));
    delete old.example;
    await read(store.add({ ...old, id: "legacy", title: "Старая заметка" }));
    db.close();
  });
  await p.goto("/#notes/legacy");
  await p.reload();
  await expect(p.locator(".readingnote h2")).toHaveText("Старая заметка");
  await button(p, "Редактировать").click();
  await p.getByLabel("Текст", { exact: true }).fill("Штиль.");
  await button(p, "Сохранить").click();
  await expect(p.locator(".prose")).toContainText("Штиль.");
  await p.getByText(/^К месту в книге/).click();
  await expect(ready(p)).toContainText("Глава 2");
  await expect(p.locator(".toast")).toContainText("примерное место");
  expect(Math.abs((await measure(p)).scroll - fallback.scroll)).toBeLessThan(3);
});

test("PDF navigation and TXT reading smoke", async ({ page: p }) => {
  await p.goto("/#library");
  await button(p, "Добавить книгу").click();
  const input = p.locator("dialog input[type=file]");
  await input.setInputFiles("tests/fixtures/sample3.pdf");
  await expect(p.locator("dialog")).toContainText("✓ PDF sample 3");
  await input.setInputFiles({
    name: "Текст.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Открытая книга. ".repeat(600)),
  });
  await expect(p.locator("dialog")).toContainText("✓ Текст");
  await button(p, "Открыть библиотеку").click();
  const open = (title: string) =>
    p
      .locator(".tile")
      .filter({ hasText: title })
      .locator(".plain")
      .first()
      .click();
  await open("PDF sample 3");
  await expect(ready(p).locator(".textLayer")).toContainText(
    "Knowledge and education 0",
  );
  await button(p, "Далее").click();
  await expect(ready(p).locator(".pdf canvas")).toBeVisible();
  await expect(ready(p).locator(".textLayer")).toContainText(
    "Knowledge and education 1",
  );
  await button(p, "В библиотеку").click();
  await open("Текст");
  await expect(ready(p)).toContainText("Открытая книга.");
});
