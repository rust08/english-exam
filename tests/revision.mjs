import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { snapshot } from "./snapshot.mjs";

export async function revisionTest(browser, url, webkit) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(5500);
  const [one, two] = lessons;
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const input = page.locator("input");
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const open = (l) => page.goto(url + "/lesson/" + l.id);
  const switchTo = async (l) => {
    await page.locator("header .back").click();
    await page.getByRole("link", { name: "Курс", exact: true }).click();
    await page.locator('.modules a[href="/lesson/' + l.id + '"]').click();
  };
  async function capture(name) {
    if (webkit) return;
    for (const width of [390, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      await snapshot(page, "screens/practice/" + width + "-" + name + ".png");
    }
  }
  async function seed(l, index) {
    const answers = Object.fromEntries(
      l.steps
        .slice(0, index)
        .map((s) => [s.id, { value: s.main.answer, help: false }]),
    );
    await page.evaluate(
      ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
      [
        l.storage,
        { version: 2, index, page: "practice", answers, revision: 10 },
      ],
    );
  }
  await page.goto(url);
  await seed(one, 5);
  await seed(two, 18);
  await page.evaluate(() =>
    sessionStorage.setItem(
      "kamchatka.draft",
      JSON.stringify({ id: "lesson-02.be02-19.10", value: "It's" }),
    ),
  );
  await open(two);
  assert.equal(await input.inputValue(), "It's");
  await input.fill("It's 08:30");
  await capture("input-0830");
  await switchTo(one);
  await input.fill("is");
  await switchTo(two);
  await page.reload();
  assert.equal(await input.inputValue(), "It's 08:30");
  await switchTo(one);
  await page.reload();
  assert.equal(await input.inputValue(), "is");
  await switchTo(two);
  assert.equal(await input.inputValue(), "It's 08:30");
  const stale = await page.context().newPage();
  await stale.goto(url + "/lesson/" + two.id);
  await stale.locator("input").fill("stale");
  await click("Проверить");
  await see("Верно!");
  await stale.getByText("Верно!", { exact: true }).waitFor({ timeout: 5000 });
  await stale.close();
  await page.reload();
  await see("Верно!");
  await capture("time-0830");
  await click("Дальше");
  assert.equal(await input.inputValue(), "");
  await input.fill("I get up at 08:30");
  await click("Проверить");
  await see("Верно!");
  await click("К итогам");
  await see("Самостоятельно · 20");
  await page.reload();
  await see("Самостоятельно · 20");
  const read = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)), two.storage);
  assert.deepEqual((await read()).earned, ["solo"]);
  await click("Пройти урок ещё раз");
  await see("К заданиям");
  assert.equal((await read()).original["be02-19"].value, "It's 08:30");
  await click("К заданиям");
  for (const review of [false, true]) {
    for (const [i, s] of two.steps.entries()) {
      for (const t of review ? [s.extra] : [s.main, s.extra]) {
        await see(t.prompt);
        if (i === 18) assert.equal(await input.inputValue(), "");
        await click("Подсказка");
        const hint = t.hint ?? s.hint;
        await see(hint);
        if (i === 11 && t === s.extra && !review) await capture("extra-12");
        if (i === 11 || i === 14) {
          await input.fill("Yes, I'm");
          await click("Проверить");
        } else await click("Не знаю");
        const details = page.locator(".feedback details");
        await details.locator("summary").click();
        assert.ok((await details.innerText()).includes(hint));
        if (i === 11 || i === 14)
          assert.equal(
            (await page.locator(".feedback").innerText()).includes(
              "оставь глагол полным",
            ),
            i === 11,
          );
        await click(
          t === s.main ? "Ещё один пример" : i === 19 ? "К итогам" : "Дальше",
        );
      }
    }
    if (!review) await click("Повторить ошибки");
  }
  await see("Повторение завершено!");
  assert.deepEqual((await read()).earned, ["solo"]);
  assert.equal((await read()).original["be02-20"].value, "I get up at 08:30");
  await context.close();
  console.log("R1: two drafts, stale tab, 08:30, solo, history, 60 hints OK");
}
