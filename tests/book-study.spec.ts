import { test, expect, type Page } from "@playwright/test";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { button, fixture, measure, quote, ready } from "./epub-fixture";

async function openBook(p: Page) {
  await button(p, "О книге").press("Enter");
  await expect(p.locator(".book-study")).toContainText("Маяк");
  await expect(
    p.locator("dialog").evaluate((d) => d.scrollWidth - d.clientWidth),
  ).resolves.toBeLessThanOrEqual(1);
}

for (const width of [320, 390])
  test(
    "offline book study and restart " + width,
    async ({ playwright, browserName, baseURL }, testInfo) => {
      const dir = await mkdtemp(join(tmpdir(), "book-study-"));
      const launch = () =>
        playwright[browserName].launchPersistentContext(dir, {
          baseURL,
          viewport: { width, height: 740 },
          isMobile: true,
          hasTouch: true,
          executablePath:
            browserName === "chromium"
              ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
              : undefined,
        });
      let ctx = await launch();
      try {
        const p = ctx.pages()[0];
        await p.goto("/#library");
        await button(p, "Добавить книгу").click();
        await p
          .locator("dialog input[type=file]")
          .setInputFiles(await fixture());
        await expect(p.locator("dialog")).toContainText("✓ EPUB 3");
        await button(p, "Открыть библиотеку").click();
        await p.waitForFunction(() => navigator.serviceWorker.controller);
        await ctx.setOffline(true);
        await p.locator(".tile .plain").first().click();
        await ready(p).waitFor();
        await button(p, "Далее").click();
        await expect(ready(p)).toContainText("Глава 2");
        expect((await measure(p, true)).visible).toBe(true);
        await p
          .locator(".selection")
          .getByRole("button", { name: "Заметка", exact: true })
          .click();
        await p.getByLabel("Название", { exact: true }).fill("Маяк");
        const comment = "Как свет помогает морякам?";
        await p.getByLabel("Текст", { exact: true }).fill(comment);
        await button(p, "Сохранить").press("Enter");
        await expect(p.locator("dialog")).toHaveCount(0);
        await measure(p, true);
        await button(p, "Выделить gold").click();
        await button(p, "Настройки чтения").click();
        await p.getByRole("slider", { name: /Размер/ }).press("End");
        await expect(p.locator("article")).toHaveCSS("font-size", "36px");
        await button(p, "Закрыть").click();
        await button(p, "В библиотеку").click();
        await openBook(p);
        const filter = p.getByLabel("Тип записи", { exact: true });
        await filter.selectOption("highlight");
        await expect(p.locator(".book-study blockquote")).toHaveText(quote);
        await expect(p.locator(".book-study")).not.toContainText(comment);
        await filter.selectOption("note");
        await expect(p.locator(".book-study")).toContainText(comment);
        const fraction = await p
          .locator(".book-study blockquote")
          .evaluate((x) => x.clientWidth / x.closest("article")!.clientWidth);
        expect(fraction).toBeGreaterThan(0.85);
        await p.keyboard.press("Escape");
        await expect(button(p, "О книге")).toBeFocused();
        await openBook(p);
        await filter.selectOption("note");
        await filter.press("Tab");
        await expect(button(p, "Маяк")).toBeFocused();
        await p.keyboard.press("Tab");
        await expect(button(p, "К месту в книге")).toBeFocused();
        await p.keyboard.press("Enter");
        await expect(ready(p)).toContainText("Глава 2");
        expect((await measure(p)).visible).toBe(true);
        await button(p, "В библиотеку").click();
        await openBook(p);
        await filter.selectOption("note");
        await button(p, "Создать карточку").press("Enter");
        await expect(p.getByLabel("Вопрос", { exact: true })).toHaveValue(
          "Маяк",
        );
        await button(p, "Сохранить").press("Enter");
        await expect(p.locator("dialog")).toHaveCount(0);
        await openBook(p);
        await filter.selectOption("note");
        await p.locator(".book-study article").scrollIntoViewIfNeeded();
        await p.screenshot({ path: testInfo.outputPath("study.png") });
        const download = p.waitForEvent("download");
        await button(p, "Все записи книги в Markdown").press("Enter");
        const file = await download;
        expect(file.suggestedFilename()).toMatch(/\.md$/);
        const md = await readFile(await file.path(), "utf8");
        for (const part of [
          "# EPUB 3",
          "## Маяк",
          "> " + quote,
          comment,
          "Глава 2",
        ])
          expect(md).toContain(part);
        await button(p, "Повторить по книге").press("Enter");
        await button(p, "Показать ответ").press("Enter");
        await expect(p.locator("main")).toContainText(comment);
        await button(p, "Хорошо").press("Enter");
        await expect(p.locator("main")).toContainText("Сейчас повторений нет");
        await ctx.close();
        ctx = await launch();
        // Chromium may still be restoring the review tab. Open the library
        // in a fresh tab of the same restarted, disk-backed profile.
        const back = await ctx.newPage();
        await back.goto("/#library");
        await openBook(back);
        await expect(back.locator("summary")).toContainText("Карточки · 1");
        await expect(back.locator(".book-study")).toContainText(comment);
        await button(back, "Продолжить чтение").press("Enter");
        await expect(ready(back)).toContainText("Глава 2");
        expect((await measure(back)).visible).toBe(true);
      } finally {
        await ctx.close();
        await rm(dir, { recursive: true, force: true });
      }
    },
  );
