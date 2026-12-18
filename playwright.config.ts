import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 120000,
  expect: { timeout: 18000 },
  use: {
    baseURL: process.env.TEST_URL || "http://localhost:3000",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    },
    viewport: { width: 1440, height: 900 },
  },
});
