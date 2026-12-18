import { test, expect } from "@playwright/test";
test.use({ serviceWorkers: "block" });
test("Only explicit submission sends a query; saving a catalog reference does not create a file", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/knowledge", (route) => {
    requests.push(route.request().postDataJSON().q);
    return route.fulfill({
      json: {
        provider: "ol",
        rows: [
          {
            title: "Study of light",
            key: "ol:test",
            url: "https://openlibrary.org/",
            author: "Test Author",
          },
        ],
        more: false,
        at: 1,
      },
    });
  });
  await page.goto("/#explore/books");
  await page.getByLabel("Запрос", { exact: true }).fill("light");
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await page.getByText("Сохранить ссылку", { exact: true }).click();
  await expect(page.getByText("Открыть запись")).toBeVisible();
  await page.goto("/#library");
  await page.getByText("Каталожные записи без файла").click();
  await page.getByText("Study of light").click();
  await expect(page.locator(".prose")).toContainText("Test Author");
  expect(requests).toEqual(["light"]);
});
test("Museum zoom closes without losing the search", async ({ page }) => {
  await page.route("**/api/knowledge", (route) =>
    route.fulfill({
      json: {
        provider: "met",
        rows: [
          {
            key: "m1",
            title: "Museum fixture",
            url: "https://www.metmuseum.org/",
            image: "/icon192.png",
          },
        ],
        more: false,
        at: 1,
      },
    }),
  );
  await page.goto("/#explore/art");
  await page.getByLabel("Запрос", { exact: true }).fill("Monet");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await page.locator(".artwork").click();
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".finding")).toBeVisible();
});
