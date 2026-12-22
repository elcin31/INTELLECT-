import { test, expect } from "@playwright/test";
import { strToU8, strFromU8, zipSync, unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { button, fixture, measure, quote, ready } from "./epub-fixture";

test("changing a note source preserves the original EPUB and review queue", async ({
  playwright,
  browserName,
  baseURL,
}) => {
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
    const p = ctx.pages()[0],
      first = await fixture(),
      second = unzipSync(first.buffer);
    second["package.opf"] = strToU8(
      strFromU8(second["package.opf"]).replace("EPUB 3", "Книга Б"),
    );
    second["c1.xhtml"] = strToU8(
      strFromU8(second["c1.xhtml"]).replace(quote, "Озеро"),
    );
    await p.goto("/#library");
    await button(p, "Добавить книгу").click();
    await p
      .locator("dialog input[type=file]")
      .setInputFiles([
        first,
        { ...first, name: "second.epub", buffer: Buffer.from(zipSync(second)) },
      ]);
    await expect(p.locator("dialog")).toContainText("✓ Книга Б");
    await button(p, "Открыть библиотеку").click();
    const tile = (title: string) =>
      p.locator(".tile").filter({ hasText: title });
    await tile("EPUB 3").locator(".plain").first().click();
    await ready(p).waitFor();
    await button(p, "Далее").click();
    await expect(ready(p)).toContainText("Глава 2");
    await measure(p, true);
    await p
      .locator(".selection")
      .getByRole("button", { name: "Заметка", exact: true })
      .click();
    await p.getByLabel("Название", { exact: true }).fill("Маяк");
    const comment = "Опора для моряков";
    await p.getByLabel("Текст", { exact: true }).fill(comment);
    const save = async () => {
      await button(p, "Сохранить").click();
      await expect(p.locator("dialog")).toHaveCount(0);
    };
    await save();
    await button(p, "В библиотеку").click();
    await p.goto("/#notes");
    await expect(p.locator(".prose")).toContainText(comment);
    await button(p, "Создать карточку").click();
    await save();
    await button(p, "Редактировать").click();
    await p
      .locator("dialog select")
      .filter({ has: p.locator("option", { hasText: "Книга Б" }) })
      .first()
      .selectOption({ label: "Книга Б" });
    await save();
    await p.reload();
    await expect(p.locator(".readingnote")).toContainText(comment);
    await expect(p.getByText(/^К месту в книге/)).toContainText("EPUB 3", {
      timeout: 3000,
    });
    await p.getByText(/^К месту в книге/).click();
    await expect(ready(p)).toContainText(quote);
    expect((await measure(p)).visible).toBe(true);
    await button(p, "В библиотеку").click();
    const details = async (title: string) =>
      tile(title).getByRole("button", { name: "О книге" }).click();
    await details("Книга Б");
    await expect(p.locator(".book-study")).not.toContainText(comment);
    await expect(button(p, "Повторить по книге")).toHaveCount(0);
    await p.keyboard.press("Escape");
    await details("EPUB 3");
    await expect(p.locator(".book-study")).toContainText(quote);
    const file = p.waitForEvent("download");
    await button(p, "Все записи книги в Markdown").click();
    const md = await readFile(await (await file).path(), "utf8");
    expect(md).toContain("> " + quote);
    expect(md).toContain(comment);
    await button(p, "Повторить по книге").click();
    await expect(p.locator("main")).toContainText("Маяк");
    await p.goto("/#academy");
    await expect(p.locator(".review-today h2 span")).toHaveText("1");
    await expect(p.locator(".book-review")).toContainText("EPUB 3");
    await p.screenshot({
      animations: "disabled",
      path: test.info().outputPath("due.png"),
    });
    await p.locator(".book-review").tap();
    await button(p, "Показать ответ").click();
    await expect(p.locator("main")).toContainText(comment);
    await button(p, "Хорошо").click();
    await expect(p.locator("main")).toContainText("Сейчас повторений нет");
    await p.goto("/#academy");
    await expect(p.locator(".review-today h2 span")).toHaveText("0");
    await p.goto("/#profile");
    const backup = p.waitForEvent("download");
    await button(p, "Скачать копию").click();
    const bytes = await readFile(await (await backup).path());
    const fresh = await playwright[browserName].launchPersistentContext("", {
      baseURL,
      executablePath:
        browserName === "chromium"
          ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
          : undefined,
    });
    try {
      const r = fresh.pages()[0];
      await r.goto("/#profile");
      r.once("dialog", (d) => d.accept());
      await r.locator('input[accept=".intellect"]').setInputFiles({
        name: "copy.intellect",
        mimeType: "application/octet-stream",
        buffer: bytes,
      });
      await expect(r.locator(".toast")).toHaveText("Готово");
      await r.goto("/#notes");
      await expect(r.locator(".source-quote")).toContainText(quote);
      await expect(r.getByText(/^К месту в книге/)).toContainText("EPUB 3");
      await expect(r.locator(".readingnote")).toContainText("Книга Б");
    } finally {
      await fresh.close();
    }
  } finally {
    await ctx.close();
  }
});
