import { test, expect, type Page } from "@playwright/test";
import { createServer, request } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { button, fixture, measure, quote, ready } from "./epub-fixture";

const resume = (p: Page) => button(p, "Продолжить чтение");
const notes = (p: Page) =>
  p.getByRole("link", { name: "Все заметки", exact: true });

async function prepare(p: Page) {
  await p.goto("/#library");
  await button(p, "Добавить книгу").click();
  await p.locator("dialog input[type=file]").setInputFiles(await fixture());
  await expect(p.locator("dialog")).toContainText("✓ EPUB 3");
  await button(p, "Открыть библиотеку").click();
  await p.locator(".tile .plain").first().click();
  await ready(p).waitFor();
  await button(p, "Далее").click();
  await expect(ready(p)).toContainText("Глава 2");
  const initial = await measure(p, true);
  expect(initial.visible).toBe(true);
  await p
    .locator(".selection")
    .getByRole("button", { name: "Заметка", exact: true })
    .click();
  await expect(p.getByLabel("Текст", { exact: true })).toHaveValue(quote);
  await p.getByLabel("Название", { exact: true }).fill("Маяк");
  await button(p, "Сохранить").click();
  await expect(p.locator("dialog")).toHaveCount(0);
  await button(p, "В библиотеку").click();
  await p.goto("/#notes");
  await expect(p.locator(".prose")).toContainText(quote);
  await button(p, "Создать карточку").click();
  await expect(p.getByLabel("Вопрос", { exact: true })).toHaveValue("Маяк");
  await button(p, "Сохранить").click();
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.goto("/#profile");
  const download = p.waitForEvent("download");
  await button(p, "Скачать копию").click();
  const copy = await readFile(await (await download).path());
  return { copy, scroll: initial.scroll };
}
async function check(p: Page, scroll: number) {
  await p.goto("/#memory");
  await expect(p.locator("main")).toContainText("Маяк");
  await p.goto("/#home");
  await resume(p).click();
  await expect(ready(p)).toContainText("Глава 2");
  expect(Math.abs((await measure(p)).scroll - scroll)).toBeLessThan(4);
  await p.setViewportSize({ width: 320, height: 760 });
  await button(p, "Настройки чтения").click();
  await p.getByRole("slider", { name: /Размер/ }).press("End");
  await expect(p.locator("article")).toHaveCSS("font-size", "36px");
  await button(p, "Закрыть").click();
  await button(p, "В библиотеку").click();
  await p.locator('.bottom a[href="#notes"]').click();
  await expect(p.locator(".prose")).toContainText(quote);
  await p.getByText(/^К месту в книге/).click();
  await expect(ready(p)).toContainText("Глава 2");
  const result = await measure(p);
  expect(result.visible, JSON.stringify(result)).toBe(true);
}
async function recover(page: Page, copy: Buffer, scroll: number) {
  await page.goto("/#profile");
  page.once("dialog", (d) => d.accept());
  await page.locator('input[accept=".intellect"]').setInputFiles({
    name: "beta.intellect",
    buffer: copy,
    mimeType: "application/octet-stream",
  });
  await expect(page.locator(".toast")).toHaveText("Готово");
  await check(page, scroll);
}
for (const width of [320, 390])
  test(
    "mobile restart and restore " + width,
    async ({ playwright, browserName, baseURL }) => {
      const profile = await mkdtemp(join(tmpdir(), "intellect-beta-"));
      const launch = (dir: string) =>
        playwright[browserName].launchPersistentContext(dir, {
          baseURL,
          viewport: { width, height: 760 },
          isMobile: true,
          hasTouch: true,
          executablePath:
            browserName === "chromium"
              ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
              : undefined,
        });
      let ctx = await launch(profile);
      try {
        const { copy, scroll } = await prepare(ctx.pages()[0]);
        await ctx.close();
        ctx = await launch(profile);
        await check(ctx.pages()[0], scroll);
        await ctx.close();
        ctx = await launch("");
        await recover(ctx.pages()[0], copy, scroll);
      } finally {
        await ctx.close();
        await rm(profile, { recursive: true, force: true });
      }
    },
  );

// Two real next start servers, one stable loopback origin. No request interception.
for (const coldHTTP of [false, true])
  test(
    "two tabs upgrade from previous build with offline lazy modules " +
      (coldHTTP ? "cold HTTP" : "warm HTTP"),
    async ({ browser, browserName, baseURL }) => {
      test.skip(
        browserName !== "chromium" || !process.env.BETA_OLD_PORT,
        "Requires a second production build",
      );
      const current = new URL(baseURL!);
      expect(["localhost", "127.0.0.1"]).toContain(current.hostname);
      let offline = false;
      let port = Number(process.env.BETA_OLD_PORT);
      const server = createServer((req, res) => {
        if (offline) {
          res.destroy();
          return;
        }
        const up = request(
          {
            hostname: "127.0.0.1",
            port,
            path: req.url,
            headers: req.headers,
            method: req.method,
          },
          (r) => {
            // Keep the HTTP cache from masking missing SW assets in the cold variant.
            if (coldHTTP && req.url?.startsWith("/_next/static/"))
              r.headers["cache-control"] = "no-store";
            res.writeHead(r.statusCode!, r.headers);
            r.pipe(res);
          },
        );
        up.on("error", () => {
          res.writeHead(502);
          res.end();
        });
        req.pipe(up);
      });
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve),
      );
      const address = server.address();
      if (!address || typeof address === "string")
        throw Error("Missing test port");
      const options = {
        baseURL: "http://127.0.0.1:" + address.port,
        viewport: { width: 390, height: 760 },
        hasTouch: true,
        isMobile: true,
      };
      let ctx = await browser.newContext(options);
      try {
        const a = await ctx.newPage();
        const { copy, scroll } = await prepare(a);
        await a.waitForFunction(() => navigator.serviceWorker.controller);
        let savedProgram = "";
        if (process.env.CHECK_STUDY13 === "1") {
          await a.goto("/#academy");
          await a
            .locator(".course")
            .filter({ hasText: "Цена денег во времени" })
            .getByRole("button", { name: "Начать" })
            .click();
          await expect(button(a, "Перейти к уроку")).toBeVisible();
          savedProgram = a.url();
        }
        const old = await a.evaluate(() => caches.keys());
        expect(old).toHaveLength(1);
        const b = await ctx.newPage();
        b.on("requestfailed", (req) =>
          console.log("failed", req.url(), req.failure()?.errorText),
        );
        b.on("pageerror", (err) =>
          console.log("tab B", err.message.slice(0, 200)),
        );
        await b.goto("/");
        await resume(b).waitFor();
        const doc = await b.evaluate(() => performance.timeOrigin);
        await a.goto("/#home");
        await resume(a).waitFor();
        port = Number(current.port);
        await a.evaluate(async () => {
          await (await navigator.serviceWorker.ready).update();
        });
        await Promise.all([
          a.waitForEvent("load"),
          button(a, "Новая версия · обновить").click(),
        ]);
        await expect(a.locator(".resume")).toContainText("Глава 2", {
          timeout: 30000,
        });
        expect(await b.evaluate(() => caches.keys())).not.toEqual(old);
        const loaded = await b.evaluate(() =>
          performance.getEntriesByType("resource").map((r) => r.name),
        );
        offline = true;
        await ctx.setOffline(true);
        const scripts: string[] = [];
        b.on("response", (r) => {
          if (
            r.request().resourceType() === "script" &&
            !loaded.includes(r.url()) &&
            r.fromServiceWorker()
          )
            scripts.push(r.url());
        });

        await resume(b).click();
        await expect(ready(b)).toContainText("Глава 2", { timeout: 10000 });
        expect(Math.abs((await measure(b)).scroll - scroll)).toBeLessThan(4);
        if (coldHTTP) expect(scripts.length).toBeGreaterThan(0);
        await button(b, "В библиотеку").click();
        await b.locator('.bottom a[href="#home"]').click();
        scripts.length = 0;
        await notes(b).click();
        await expect(b.locator(".prose")).toContainText(quote);
        if (coldHTTP) expect(scripts.length).toBeGreaterThan(0);
        expect(await b.evaluate(() => performance.timeOrigin)).toBe(doc);
        await b.close();
        const cold = await ctx.newPage();
        await check(cold, scroll);
        await button(cold, "В библиотеку").click();
        await button(cold, "О книге").click();
        await expect(cold.locator(".book-study")).toContainText(quote);
        await expect(cold.locator(".book-study summary")).toContainText(
          "Карточки · 1",
        );
        if (savedProgram) {
          await cold.keyboard.press("Escape");
          await cold.goto("/#academy");
          await expect(
            cold
              .locator(".course")
              .filter({ hasText: "Цена денег во времени" }),
          ).toHaveCount(0);
          await expect(cold.locator(".book-review")).toContainText("EPUB 3");
          await cold.goto(savedProgram);
          await expect(cold.locator("main h1")).toHaveText(
            "Цена денег во времени",
          );
          await expect(button(cold, "Перейти к уроку")).toBeVisible();
          await expect(cold.locator('a[href="#explore/economy"]')).toHaveCount(
            0,
          );
          await cold.goto("/#notes");
          await button(cold, "Редактировать").click();
          await cold
            .locator("dialog select:not([multiple])")
            .filter({
              has: cold.locator("option", { hasText: "Цена денег во времени" }),
            })
            .selectOption({ label: "Цена денег во времени" });
          await button(cold, "Сохранить").click();
          await expect(cold.locator("dialog")).toHaveCount(0);
          await cold.getByText(/^К месту в книге/).click();
          await expect(ready(cold)).toContainText(quote);
          expect((await measure(cold)).visible).toBe(true);
        }
        await ctx.close();
        offline = false;
        ctx = await browser.newContext(options);
        await recover(await ctx.newPage(), copy, scroll);
      } finally {
        await ctx.close();
        server.close();
        server.closeAllConnections();
      }
    },
  );

test("live DOI from Science via default provider", async ({ page }) => {
  test.skip(process.env.LIVE_DOI !== "1", "Opt in to a real Crossref request");
  const doi = "10.1038/nature12373";
  await page.goto("/#explore/books");
  await page.getByRole("link", { name: "Наука", exact: true }).click();
  await expect(page.getByLabel("Источник", { exact: true })).toHaveValue(
    "cross",
  );
  await button(page, doi).click();
  const response = page.waitForResponse((r) =>
    r.url().endsWith("/api/knowledge"),
  );
  await button(page, "Найти").click();
  const result = await response;
  expect(result.request().postDataJSON()).toMatchObject({
    q: doi,
    provider: "cross",
  });
  expect(result.status()).toBe(200);
  const hit = page.locator(".finding").filter({ hasText: doi });
  await expect(hit).toContainText(
    "Nanometre-scale thermometry in a living cell",
  );
});
