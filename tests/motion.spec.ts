import { test } from "./mobile-profile";
import { expect, type Locator } from "@playwright/test";
import { button } from "./epub-fixture";

for (const width of [320, 390])
  test(
    "Study, movement, cancellation and keyboard " + width,
    async ({ page: p }, info) => {
      await p.setViewportSize({ width, height: 760 });
      await p.goto("/#academy/finance");
      const main = p.locator("main");
      await expect(p.locator(".review-today")).toContainText(
        "К повторению сегодня",
      );
      await expect(main).not.toContainText(
        /Финанс|Цена денег|Экономические показатели/,
      );
      await expect(p.locator(".course")).toHaveCount(2);
      await expect(p.locator(".bottom a")).toHaveCount(5);
      const overflow = async () =>
        expect(
          await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
        ).toBeLessThanOrEqual(1);
      await overflow();
      await p.screenshot({
        animations: "disabled",
        path: info.outputPath("study.png"),
      });
      const scale = (el: Locator) =>
        el.evaluate((e) => getComputedStyle(e).scale);
      const hold = async (el: Locator) => {
        await el.scrollIntoViewIfNeeded();
        const box = (await el.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(43);
        await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await p.mouse.down();
        await expect.poll(() => scale(el)).toMatch(/^0\.97[5-9]|^0\.98$/);
        await p.mouse.up();
      };
      const create = button(p, "Создать");
      await create.dispatchEvent("pointerdown", {
        pointerId: 8,
        isPrimary: true,
        pointerType: "touch",
        button: 0,
      });
      await expect(create).toHaveAttribute("data-pressed", "");
      await create.dispatchEvent("pointercancel", {
        pointerId: 8,
        pointerType: "touch",
      });
      await expect(create).not.toHaveAttribute("data-pressed", "");
      await expect(p.locator("dialog")).toHaveCount(0);
      await hold(create);
      await expect(p.getByRole("dialog")).toBeVisible();
      await p.keyboard.press("Escape");
      await create.press("Enter");
      await expect(p.getByRole("dialog")).toBeVisible();
      await p.keyboard.press("Escape");
      await expect(create).toBeFocused();
      await expect(create).toHaveCSS("outline-style", "solid");
      const home = p.locator('.bottom a[href="#home"]');
      await hold(home);

      const card = p.locator(".tile .plain").first();
      await hold(card);
      await expect(p.locator(".readscroll[data-ready]")).toBeVisible();
      await button(p, "В библиотеку").click();
      await p.locator('.bottom a[href="#academy"]').tap();
      await expect(p.locator(".review-today")).toBeVisible();
      await p.locator(".course button").first().tap();
      await expect(button(p, "Перейти к уроку")).toBeVisible();
      await p.goto("/#academy");
      await expect(
        main.getByText("Как разбирать аргумент", { exact: true }),
      ).toHaveCount(1);
      await expect(p.locator(".course")).toHaveCount(1);
      await p.emulateMedia({ reducedMotion: "reduce" });
      // In WebKit, existing MediaQueryLists receive changes on the next
      // rendering update, after the new CSS rules already apply.
      await expect(p.locator(".tab-track")).toHaveCSS(
        "transition-duration",
        "0s",
      );
      await p.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await create.dispatchEvent("pointerdown", {
        isPrimary: true,
        pointerType: "touch",
        pointerId: 6,
      });
      expect(await scale(create)).toBe("none");
      await expect(create).not.toHaveAttribute("data-pressed", "");

      await p.goto("/#profile");
      await p.getByLabel("Язык").selectOption("en");
      await expect(p.locator("h1")).toHaveText("Profile");
      await p.goto("/#academy/finance");
      await expect(p.locator(".review-today")).toContainText("Due for review");
      await expect(main).not.toContainText(
        /Finance|Money over time|Economic indicators/,
      );
      await expect(p.locator(".course")).toHaveCount(1);
      await expect(main).toHaveCSS("animation-name", "none");
      await overflow();
    },
  );
