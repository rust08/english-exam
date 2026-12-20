import { webkit, chromium, devices } from "playwright";
import assert from "node:assert/strict";
const host = "http://127.0.0.1:4307";
const w = await webkit.launch(),
  c = await chromium.launch({ executablePath: process.env.CHROMIUM });
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const input = (p) => p.getByLabel("Перевод", { exact: true });
const done = (p) =>
  p.locator("footer").getByText("Синхронизировано", { exact: true }).waitFor();
try {
  const a = await w.newPage({ ...devices["iPhone 13"], deviceScaleFactor: 1 }),
    b = await c.newPage();
  await a.goto(host + "/tickets");
  await a.getByText("Где что находится", { exact: true }).first().tap();
  await a.waitForURL("**/tickets/room");
  await a.locator("textarea").waitFor();
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [430, 932],
    [390, 844],
  ]) {
    await a.setViewportSize({ width, height });
    assert(
      await a.evaluate(
        () =>
          document.querySelector(".room-scene svg").getBoundingClientRect()
            .height > 110 &&
          document.documentElement.scrollWidth <= innerWidth &&
          parseInt(
            getComputedStyle(document.querySelector("textarea")).fontSize,
          ) >= 16,
      ),
    );
  }
  await a.screenshot({ path: "/tmp/iphone7.png" });
  await input(a).fill("The picture is to the right of the desk.");
  await input(a).press("Enter");
  await a.getByText(/Проверь направление/).waitFor();
  await click(a, "Ещё раз");
  await input(a).fill("The picture is to the left of the desk.");
  await click(a, "Проверить");
  await a.getByText("Совпало", { exact: true }).waitFor();
  await click(a, "Дальше");
  await input(a).fill("There is a window");
  await a.reload();
  assert.equal(await input(a).inputValue(), "There is a window");
  await a.goto(host + "/settings");
  await click(a, "Создать код");
  await done(a);
  const code = await a.getByLabel("Личный код").inputValue();
  await b.goto(host + "/settings");
  await b.getByPlaceholder("Вставь личный код").fill(code);
  await click(b, "Подключить");
  await done(b);
  await b.goto(host + "/tickets/room");
  assert.equal(await input(b).inputValue(), "There is a window");
  await b.goto(host + "/tickets/phrases");
  await input(b).fill("We go skiing on Sundays.");
  await click(b, "Проверить");
  await click(b, "Синхронизировать сейчас");
  await done(b);
  await a.reload();
  await done(a);
  await a.goto(host + "/tickets/phrases");
  await click(a, "Назад");
  assert.equal(await input(a).inputValue(), "We go skiing on Sundays.");
  console.log(
    "WebKit mobile + Chromium, direction, retry, reload, sync both ways OK",
  );
} finally {
  await w.close();
  await c.close();
}
