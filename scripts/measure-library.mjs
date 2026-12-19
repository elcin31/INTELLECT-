import { chromium } from "@playwright/test";
import { strict as assert } from "node:assert";
const origin = new URL(process.env.TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(origin.hostname));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const options = {
  viewport: { width: 360, height: 780 },
  serviceWorkers: "block",
};
try {
  const seed = await browser.newContext(options);
  const setup = await seed.newPage();
  await setup.goto(origin.href + "#library");
  await setup.getByLabel("Поиск книг").waitFor();
  await setup.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("intellect-device");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result,
            tx = db.transaction("items", "readwrite"),
            store = tx.objectStore("items");
          tx.oncomplete = () => {
            db.close();
            resolve(true);
          };
          tx.onabort = () => reject(tx.error);
          for (let i = 0; i < 4000; i++) {
            const common = {
              id: "synthetic-" + i,
              created: i + 1,
              updated: i + 1,
              rev: 0,
            };
            store.add(
              i < 1000
                ? {
                    ...common,
                    kind: "book",
                    title: "Книга " + i,
                    author: "Автор " + (i % 40),
                    status: "0",
                    tags: "литература, история",
                    progress: 0,
                  }
                : {
                    ...common,
                    kind: i < 2500 ? "note" : "card",
                    title: "Запись " + i,
                    body: "Текст для измерения. ".repeat(20),
                  },
            );
          }
        };
      }),
  );
  const storageState = await seed.storageState({ indexedDB: true });
  await seed.close();
  const samples = [];
  for (let run = 0; run < 5; run++) {
    const ctx = await browser.newContext({ ...options, storageState });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector("main > .bookgrid .tile")) {
          observer.disconnect();
          requestAnimationFrame(() =>
            requestAnimationFrame(() => performance.mark("shelf")),
          );
        }
      });
      observer.observe(document, { subtree: true, childList: true });
    });
    await page.goto(origin.href + "#library");
    await page.waitForFunction(
      () => performance.getEntriesByName("shelf").length > 0,
    );
    const sample = await page.evaluate(async () => {
      const grid = document.querySelector("main > .bookgrid");
      const input = document.querySelector('input[aria-label="Поиск книг"]');
      const set = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set;
      const frames = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      const count = grid.querySelectorAll(".tile").length;
      const timings = [];
      for (let i = 0; i < 10; i++) {
        const q = "Книга " + (900 + i);
        const changed = new Promise((resolve) => {
          const o = new MutationObserver(() => {
            if (
              grid.querySelectorAll(".tile").length === 1 &&
              grid.querySelector("strong").textContent === q
            ) {
              o.disconnect();
              resolve(performance.now());
            }
          });
          o.observe(grid, {
            subtree: true,
            childList: true,
            characterData: true,
          });
        });
        const start = performance.now();
        set.call(input, q);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const dom = (await changed) - start;
        await frames();
        timings.push([dom, performance.now() - start]);
        set.call(input, "");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await frames();
      }
      return {
        cold: performance.getEntriesByName("shelf")[0].startTime,
        count,
        timings,
      };
    });
    assert.equal(sample.count, 50);
    samples.push(sample);
    await ctx.close();
  }
  const stats = (a) => {
    a.sort((x, y) => x - y);
    return [0.5, 0.95].map((p) => +a[Math.ceil(p * a.length) - 1].toFixed(1));
  };
  console.log(
    JSON.stringify({
      version: browser.version(),
      coldMs: samples.map((s) => Math.round(s.cold)),
      cold: stats(samples.map((s) => s.cold)),
      dom: stats(samples.flatMap((s) => s.timings.map((t) => t[0]))),
      twoFrames: stats(samples.flatMap((s) => s.timings.map((t) => t[1]))),
    }),
  );
} finally {
  await browser.close();
}
