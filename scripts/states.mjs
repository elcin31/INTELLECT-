import { chromium, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { writeFileSync } from "node:fs";
const root = process.env.TEST_URL || "http://localhost:3000";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await c.newPage();
const report = { errors: [], accessibility: {} };
p.on("pageerror", (e) => report.errors.push(e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function shot(key) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({
    path: "docs/screenshots/" + key + "-1440.png",
    animations: "disabled",
  });
  const a = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  report.accessibility[key] = a.violations.map((v) => [
    v.id,
    v.nodes.slice(0, 2).map((n) => n.target),
  ]);
}
try {
  await p.goto(root);
  await p.getByText("Белые ночи").first().click();
  await p.locator("article").waitFor();
  await click("Заметка");
  await p.getByLabel("Название", { exact: true }).fill("Голос рассказчика");
  await p
    .getByLabel("Текст", { exact: true })
    .fill("Почему рассказчик обращается к читателю в первой же фразе?");
  await click("Сохранить");
  await click("В библиотеку");
  await p.goto(root + "/#notes");
  await p.locator(".prose").waitFor();
  await click("Создать карточку");
  await click("Сохранить");
  await p.goto(root + "/#memory");
  await click("Показать ответ");
  await click("Хорошо");
  await p
    .getByText(/История ответов · 1/)
    .first()
    .waitFor();
  await p.goto(root + "/#analytics");
  await p.locator(".recharts-wrapper").waitFor();
  await shot("activity");
  await p.goto(root + "/#home");
  await click("Сменить тему");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await shot("dark");
  await click("Сменить тему");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "light");
  await shot("light");
  await p.goto(root + "/#notes");
  await p.locator(".prose").waitFor();
  await shot("annotation");
  const session = await c.newCDPSession(p);
  await session.send("Storage.overrideQuotaForOrigin", {
    origin: root,
    quotaSize: 1024,
  });
  await p.goto(root + "/#library");
  await click("Добавить книгу");
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "quota.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Long local sample ".repeat(400000)),
    });
  await p.locator("dialog [role=status] p").first().waitFor();
  report.quota = await p.locator("dialog [role=status]").innerText();
} finally {
  writeFileSync("docs/states.json", JSON.stringify(report, null, 2));
  await b.close();
}
