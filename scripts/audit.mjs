import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const root = process.env.TEST_URL || "http://localhost:3000";
const out = "docs/screenshots";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const report = { metrics: {}, axe: {}, overflow: [], errors: [] };
const sizes = [
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
const save = () =>
  writeFileSync("docs/audit.json", JSON.stringify(report, null, 2));
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => report.errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.warn(m.text().slice(0, 200));
  });
  await p.addInitScript({
    content:
      readFileSync("node_modules/web-vitals/dist/web-vitals.iife.js", "utf8") +
      "\n;window.webVitals=webVitals",
  });
  await p.addInitScript(() => {
    addEventListener("load", () => {
      window.metrics = {};
      for (const k of ["LCP", "INP", "CLS"])
        window.webVitals["on" + k]((x) => (window.metrics[x.name] = x.value), {
          reportAllChanges: true,
        });
    });
  });
  async function visit(key) {
    await p.goto(root + "/#" + key);
    await p.waitForFunction(
      (k) =>
        location.hash === "#" + k &&
        document.querySelector('[aria-current=page][href="#' + k + '"]'),
      key,
    );
    await p.locator("h1").first().waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(500);
  }
  async function capture(key, all = true) {
    for (const [width, height] of all ? sizes : [sizes[0], sizes[4]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        report.overflow.push([key, width]);
      await p.screenshot({
        path: out + "/" + key + "-" + width + ".png",
        animations: "disabled",
      });
    }
    console.log(key);
  }
  async function check(key) {
    const result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    report.axe[key] = result.violations.map((v) => [
      v.id,
      v.impact,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]);
    save();
  }
  await visit("home");
  await p.locator(".search").click();
  await p.locator("dialog").waitFor();
  await p.keyboard.press("Escape");
  await p.waitForTimeout(900);
  report.metrics = await p.evaluate(() => window.metrics);
  console.log(report.metrics);
  await capture("home");
  await check("home");
  for (const key of [
    "library",
    "academy",
    "profile",
    "memory",
    "analytics",
    "notes",
    "research",
    "encyclopedia",
    "language",
    "atlas",
    "journal",
  ]) {
    await visit(key);
    await capture(key, ["library", "academy"].includes(key));
    if (["library", "academy", "profile", "notes", "analytics"].includes(key))
      await check(key);
  }
  await visit("home");
  await p.getByText("Белые ночи").first().click();
  await p.locator("article").waitFor();
  await capture("reader");
  await check("reader");
  await visit("atlas");
  await p.getByText("Добавить разбор «Белых ночей»").click();
  await p.locator("input[type=checkbox]").uncheck();
  await p.locator(".map").waitFor();
  await visit("graph");
  await p.locator(".map").waitFor();
  await capture("graph");
  await check("graph");
} finally {
  save();
  await browser.close();
}
