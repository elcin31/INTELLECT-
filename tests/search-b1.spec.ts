import { test, expect, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block", hasTouch: true });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const query = (page: Page) => page.getByLabel("Запрос", { exact: true });
const batch = (provider: string, title?: string) => ({
  provider,
  at: 1,
  more: false,
  rows: title
    ? [
        {
          title,
          key: provider + ":fixture",
          author: "Александр Пушкин",
          url: "https://openlibrary.org/works/test",
        },
      ]
    : [],
});
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    )
    .toBeLessThanOrEqual(0);
}
for (const width of [320, 360, 390])
  test("Saved material to personal review at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const sent: string[] = [];
    const privateText = "private-b1-497";
    const leaks: string[] = [];
    page.on("request", (r) => {
      if ([r.url(), r.postData()].some((v) => v?.includes(privateText)))
        leaks.push(r.method());
    });
    await page.route("**/api/knowledge", (r) => {
      sent.push(r.request().postDataJSON().q);
      return r.fulfill({ json: batch("ol", "Евгений Онегин") });
    });
    await page.goto("/#explore/books");
    await query(page).fill("Пушкин");
    await button(page, "Найти").click();
    await button(page, "Сохранить ссылку").click();
    await expect(button(page, "Открыть запись")).toBeVisible();
    await fits(page);
    await page.locator('.bottom a[href="#notes"]').click();
    await page.locator('main a[href="#encyclopedia"]').click();
    await expect(page.locator("article h2")).toHaveText("Евгений Онегин");
    await fits(page);
    await button(page, "Создать карточку").click();
    await expect(page.getByLabel("Вопрос", { exact: true })).toHaveValue(
      "Евгений Онегин",
    );
    await page
      .getByLabel("Вопрос", { exact: true })
      .fill("Автор романа " + privateText);
    await button(page, "Сохранить").click();
    await expect(page.locator("dialog")).toHaveCount(0);
    await page.locator('.bottom a[href="#explore"]').click();
    await page.locator('a[href="#explore/mine"]').click();
    await page.locator("main input[type=search]").fill(privateText);
    await page.locator("main button").filter({ hasText: privateText }).click();
    await button(page, "Показать ответ").click();
    await expect(page.locator("main")).toContainText("Александр Пушкин");
    await fits(page);
    await button(page, "Хорошо").click();
    await expect(page.locator("main")).toContainText("История ответов · 1");
    await page.reload();
    await expect(page.locator("main")).toContainText("Сейчас повторений нет");
    expect(sent).toEqual(["Пушкин"]);
    expect(leaks).toEqual([]);
  });

test("Timeout and network errors keep the query until manual retry, empty is distinct", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const calls: unknown[] = [];
  await page.route("**/api/knowledge", (r) => {
    calls.push(r.request().postDataJSON());
    if (calls.length === 1) return r.fulfill({ status: 504 });
    if (calls.length === 2) return r.abort();
    return r.fulfill({ json: batch("ol") });
  });
  await page.goto("/#explore/books");
  await query(page).fill("Пушкин");
  await button(page, "Найти").click();
  for (const [i, message] of [
    "не успел ответить",
    "Проверьте соединение",
  ].entries()) {
    const status = page.locator(".explore [role=status]");
    await expect(status).toContainText(message);
    await expect(status).toContainText("Open Library");
    await expect(status).not.toContainText(/HTTP|Load failed|Failed to fetch/);
    await expect(page.getByText("Нет совпадений")).toHaveCount(0);
    await expect(query(page)).toHaveValue("Пушкин");
    await fits(page);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    expect(calls).toHaveLength(i + 1);
    await button(page, "Повторить").click();
  }
  await expect(page.getByText("Нет совпадений")).toBeVisible();
  await expect(button(page, "Повторить")).toHaveCount(0);
  expect(calls).toEqual(
    Array(3).fill({
      provider: "ol",
      q: "Пушкин",
      mode: "",
      page: 1,
      lang: "ru",
    }),
  );
});

test("Partial results survive retry of only the failed source", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/api/knowledge", (r) => {
    const k = r.request().postDataJSON().provider;
    calls.push(k);
    if (k === "pmc" && calls.filter((x) => x === k).length === 1)
      return r.fulfill({ status: 502 });
    return r.fulfill({ json: batch(k, "Study " + k) });
  });
  await page.goto("/#explore/science/all");
  await query(page).fill("climate");
  await button(page, "Найти").click();
  await expect(page.locator(".finding")).toHaveCount(2);
  await expect(page.locator(".explore [role=status]")).toContainText(
    "Europe PMC",
  );
  await button(page, "Повторить").click();
  await expect(page.locator(".finding")).toHaveCount(3);
  await expect(button(page, "Повторить")).toHaveCount(0);
  expect(calls.sort()).toEqual(["arxiv", "cross", "pmc", "pmc"]);
});

test("A late response cannot replace the next topic", async ({ page }) => {
  let finish!: () => void;
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/api/knowledge", async (r) => {
    const k = r.request().postDataJSON().provider;
    if (k === "ol") await gate;
    await r.fulfill({ json: batch(k, "Result " + k) });
  });
  await page.goto("/#explore/books");
  const fired = page.waitForRequest("**/api/knowledge");
  await query(page).fill("Пушкин");
  await button(page, "Найти").click();
  await fired;
  await page.getByRole("link", { name: "Наука", exact: true }).click();
  await query(page).fill("sun");
  await button(page, "Найти").click();
  await expect(page.locator(".finding")).toContainText("Result cross");
  finish();
  await page.unrouteAll({ behavior: "wait" });
  await expect(page.locator(".finding")).toHaveCount(1);
  await expect(page.locator(".finding")).toContainText("Result cross");
  await expect(page.locator(".explore [role=status]")).toBeEmpty();
});

test("Personal notes stay local through search and explicit handoff", async ({
  page,
}) => {
  const marker = "private-note-93457";
  const outgoing: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().includes("/api/knowledge") ||
      r.url().includes(marker) ||
      r.postData()?.includes(marker)
    )
      outgoing.push(r.method());
  });
  await page.route("**/api/knowledge", (r) => r.fulfill({ json: batch("ol") }));
  await page.goto("/#notes");
  await button(page, "Создать").click();
  await page.getByLabel("Название", { exact: true }).fill("Личные записи");
  await page.getByLabel("Текст", { exact: true }).fill(marker);
  await button(page, "Сохранить").click();
  await expect(page.locator(".prose")).toContainText(marker);
  await page.keyboard.press("Control+k");
  await page.locator("dialog input[type=search]").fill(marker);
  await expect(page.locator("dialog #result0")).toContainText("Личные записи");
  await page
    .locator("dialog")
    .getByText("Искать во внешних источниках")
    .click();
  await expect(query(page)).toHaveValue(marker);
  await page.getByRole("link", { name: "Наука", exact: true }).click();
  await expect(query(page)).toHaveValue("");
  expect(outgoing).toEqual([]);
});
