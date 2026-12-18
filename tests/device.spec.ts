import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test("Mobile library import and persistence", async ({ page: p }) => {
  const requests: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("invalid.invalid")) requests.push(r.url());
  });
  await p.goto("/");
  await p.locator(".bottom").getByText("Библиотека").click();
  const file = {
    name: "Пример.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Сохранить текст. ".repeat(3500)),
  };
  await p.getByText("Добавить книгу", { exact: true }).click();
  await p
    .locator("dialog input[type=file]")
    .setInputFiles(["tests/fixtures/text3.epub", "tests/fixtures/sample3.pdf"]);
  await expect(p.locator("dialog")).toContainText("✓ PDF sample 3");
  await p
    .locator("dialog input[type=file]")
    .setInputFiles([
      file,
      file,
      {
        name: "Bad.epub",
        mimeType: "application/epub+zip",
        buffer: Buffer.from("bad"),
      },
    ]);
  await expect(p.locator("dialog")).toContainText("Bad.epub");
  await expect(p.locator("dialog")).toContainText("Уже есть");
  await p.getByText("Открыть библиотеку").click();
  for (const name of ["PDF sample 3", "EPUB 3", "Пример"]) {
    await p
      .locator(".tile")
      .filter({ hasText: name })
      .locator("button")
      .first()
      .click();
    if (name.startsWith("PDF")) {
      await expect(p.locator(".pdf canvas")).toBeVisible();
      await expect(p.locator(".textLayer")).toContainText("Knowledge");
    } else
      await expect(p.locator("article")).toContainText(
        name === "Пример" ? "Сохранить" : "Наука",
      );
    if (name === "Пример") {
      await p
        .locator(".readscroll[data-ready]")
        .evaluate((el) => (el.scrollTop = 950));
      await p.waitForTimeout(600);
      await p.reload();
      await expect
        .poll(() => p.locator(".readscroll").evaluate((el) => el.scrollTop))
        .toBeGreaterThan(800);
    }
    await p.goto("/#library");
    await expect(p.locator("h1")).toHaveText("Библиотека");
  }
  expect(requests).toEqual([]);
  await p.locator(".bottom").getByText("Знания").click();
  await p.locator("dialog").getByText("Заметки").click();
  await expect(p.locator("h1")).toHaveText("Заметки");
});
test("PWA cold offline navigation with book and reconnection", async ({
  page: p,
  context: c,
}) => {
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  await expect(p.locator("article")).toBeVisible();
  await expect
    .poll(() => p.evaluate(() => !!navigator.serviceWorker.controller), {
      timeout: 30000,
    })
    .toBe(true);
  const url = p.url();
  await p.close();
  await c.setOffline(true);
  const reader = await c.newPage();
  await reader.goto(url);
  await expect(reader.locator("article")).toContainText("чудная ночь");
  await reader.goto("/#notes");
  await expect(reader.locator("h1")).toHaveText("Заметки");
  await expect(reader.locator('[aria-label="Без сети"]')).toBeVisible();
  await c.setOffline(false);
  await expect(reader.locator('[aria-label="Без сети"]')).toHaveCount(0);
});
test("Large library and bounded network", async ({ page: p }) => {
  await p.goto("/");
  await p.locator(".hero").waitFor();
  await p.evaluate(
    () =>
      new Promise<void>((ok, fail) => {
        const req = indexedDB.open("intellect-device");
        req.onsuccess = () => {
          const tx = req.result.transaction("items", "readwrite");
          const table = tx.objectStore("items");
          for (let i = 0; i < 2000; i++) {
            const common = { created: i + 1, updated: i + 1, rev: 0 };
            table.put({
              ...common,
              kind: "book",
              id: "book-" + i,
              title: "Книга " + i,
              status: "0",
              author: "Автор " + i,
              progress: 0,
            });
            table.put({
              ...common,
              kind: "concept",
              id: "idea-" + i,
              title: "Тема " + i,
              parent: "book-" + i,
            });
          }
          tx.oncomplete = () => {
            req.result.close();
            ok();
          };
          tx.onerror = () => fail(tx.error);
        };
      }),
  );
  await p.reload();
  await p.locator(".hero").waitFor();
  await p.goto("/#library");
  await p.locator("input[type=search]").fill("Книга 1581");
  await expect(p.locator(".tile").first()).toContainText("Книга 1581");
  await p.goto("/#graph");
  await expect(p.locator(".graphlayout")).toContainText("350");
  await p.getByLabel("Найти узел").fill("Тема 1723");
  await expect(p.locator(".graphlayout")).toContainText("Узлы · 1");
  await expect(p.locator(".map")).toBeVisible();
});
