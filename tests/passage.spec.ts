import { readFile } from "node:fs/promises";
import { strToU8, unzipSync, zipSync } from "fflate";
import { expect, test as base, type Page } from "@playwright/test";

const quote = "Зелёный маяк на мысе";
async function fixture() {
  const files = unzipSync(await readFile("tests/fixtures/text3.epub"));
  // Short and long paragraphs reflow at different rates.
  files["c1.xhtml"] = strToU8(`<html xmlns="http://www.w3.org/1999/xhtml"><body>
    <h1>Глава 2</h1>
    ${"<p>Штиль.</p>".repeat(100)}
    <p>${quote}</p>
    <p>${"Над бухтой медленно рассеивался туман. ".repeat(380)}</p>
  </body></html>`);
  return {
    name: "passage.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(zipSync(files)),
  };
}

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const ready = (p: Page) => p.locator(".readscroll[data-ready]");

async function measure(page: Page, select = false) {
  return ready(page).evaluate(
    (viewport, { phrase, select }) => {
      const node = viewport.querySelector("article > div")!.firstChild!;
      const text = node.textContent!;
      const at = text.indexOf(phrase);
      if (at < 0 || at !== text.lastIndexOf(phrase))
        throw Error("Expected one unique phrase");
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + phrase.length);
      const box = viewport.getBoundingClientRect();
      if (select) {
        viewport.scrollTop += range.getBoundingClientRect().top - box.top - 210;
        const selection = getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
      }
      const lines = Array.from(range.getClientRects()).filter(
        (r) => r.width > 0,
      );
      return {
        lines: lines.map((r) => [
          Math.round(r.top - box.top),
          Math.round(r.bottom - box.top),
        ]),
        height: box.height,
        visible:
          lines.length > 0 &&
          lines.every(
            (r) =>
              r.top >= box.top &&
              r.bottom <= box.bottom &&
              r.left >= box.left &&
              r.right <= box.right,
          ),
        scroll: viewport.scrollTop,
      };
    },
    { phrase: quote, select },
  );
}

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
