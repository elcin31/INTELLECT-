import { expect, test, type Page } from "@playwright/test";

const warning = "Не удалось подготовить офлайн-режим";
test.use({ hasTouch: true });

test.beforeEach(async ({ page }) => {
  // Hold the real application's registration attempt until the test releases it.
  await page.addInitScript(() => {
    Object.defineProperty(navigator.serviceWorker, "register", {
      value: () =>
        new Promise((_, reject) => {
          window.addEventListener(
            "reject-registration",
            () => reject(new Error("offline")),
            { once: true },
          );
          document.documentElement.dataset.registering = "yes";
        }),
    });
  });
});

async function failRegistration(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-registering", "yes");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("reject-registration"));
  });
}

for (const width of [320, 360]) {
  test.describe(`Offline status at ${width}x350`, () => {
    test.use({ viewport: { width, height: 350 } });
    test("late registration failure leaves Save clickable", async ({
      page,
    }) => {
      await page.goto("/#notes");
      const create = page.getByRole("button", { name: "Создать", exact: true });
      await create.press("Enter");
      const dialog = page.getByRole("dialog");
      const field = dialog.getByLabel("Текст", { exact: true });
      await field.fill("Запись при сбое");
      await failRegistration(page);
      const status = dialog.getByRole("status");
      await expect(status).toHaveText(warning);
      await expect(status).toBeInViewport();
      await expect(field).toBeFocused();
      const save = dialog.getByRole("button", {
        name: "Сохранить",
        exact: true,
      });
      // No auto-wait: a click alone could pass after the toast times out.
      expect(
        await save.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
          return el.contains(hit) ? "save" : hit?.textContent;
        }),
      ).toBe("save");
      await save.click({ timeout: 1500 });
      await expect(dialog).toHaveCount(0);
      await expect(create).toBeFocused();
      await expect(page.locator(".prose")).toContainText("Запись при сбое");
    });

    test("outside warning, Escape and ordinary save", async ({ page }) => {
      await page.goto("/#notes");
      await failRegistration(page);
      const toast = page.locator(".toast[role=status]");
      await expect(toast).toHaveText(warning);
      await expect(toast).toBeInViewport();
      const create = page.getByRole("button", { name: "Создать", exact: true });
      await create.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(create).toBeFocused();
      await page.keyboard.press("Enter");
      await dialog.getByLabel("Текст", { exact: true }).fill("Обычная запись");
      await dialog
        .getByRole("button", { name: "Сохранить", exact: true })
        .click();
      await expect(create).toBeFocused();
      await expect(toast).toHaveText("Сохранено");
      await expect(page.locator(".prose")).toContainText("Обычная запись");
    });
  });
}
