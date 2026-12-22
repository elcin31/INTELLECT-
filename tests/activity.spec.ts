import { expect, test, type Page } from "@playwright/test";

async function sessions(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("intellect-device");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<[string, string, number][]>(
        (resolve, reject) => {
          const query = db
            .transaction("items")
            .objectStore("items")
            .index("kind")
            .getAll("session");
          query.onsuccess = () =>
            resolve(
              query.result
                .map(
                  (x) => [x.sub, x.date, x.seconds] as [string, string, number],
                )
                .sort(),
            );
          query.onerror = () => reject(query.error);
        },
      );
    } finally {
      db.close();
    }
  });
}

test.use({ timezoneId: "Europe/Moscow" });
test("Время чтения и занятий сохраняется по местным дням без фоновых интервалов", async ({
  page,
}) => {
  const start = Date.parse("2026-03-15T23:59:56+03:00");
  await page.clock.setFixedTime(start);
  await page.goto("/");
  await page.getByText("Белые ночи").first().click();
  await expect(page.locator("article > div")).toContainText("чудная ночь");
  const visibility = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await page.clock.setFixedTime(start + 7000);
  await visibility(true);
  await page.clock.setFixedTime(start + 27000);
  await visibility(false);
  await page.clock.setFixedTime(start + 30000);
  await page.goto("/#academy");
  await page
    .getByRole("button", { name: "Начать", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Перейти к уроку" }).first().click();
  await expect(page.locator(".prose")).toContainText("определение добродетели");
  await page.clock.setFixedTime(start + 35000);
  await visibility(true);
  await page.clock.setFixedTime(start + 48000);
  await visibility(false);
  await page.clock.setFixedTime(start + 50000);
  await page.goto("/#home");
  await expect(page.locator(".resume")).toBeVisible();
  await expect
    .poll(() => sessions(page))
    .toEqual([
      ["learning", "2026-03-16", 7],
      ["reading", "2026-03-15", 4],
      ["reading", "2026-03-16", 6],
    ]);
});
