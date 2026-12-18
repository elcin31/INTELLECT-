import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect, type Page } from "@playwright/test";
const btn = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    )
    .toBeLessThanOrEqual(0);
}
for (const width of [320, 360, 390])
  test(
    "EPUB resume and linked passage at " + width,
    async ({ playwright, browserName, baseURL }) => {
      // WebKit cannot persist File values in ephemeral IndexedDB. Use a disposable
      // on-disk profile and relaunch the entire browser with the same profile.
      const profile = await mkdtemp(join(tmpdir(), "intellect-test-"));
      const launch = () =>
        playwright[browserName].launchPersistentContext(profile, {
          baseURL,
          viewport: { width, height: 760 },
          hasTouch: true,
          isMobile: true,
          executablePath:
            browserName === "chromium"
              ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
              : undefined,
        });
      let context = await launch();
      try {
        const page = context.pages()[0];

        const size = { width, height: 760 };
        await page.setViewportSize(size);
        await page.goto("/#library");
        await btn(page, "Добавить книгу").click();
        await page
          .locator("dialog input[type=file]")
          .setInputFiles("tests/fixtures/text3.epub");
        await expect(page.locator("dialog")).toContainText("✓ EPUB 3");
        await btn(page, "Открыть библиотеку").click();
        await page.locator(".tile .plain").first().click();
        const reader = (p: Page) => p.locator(".readscroll[data-ready]");
        await reader(page).waitFor();
        await btn(page, "Далее").click();
        await expect(reader(page)).toContainText("Глава 2");
        await fits(page);
        await reader(page).evaluate((el) => (el.scrollTop = 1530));
        await expect
          .poll(() => reader(page).evaluate((el) => el.scrollTop))
          .toBe(1530);
        const fragment = await page.locator("article > div").evaluate((el) => {
          const range = document.caretRangeFromPoint(
            innerWidth / 2,
            innerHeight / 2,
          )!;
          if (!el.contains(range.startContainer))
            throw Error("Selection outside book");
          range.setEnd(range.startContainer, range.startOffset + 24);
          getSelection()!.removeAllRanges();
          getSelection()!.addRange(range);
          return range.toString();
        });
        const menu = page.locator(".selection");
        await menu.waitFor();
        for (const b of await page
          .locator(".readerbar button, .selection button")
          .all())
          await expect(b).toBeInViewport({ ratio: 0.98 });
        await menu
          .getByRole("button", { name: "Заметка", exact: true })
          .click();
        const field = page.getByLabel("Текст", { exact: true });
        await expect(field).toHaveValue(fragment);
        await page
          .getByLabel("Название", { exact: true })
          .fill("Тезис второй главы");
        await field.fill("О методе исследования");
        await page.setViewportSize({ width, height: 350 });
        await fits(page);
        await expect(btn(page, "Сохранить")).toBeInViewport({ ratio: 1 });
        await btn(page, "Сохранить").click();
        await page.setViewportSize(size);
        await expect
          .poll(() => reader(page).evaluate((el) => el.clientHeight))
          .toBeGreaterThan(500);
        await expect
          .poll(() => reader(page).evaluate((el) => el.scrollTop))
          .toBe(1530);
        await btn(page, "В библиотеку").click();
        await page.locator('.bottom a[href="#notes"]').click();
        await btn(page, "Создать карточку").click();
        await expect(page.getByLabel("Вопрос", { exact: true })).toHaveValue(
          "Тезис второй главы",
        );
        await btn(page, "Сохранить").click();
        await expect(page.locator("dialog")).toHaveCount(0);
        await context.close();
        context = await launch();
        const fresh = context.pages()[0];
        await fresh.setViewportSize(size);
        await fresh.goto("/");
        await expect(fresh.locator(".resume")).toContainText("Глава 2");
        await expect(fresh.locator("h1")).toHaveText("EPUB 3");
        await expect(
          fresh.getByText("Продолжить чтение", { exact: true }),
        ).toHaveCount(1);
        await fits(fresh);
        for (const route of ["home", "notes"]) {
          if (route === "home") await btn(fresh, "Продолжить чтение").click();
          else {
            await btn(fresh, "Назад").click();
            await expect(reader(fresh)).toContainText("Глава 1");
            await fresh.goto("/#notes");
            await fresh.getByText(/^К месту в книге/).click();
          }
          await expect(reader(fresh)).toContainText("Глава 2");
          await expect
            .poll(() =>
              reader(fresh).evaluate((el) => Math.abs(el.scrollTop - 1530)),
            )
            .toBeLessThan(4);
          await fits(fresh);
        }
        await fresh.goto("/#memory");
        await expect(fresh.locator("main")).toContainText("Тезис второй главы");
      } finally {
        await context.close();
        await rm(profile, { recursive: true, force: true });
      }
    },
  );
test("Personal search transfers the query even over open literature", async ({
  page,
}) => {
  await page.goto("/#explore/books");
  await page.getByRole("button", { name: "Поиск по моим материалам" }).click();
  for (const query of ["Река", "Город"]) {
    await page.locator("dialog input[type=search]").fill(query);
    await page
      .locator("dialog")
      .getByText("Искать во внешних источниках")
      .click();
    await expect(page.getByLabel("Запрос", { exact: true })).toHaveValue(query);
    if (query === "Река") await page.keyboard.press("Control+k");
  }
  await page.locator('a[href="#explore/mine"]').click();
  await page.locator("main input[type=search]").fill("Пушкин");
  await page.getByText("Искать во внешних источниках").click();
  await expect(page.getByLabel("Запрос", { exact: true })).toHaveValue(
    "Пушкин",
  );
});
