import { chromium, webkit, devices } from "playwright";
import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
const url = "http://127.0.0.1:4307";
const c = await chromium.launch({ executablePath: process.env.CHROMIUM }),
  w = await webkit.launch();
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const done = (p) =>
  p.locator("footer").getByText("Синхронизировано", { exact: true }).waitFor();
const records = lessons
  .slice(0, 3)
  .map((l) => [
    l.storage,
    JSON.stringify({
      version: 2,
      page: "finish",
      revision: 17,
      answers: Object.fromEntries(
        l.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
      ),
    }),
  ]);
const check = async (p, n, score) => {
  await p.goto(url + "/progress");
  await done(p);
  await p.locator(".stats strong").first().waitFor();
  assert.deepEqual(
    (await p.locator(".stats strong").allTextContents()).slice(0, 2),
    [String(n), String(score)],
  );
};
try {
  const a = await w.newPage({ ...devices["iPhone 13"] }),
    b = await c.newPage();
  for (const p of [a, b]) p.setDefaultTimeout(10000);
  await a.goto(url + "/restore");
  await a.locator("h1").waitFor();
  const action = "Я прошла уроки 2 и 3";
  assert.equal(await a.getByText(action).count(), 0);
  await a.evaluate(([k, v]) => localStorage.setItem(k, v), records[0]);
  await a.goto(url + "/settings");
  await click(a, "Создать код");
  await done(a);
  const code = await a.getByLabel("Личный код").inputValue();
  await b.goto(url + "/settings");
  await b.getByPlaceholder("Вставь личный код").fill(code);
  await click(b, "Подключить");
  await done(b);
  await check(a, 1, 6);
  await a.goto(url + "/restore");
  await done(a);
  await click(a, action);
  await done(a);
  await a.getByText("Перейти к уроку 4 →").waitFor();
  assert.equal(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  for (const p of [a, b]) {
    await check(p, 3, 6);
    assert.deepEqual(
      await p.evaluate(
        (rs) => rs.map(([k]) => localStorage.getItem(k)),
        records,
      ),
      [records[0][1], null, null],
    );
    await p.goto(url);
    await p.locator(".hero").getByText("Урок 04", { exact: true }).waitFor();
  }
  await b.evaluate(
    (rs) => rs.forEach(([k, v]) => localStorage.setItem(k, v)),
    records.slice(1),
  );
  await check(b, 3, 36);
  await check(a, 3, 36);
  assert.equal(await a.getByText(/отметка восстановлена/).count(), 0);
  console.log("PASS 1 → 3 lessons, 6 → 6 → 36 points, real records survive");
} finally {
  await c.close();
  await w.close();
}
