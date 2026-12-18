import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
const route = async (p: Page, key: string) => {
  await p.goto("/#" + key);
  await p.locator("main h1").waitFor();
};
test("Find a classic, annotate a passage, make a card, resume and restore in a fresh browser", async ({
  page: p,
  browser,
}) => {
  await p.goto("/");
  await button(p, "Выбрать книгу").click();
  await p.getByLabel("Запрос", { exact: true }).fill("Белые ночи");
  await button(p, "Читать").click();
  const scroll = p.locator(".readscroll[data-ready]");
  await scroll.evaluate((el) => (el.scrollTop = 1270));
  await expect
    .poll(() => scroll.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(1200);
  await p.locator("article > div").evaluate((el) => {
    const range = document.caretRangeFromPoint(innerWidth / 2, innerHeight / 2);
    if (!range || !el.contains(range.startContainer))
      throw Error("Text not visible");
    range.setEnd(range.startContainer, range.startOffset + 20);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
  });
  await p
    .locator(".reader button")
    .getByText("Заметка", { exact: true })
    .last()
    .click();
  const field = p.getByLabel("Текст", { exact: true });
  expect((await field.inputValue()).length).toBeGreaterThan(0);
  await p.getByLabel("Название", { exact: true }).fill("Мысль у реки");
  await field.fill("Город в повести");
  await button(p, "Сохранить").click();
  await button(p, "В библиотеку").click();
  await p.locator("aside nav").getByText("Заметки").click();
  await expect(p.locator(".readingnote")).toContainText("Мысль у реки");
  await button(p, "Создать карточку").click();
  await expect(p.getByLabel("Вопрос", { exact: true })).toHaveValue(
    "Мысль у реки",
  );
  await button(p, "Сохранить").click();
  await p.reload();
  await p.getByText(/^К месту в книге/).click();
  await expect
    .poll(() => scroll.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(1200);
  await button(p, "В библиотеку").click();
  await route(p, "home");
  await button(p, "Продолжить чтение").click();
  await expect
    .poll(() => scroll.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(1200);
  await p.reload();
  await expect
    .poll(() => scroll.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(1200);
  await route(p, "library");
  const wait = p.waitForEvent("download");
  await button(p, "Скачать резервную копию").click();
  const file = await (await wait).path();
  const b = await browser.newPage({
    baseURL: process.env.TEST_URL || "http://localhost:3000",
    viewport: { width: 1440, height: 900 },
  });
  await route(b, "profile");
  b.once("dialog", (d) => d.accept());
  await b.locator("input[type=file]").setInputFiles(file);
  await expect(b.locator(".toast")).toHaveText("Готово");
  await route(b, "memory");
  await expect(b.locator("main")).toContainText("Мысль у реки");
  await route(b, "notes");
  await expect(b.locator(".prose")).toContainText("Город в повести");
  await route(b, "home");
  await button(b, "Продолжить чтение").click();
  await expect
    .poll(() =>
      b.locator(".readscroll[data-ready]").evaluate((el) => el.scrollTop),
    )
    .toBeGreaterThan(1200);
  await b.close();
});
const it = test.extend({ serviceWorkers: "block" as const });
it("URL drives source, filters and outgoing DOI and NASA requests", async ({
  page: p,
}) => {
  const requests: { provider: string; q: string; mode: string }[] = [];
  await p.route("**/api/knowledge", (r) => {
    const x = r.request().postDataJSON();
    requests.push(x);
    return r.fulfill({
      json: {
        provider: x.provider,
        rows: [
          {
            key: x.q,
            url: "https://example.org",
            title: "Result " + x.q,
            kind: "journal-article",
          },
        ],
        at: 1,
        more: false,
      },
    });
  });
  await route(p, "explore/books");
  const source = p.getByLabel("Источник", { exact: true });
  await p.getByLabel("Параметр").selectOption("isbn");
  await p.getByRole("link", { name: "Наука", exact: true }).click();
  await expect(source).toHaveValue("cross");
  await expect(p.locator(".explore form")).not.toContainText(
    /ISBN|Open Library/,
  );
  await button(p, "10.1038/nature12373").click();
  await p.getByLabel("Запрос", { exact: true }).press("Enter");
  await expect(p.locator(".finding")).toContainText("Статья в журнале");
  expect(requests[0]).toMatchObject({
    provider: "cross",
    q: "10.1038/nature12373",
    mode: "",
  });

  await source.selectOption("nasa");
  await expect(p.locator(".explore form")).toContainText("NASA");
  await expect(p.locator(".explore form")).not.toContainText(
    /ISBN|Open Library/,
  );
  await expect(p.locator(".finding")).toHaveCount(0);
  await p.reload();
  await expect(source).toHaveValue("nasa");
  await button(p, "Mars").click();
  await button(p, "Найти").click();
  await expect(p.locator(".finding")).toContainText("Mars");
  expect(requests[1]).toMatchObject({
    provider: "nasa",
    q: "Mars",
    mode: "",
  });
  await p.goBack();
  await expect(source).toHaveValue("cross");
  await expect(p.locator(".finding")).toHaveCount(0);
  await route(p, "explore/space");
  await expect(source).toHaveValue("nasa");
  await route(p, "explore/history");
  await expect(source).toHaveValue("wiki");
});
it("Country comparison uses one axis, unrounded CSV and gaps", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 780 });
  await p.route("**/api/knowledge", (r) => {
    const { q, mode } = r.request().postDataJSON();
    expect(q).toBe("USA;DEU");
    expect(mode).toBe("NY.GDP.MKTP.CD");
    return r.fulfill({
      json: {
        provider: "bank",
        at: 1,
        more: false,
        rows: ["USA", "DEU"].map((key, i) => ({
          key,
          title: key,
          url:
            "https://data.worldbank.org/indicator/" +
            mode +
            "?locations=" +
            key,
          series: i
            ? [
                ["2020", 1234567890123.25],
                ["2022", 2100000000000],
              ]
            : [
                ["2020", 3000000000000],
                ["2021", 4000000000000],
                ["2022", 5000000000000],
              ],
        })),
      },
    });
  });
  await route(p, "explore/economy");
  await p.getByLabel("Сравнить с").selectOption("DEU");
  await button(p, "Найти").press("Enter");
  await expect(p.locator(".comparison .recharts-yAxis")).toHaveCount(1);
  await expect(p.locator(".comparison .recharts-line")).toHaveCount(2);
  await expect(p.locator(".comparison")).toContainText("трлн долл.");
  const wait = p.waitForEvent("download");
  await button(p, "CSV").click();
  const csv = await (
    await import("node:fs/promises")
  ).readFile(await (await wait).path(), "utf8");
  expect(csv).toContain('"1234567890123.25"');
  expect(csv).toContain('"2021","4000000000000",""');
  await p.locator(".comparison summary").click();
  for (const width of [320, 360, 390]) {
    await p.setViewportSize({ width, height: 780 });
    await expect
      .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width);
  }
});
