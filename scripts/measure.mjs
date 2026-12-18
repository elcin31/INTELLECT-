import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
const root = process.env.TEST_URL || "http://localhost:3000";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const report = [];
try {
  for (const width of [1440, 390])
    for (let i = 0; i < 3; i++) {
      const c = await b.newContext({
        viewport: { width, height: width === 390 ? 844 : 900 },
        isMobile: width === 390,
      });
      const p = await c.newPage();
      await p.addInitScript({
        content:
          readFileSync(
            "node_modules/web-vitals/dist/web-vitals.iife.js",
            "utf8",
          ) +
          `
window.results={};
for(const name of ['LCP','INP','CLS'])webVitals['on'+name](metric=>{
 results[name]=metric.value;
 if(name==='LCP')results.element=metric.entries.at(-1)?.element?.className;
},{reportAllChanges:true})
`,
      });
      await p.goto(root);
      await p.locator(".hero").waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(1000);
      await p.locator(".search").click();
      await p.locator("dialog").waitFor();
      await p.keyboard.press("Escape");
      await p.waitForTimeout(1000);
      const row = await p.evaluate(() => ({
        ...window.results,
        bytes: performance
          .getEntriesByType("resource")
          .reduce((n, r) => n + r.transferSize, 0),
        resources: performance
          .getEntriesByType("resource")
          .filter(
            (r) => r.initiatorType === "script" || r.name.includes("arcadia"),
          )
          .map((r) => [
            r.name.split("/").pop(),
            Math.round(r.startTime),
            Math.round(r.responseEnd),
            r.transferSize,
          ]),
      }));
      console.log(width, i, row.LCP, row.INP, row.CLS, row.bytes);
      report.push({ width, ...row });
      await c.close();
    }
} finally {
  await b.close();
  writeFileSync(
    process.argv[2] || "docs/performance.json",
    JSON.stringify(report, null, 2),
  );
}
