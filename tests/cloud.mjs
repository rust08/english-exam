// Run explicitly against an isolated test profile. Never reuse a learner's code.
import { chromium, webkit } from "playwright";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const host = process.env.SYNC_URL;
if (!host) throw Error("SYNC_URL required");
const chrome = await chromium.launch({ executablePath: process.env.CHROMIUM });
const safari = await webkit.launch();
try {
  async function page(browser, width) {
    const p = await browser.newPage({
      viewport: { width, height: 650 },
      ignoreHTTPSErrors: true,
    });
    if (process.env.LOCAL_UI)
      await p.route(host + "/**", (r) => {
        const path = new URL(r.request().url()).pathname;
        if (path === "/api/sync") return r.continue();
        return r.fulfill({
          path: resolve(
            "dist",
            path.startsWith("/assets/") ? path.slice(1) : "index.html",
          ),
        });
      });
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => console.error(e.message));
    await p.goto(host + "/settings");
    await p.getByText("Создать код").waitFor();
    return p;
  }
  const a = await page(safari, 320),
    b = await page(chrome, 1366);
  const btn = (p, name) => p.getByRole("button", { name, exact: true }).click();
  const done = (p) =>
    p
      .locator("footer")
      .getByText("Синхронизировано", { exact: true })
      .waitFor();
  const exam = "/lesson/lesson-17";
  await a.goto(host + exam);
  for (const n of ["К заданиям", "Пропустить", "Пропустить"]) await btn(a, n);
  await a.locator("input").fill("do");
  await a.goto(host + "/settings");
  await btn(a, "Создать код");
  await done(a);
  const code = await a.getByLabel("Личный код").inputValue();
  assert.equal(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  await b.evaluate(() =>
    localStorage.setItem("kamchatka.diary.v1.star.to-be", "true"),
  );
  await b.getByPlaceholder("Вставь личный код").fill(code);
  await btn(b, "Подключить");
  await done(b);
  await b.goto(host + exam);
  assert.equal(await b.locator("input").inputValue(), "do");
  await b.locator("input").fill("does");
  await btn(b, "Синхронизировать сейчас");
  await done(b);
  await a.reload();
  await done(a);
  assert.equal(
    await a.evaluate(() =>
      localStorage.getItem("kamchatka.diary.v1.star.to-be"),
    ),
    "true",
  );
  await a.goto(host + exam);
  assert.equal(await a.locator("input").inputValue(), "does");
  await btn(a, "Сдать тест");
  await btn(a, "Подтвердить сдачу");
  await a.locator(".again").first().waitFor();
  await btn(a, "Синхронизировать сейчас");
  await done(a);
  await b.reload();
  await b.locator(".again").first().waitFor();
  await b.goto(host + "/progress");
  await b.locator(".stats strong").first().waitFor();
  assert.equal((await b.locator(".stats strong").allTextContents())[1], "1");
  console.log(
    "WebKit ↔ Chromium, existing draft, bookmark, edit, submission, points OK",
  );
} finally {
  await chrome.close();
  await safari.close();
}
