import { test, expect, type Page } from "@playwright/test";
async function route(page: Page, key: string) {
  await page.goto("/#" + key);
  await page.locator(".heading").first().waitFor();
}
function btn(p: Page, name: string) {
  return p.getByRole("button", { name, exact: true }).first();
}
test("Чтение, выделение и цитата", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  const text = p.locator("article > div");
  await expect(text).toContainText("чудная ночь");
  const select = () =>
    text.evaluate((el) => {
      const r = document.createRange();
      r.setStart(el.firstChild!, 0);
      r.setEnd(el.firstChild!, 15);
      const s = window.getSelection()!;
      s.removeAllRanges();
      s.addRange(r);
    });
  await select();
  await btn(p, "Выделить gold").click();
  await p.reload();
  await expect(text).toBeVisible();
  await expect
    .poll(() => p.evaluate(() => CSS.highlights.get("gold")?.size))
    .toBe(1);
  await select();
  await btn(p, "Цитата").click();
  await btn(p, "Сохранить").click();
  await btn(p, "Закладка").click();
  await btn(p, "Содержание").click();
  await expect(p.locator(".drawer")).toContainText("Ночь первая");
  await route(p, "notes");
  await expect(p.locator(".prose")).toContainText("Иль был");
});
test("Заметка, концепция, связь и поиск", async ({ page: p }) => {
  await route(p, "notes");
  await btn(p, "Создать").click();
  await p.getByLabel("Название", { exact: true }).fill("Размышления");
  await p.getByLabel("Текст", { exact: true }).fill("Заметка о времени");
  await btn(p, "Сохранить").click();
  await expect(p.locator(".prose")).toContainText("времени");
  await route(p, "graph");
  await btn(p, "Концепция").click();
  await p.getByLabel("Название", { exact: true }).fill("Время");
  await btn(p, "Сохранить").click();
  await btn(p, "Связь").click();
  await p.getByLabel("Откуда").selectOption({ label: "Размышления" });
  await p.getByLabel(/^Куда/).selectOption({ label: "Время" });
  await p.getByLabel("Отношение").fill("Содержит");
  await btn(p, "Сохранить").click();
  await expect(p.locator(".graphlayout")).toContainText("Содержит");
  await p.screenshot({ path: "test-results/graph.png" });
  await p.keyboard.press("Control+k");
  await p.locator("dialog input").fill("размыш");
  await p.locator("dialog").getByText("Размышления").click();
  await expect(p.locator(".prose")).toContainText("времени");
});
test("Энциклопедия, атлас и защита от спойлеров", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  await expect(p.locator("article")).toBeVisible();
  await route(p, "atlas");
  await btn(p, "Добавить разбор «Белых ночей»").click();
  await expect(p.locator(".graphlayout")).toContainText("Рассказчик");
  await expect(p.locator(".graphlayout")).not.toContainText("Настенька");
  await p.locator("input[type=checkbox]").uncheck();
  await expect(p.locator(".graphlayout")).toContainText("Настенька");
  await route(p, "encyclopedia");
  await btn(p, "Автор").click();
  await p.getByLabel("Название", { exact: true }).fill("Фёдор Достоевский");
  await btn(p, "Сохранить").click();
  await expect(p.locator("article")).toContainText("Белые ночи");
  await p.screenshot({ path: "test-results/encyclopedia.png" });
});
test("Программы и завершение урока", async ({ page: p }) => {
  await route(p, "academy");
  await btn(p, "Создать").click();
  await p.getByLabel("Название", { exact: true }).fill("История");
  await btn(p, "Сохранить").click();
  await p.getByText("История", { exact: true }).first().click();
  await btn(p, "Урок").click();
  await p.getByLabel("Название", { exact: true }).fill("Античность");
  await btn(p, "Сохранить").click();
  await btn(p, "Перейти к уроку").click();
  await btn(p, "Завершить урок").click();
  await expect(p.locator(".split")).toContainText("100%");
  await route(p, "academy");
  await btn(p, "Начать").click();
  await btn(p, "Перейти к уроку").click();
  await expect(p.locator(".prose")).toContainText("определение добродетели");
  await p.screenshot({ path: "test-results/course.png" });
});
test("Словарь, карточка и очередь FSRS", async ({ page: p }) => {
  await route(p, "language");
  await btn(p, "Создать").click();
  await p.getByRole("textbox", { name: "Слово", exact: true }).fill("mind");
  await p.getByLabel("Перевод", { exact: true }).fill("ум");
  await btn(p, "Сохранить").click();
  await btn(p, "Создать карточку").click();
  await btn(p, "Сохранить").click();
  await route(p, "memory");
  await btn(p, "Показать ответ").click();
  await btn(p, "Хорошо").click();
  await expect(p.locator("main")).toContainText("История ответов · 1");
  await p.reload();
  await expect(p.locator("main")).toContainText("Сейчас повторений нет.");
  await p.screenshot({ path: "test-results/memory.png" });
});
test("Исследование, библиография и личный дневник", async ({ page: p }) => {
  await route(p, "research");
  await btn(p, "Создать").click();
  await p.getByLabel("Название", { exact: true }).fill("Философия");
  await btn(p, "Сохранить").click();
  await p.getByText("Философия", { exact: true }).click();
  await btn(p, "Источник").click();
  await p.getByLabel("Название", { exact: true }).fill("Этика");
  await btn(p, "Сохранить").click();
  const download = p.waitForEvent("download");
  await btn(p, "BibTeX").click();
  expect((await download).suggestedFilename()).toBe("sources.bib");
  await p.screenshot({ path: "test-results/research.png" });
  await route(p, "journal");
  await p.getByLabel("Календарь").fill("2022-01-02");
  await btn(p, "Создать").click();
  await p.getByLabel("Текст", { exact: true }).fill("Личное размышление");
  await btn(p, "Сохранить").click();
  await expect(p.locator(".prose")).toContainText("Личное");
  await p.reload();
  await route(p, "notes");
  await p.locator('main a[href="#journal"]').press("Enter");
  await p.getByLabel("Календарь").fill("2022-01-02");
  await expect(p.locator(".prose")).toContainText("Личное размышление");
});
test("Профиль, аналитика и локализация", async ({ page: p }) => {
  await route(p, "profile");
  await p.getByLabel("Имя", { exact: true }).fill("Иван");
  await btn(p, "Сохранить").click();
  await p.getByLabel("Оформление").selectOption("dark");
  await p.getByLabel("Язык").selectOption("en");
  await expect(p.locator("h1")).toHaveText("Profile");
  await route(p, "analytics");
  await expect(p.locator("h1")).toHaveText("Analytics");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(p.getByText(/Read a book, study/)).toBeVisible();
  await expect(p.locator(".recharts-wrapper")).toHaveCount(0);
  await expect(p.locator("main")).not.toContainText(/NaN|Infinity/);
});
test("Копия с файлом и восстановление", async ({ page: p, browser }) => {
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  await expect(p.locator("article")).toBeVisible();
  await route(p, "profile");
  const wait = p.waitForEvent("download");
  await btn(p, "Скачать копию").click();
  const file = await (await wait).path();
  const b = await browser.newPage({
    baseURL: process.env.TEST_URL || "http://localhost:3000",
  });
  await route(b, "profile");
  b.once("dialog", (d) => d.accept());
  await b.locator("input[type=file]").setInputFiles(file);
  await expect(b.locator(".toast")).toHaveText("Готово");
  await route(b, "library");
  await b.getByText("Белые ночи").first().click();
  await expect(b.locator("article")).toContainText("чудная ночь");
  await b.close();
});
const it = test.extend({ serviceWorkers: "block" as const });
it("Open Library metadata confirmation with a local HTTP fixture", async ({
  page: p,
}) => {
  await p.route("https://openlibrary.org/search.json**", (route) =>
    route.fulfill({
      json: {
        docs: [
          {
            key: "/works/fixture",
            title: "Название из каталога",
            author_name: ["Тестовый автор"],
            first_publish_year: 1848,
          },
        ],
      },
    }),
  );
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  await p.locator("article").waitFor();
  await btn(p, "В библиотеку").click();
  await btn(p, "О книге").click();
  await btn(p, "Уточнить по каталогу").click();
  await p.getByLabel("Внешний поиск").fill("Test");
  await btn(p, "Найти").click();
  await btn(p, "Перенести в карточку").click();
  await expect(p.getByLabel("Название", { exact: true })).toHaveValue(
    "Название из каталога",
  );
  await btn(p, "Сохранить").click();
  await expect(p.locator(".tile").first()).toContainText(
    "Название из каталога",
  );
});
test("Search inside a book and preserve a created annotation", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Белые ночи").first().click();
  await p.locator("article").waitFor();
  await btn(p, "Поиск в книге").click();
  const field = p.locator(".drawer input[type=search]");
  await field.fill("чудная ночь");
  await field.press("Enter");
  await expect(p.locator(".drawer")).toContainText("чудная ночь");
  await p
    .locator(".drawer button")
    .filter({ hasText: "чудная ночь" })
    .first()
    .click();
  await btn(p, "Заметка").click();
  await p.getByLabel("Текст", { exact: true }).fill("Проверка автосохранения");
  await p.keyboard.press("Escape");
  await btn(p, "В библиотеку").click();
  await route(p, "notes");
  await expect(p.locator(".prose")).toContainText("Проверка автосохранения");
});

test("Приватное изображение заметки читается из IndexedDB после перезагрузки", async ({
  page,
}) => {
  await route(page, "notes");
  await btn(page, "Создать").click();
  await page.getByLabel("Название", { exact: true }).fill("Иллюстрация");
  await page.getByLabel(/Вложение до/).setInputFiles("public/icon192.png");
  await expect(page.getByText("Автосохранение")).toBeVisible();
  await btn(page, "Сохранить").click();
  const preview = page.getByRole("img", { name: "icon192.png" });
  await expect(preview).toHaveAttribute("src", /^blob:/);
  await page.reload();
  await expect(preview).toHaveAttribute("src", /^blob:/);
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(192);
});
