import { test, expect, type Locator, type Page } from "@playwright/test";
test.use({ serviceWorkers: "block", hasTouch: true });
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();

async function visibleFocus(p: Page) {
  const result = await p.evaluate(async () => {
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const e = document.activeElement as HTMLElement;
    const r = e.getBoundingClientRect();
    const style = getComputedStyle(e);
    return {
      label:
        e.getAttribute("aria-label") ||
        e.innerText?.trim().slice(0, 30) ||
        e.tagName,
      visible: e.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      ),
      ring:
        style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
      overflow: document.documentElement.scrollWidth > innerWidth,
      y: [r.top, r.bottom],
      x: [r.left, r.right],
      hit: document
        .elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        ?.outerHTML.slice(0, 120),
    };
  });
  expect(result, JSON.stringify(result)).toMatchObject({
    visible: true,
    ring: true,
    overflow: false,
  });
}
async function tabTo(p: Page, target: Locator) {
  await target.waitFor({ state: "visible" });
  for (let n = 0; n < 45; n++) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      await visibleFocus(p);
      return;
    }
    await p.keyboard.press("Tab");
    if (await p.evaluate(() => document.activeElement !== document.body))
      await visibleFocus(p);
  }
  throw Error("Tab could not reach " + target);
}
for (const width of [320, 360, 390])
  test("Keyboard search, note and review at " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 350 });
    await p.route("**/api/knowledge", (r) =>
      r.fulfill({
        json: {
          provider: "ol",
          rows: [
            {
              key: "fixture",
              url: "https://openlibrary.org/",
              title: "Тестовый сборник",
              author: "Автор",
            },
          ],
          more: false,
          at: 1,
        },
      }),
    );
    const enter = () => p.keyboard.press("Enter");
    const dialog = p.locator("dialog");
    const query = p.locator(".lookup input");
    await p.goto("/#explore/books");
    await tabTo(p, query);
    await p.keyboard.press("Control+k");
    await expect(dialog.locator('input[type="search"]')).toBeFocused();
    await visibleFocus(p);
    await p.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(query).toBeFocused();
    await visibleFocus(p);
    await p.keyboard.insertText("сборник");
    await enter();
    await tabTo(p, button(p, "Сохранить ссылку"));
    await enter();
    const saved = button(p, "Открыть запись");
    await expect(saved).toBeFocused();
    await enter();
    await expect(p.locator(".readingnote")).toContainText("Тестовый сборник");
    const create = button(p, "Создать");
    await tabTo(p, create);
    await enter();
    await dialog.waitFor();
    await p.keyboard.press("Escape");
    await expect(create).toBeFocused();
    await visibleFocus(p);
    await enter();
    await tabTo(p, p.getByLabel("Название", { exact: true }));
    await p.keyboard.insertText("Новая мысль");
    await tabTo(p, p.getByLabel("Текст", { exact: true }));
    await p.keyboard.insertText("Ответ для повтора");
    const save = button(p, "Сохранить");
    // The pinned action must be usable without blurring the textarea.
    expect(
      await save.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.bottom <= innerHeight &&
          r.top >= 0 &&
          el.contains(
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            ),
          )
        );
      }),
    ).toBe(true);
    await tabTo(p, button(p, "Сохранить"));
    await enter();
    await expect(p.locator(".prose")).toContainText("Ответ для повтора");
    await expect(create).toBeFocused();
    const card = button(p, "Создать карточку");
    await tabTo(p, card);
    await enter();
    await expect(p.getByLabel("Вопрос", { exact: true })).toHaveValue(
      "Новая мысль",
    );
    await tabTo(p, button(p, "Сохранить"));
    await enter();
    await expect(dialog).toHaveCount(0);
    await expect(card).toBeFocused();
    await p.keyboard.press("Control+k");
    await expect(dialog.locator("input[type=search]")).toBeFocused();
    await p.keyboard.insertText("Новая мысль");
    const found = dialog.locator("button.line").filter({ hasText: "Карточка" });
    await tabTo(p, found);
    await enter();
    await tabTo(p, button(p, "Показать ответ"));
    await enter();
    await expect(p.locator("main")).toContainText("Ответ для повтора");
    await tabTo(p, button(p, "Хорошо"));
    await enter();
    await expect(p.locator("main")).toContainText("История ответов · 1");
  });
