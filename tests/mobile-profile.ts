import { test as base } from "@playwright/test";
// Disposable disk-backed contexts support IndexedDB file storage in WebKit.
export const test = base.extend({
  page: async ({ playwright, browserName, baseURL }, use) => {
    const ctx = await playwright[browserName].launchPersistentContext("", {
      baseURL,
      viewport: { width: 390, height: 760 },
      isMobile: true,
      hasTouch: true,
      executablePath:
        browserName === "chromium"
          ? process.env.CHROMIUM_PATH || "/usr/bin/chromium"
          : undefined,
    });
    try {
      await use(ctx.pages()[0]);
    } finally {
      await ctx.close();
    }
  },
});
