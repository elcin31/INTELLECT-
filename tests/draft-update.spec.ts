import { test, expect } from "@playwright/test";
import { button } from "./epub-fixture";

// Pause activation so that the editor can be opened between click and controllerchange.
test("pending activation leaves a newly opened draft in place", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.serviceWorker, "register", {
      value: async () => ({
        waiting: {
          postMessage: () => {
            document.documentElement.dataset.requested = "yes";
          },
        },
      }),
    });
  });
  await page.goto("/#notes");
  await button(page, "Новая версия · обновить").click();
  await expect(page.locator("html")).toHaveAttribute("data-requested", "yes");
  await button(page, "Создать").click();
  const text = page.getByLabel("Текст", { exact: true });
  await text.fill("Черновик без перезагрузки");
  const origin = await page.evaluate(() => {
    navigator.serviceWorker.dispatchEvent(new Event("controllerchange"));
    return performance.timeOrigin;
  });
  await expect(button(page, "Новая версия · обновить")).toHaveCount(0);
  await expect(text).toHaveValue("Черновик без перезагрузки");
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin);
  await button(page, "Сохранить").click();
  await expect(page.locator(".prose")).toContainText(
    "Черновик без перезагрузки",
  );
});
