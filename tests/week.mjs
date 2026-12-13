import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { snapshot } from "./snapshot.mjs";

export async function weekTest(browser, url, webkit) {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(6000);
  await mkdir("screens/week", { recursive: true });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const input = page.locator("input");
  const widths = [320, 360, 390, 430, 768, 1366, 1920];
  async function check(name) {
    await page.evaluate(() => document.fonts.ready);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 820 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      );
      if (!webkit && [390, 1366].includes(width))
        await snapshot(page, "screens/week/" + width + "-" + name + ".png");
    }
    await page.setViewportSize({ width: 390, height: 820 });
  }
  async function submit(task, value = task.answer) {
    if (task.kind === "choice") await click(value);
    else {
      await input.fill(value);
      await input.press("Enter");
    }
    await see("Верно!");
  }
  await page.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => [], cancel() {} },
    }),
  );
  await page.goto(url);
  await page.evaluate(
    ([one, two]) => {
      localStorage.setItem(
        one.legacy,
        JSON.stringify({
          page: "finish",
          index: 5,
          answers: Object.fromEntries(
            one.steps.map((s, i) => [i, { value: s.main.answer, help: false }]),
          ),
        }),
      );
      localStorage.setItem(
        two.storage,
        JSON.stringify({
          version: 2,
          page: "finish",
          revision: 12,
          index: 19,
          answers: Object.fromEntries(
            two.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
          ),
        }),
      );
    },
    lessons.slice(0, 2),
  );
  await page.reload();
  await page.getByText(/Баллы за активность · 26/).waitFor();
  await check("today");
  await page.goto(url + "/course");
  await see("Карта курса");
  assert.equal(await page.locator(".modules a").count(), 17);
  assert.equal(await page.locator(".modules section:has(a)").count(), 11);
  await check("course");
  for (const l of lessons.slice(2, 7)) {
    await page.goto(url);
    await see(l.intro.title);
    await click("Начать");
    await see(l.intro.heading);
    await page.getByText("Почему так?", { exact: true }).click();
    await see(l.intro.grammar);
    await check(l.id + "-intro");
    await page.locator(".audio").first().click();
    await see("Озвучка недоступна. Можно прочитать фразу и идти дальше.");
    await click("К заданиям");
    let draft = false,
      reading = false;
    for (const [i, s] of l.steps.entries()) {
      const t = s.main;
      await see(t.prompt);
      if (i === 0) {
        const wrong = t.options.find((v) => v !== t.answer);
        await click(wrong);
        await see("Пока не совсем. Разберём вместе.");
        assert.ok(
          (await page.locator(".feedback").innerText()).includes(t.why),
        );
        await click("Ещё один пример");
        await see(s.extra.prompt);
        await submit(s.extra);
      } else {
        if (t.reading && !reading) {
          reading = true;
          await page.getByText("Словарь", { exact: true }).click();
          assert.ok(
            (await page.locator(".passage").innerText()).includes(
              t.reading.vocabulary,
            ),
          );
          assert.equal(await page.getByText("Сверить перевод").count(), 0);
          await check(l.id + "-read");
        }
        if (t.kind === "input" && !draft) {
          draft = true;
          const value = t.answer.slice(0, 2);
          await input.focus();
          await page.keyboard.type(value);
          await page.getByText("Открыть конспект").click();
          await page.waitForURL("**/notes/" + l.note);
          await click("Для переписывания");
          await see("Обычный режим");
          await check(l.id + "-note");
          await click("Обычный режим");
          await page.emulateMedia({ media: "print" });
          assert.equal(
            await page.getByRole("button", { name: "Печать" }).isVisible(),
            false,
          );
          assert.ok(await page.locator(".sheet h1").isVisible());
          if (!webkit)
            await page.pdf({ path: "/tmp/" + l.note + ".pdf", format: "A4" });
          await page.emulateMedia({ media: "screen" });
          await page.getByText("Вернуться к уроку").click();
          await page.reload();
          assert.equal(await input.inputValue(), value);
          await page.locator("header .back").click();
          await see(l.intro.title);
          await click("Продолжить");
          assert.equal(await input.inputValue(), value);
        }
        if (t.time || s.id === "ps-question") await check(s.id);
        await submit(t, t.alternatives?.at(-1) ?? t.answer);
        if (t.reading) {
          await page.getByText("Сверить перевод", { exact: true }).click();
          assert.ok(
            (await page.locator(".feedback").innerText()).includes(
              t.reading.meaning,
            ),
          );
        }
      }
      await click(i === 9 ? "К итогам" : "Дальше");
    }
    await see("Самостоятельно · 9");
    await see("Что повторить · 1");
    const read = () =>
      page.evaluate((k) => JSON.parse(localStorage.getItem(k)), l.storage);
    const initial = await read();
    if (l.oral) {
      assert.equal(
        await page.getByText(l.oral.sample[0], { exact: true }).count(),
        0,
      );
      await click("Я попробовала · показать образец");
      await see(l.oral.check);
      await check(l.id + "-story");
      await click("Попробовать ещё раз");
      assert.deepEqual(await read(), initial);
    }
    await click("Повторить ошибки");
    await submit(l.steps[0].extra);
    await click("К итогам");
    await see("Повторение завершено!");
    await page.reload();
    await see("Повторение завершено!");
    assert.deepEqual((await read()).original, initial.answers);
    assert.deepEqual((await read()).earned, ["retry"]);
    await see("За активность · 10 из 10 баллов");
    console.log(l.id, "10 main + alternate, note, retry, reload, history OK");
  }
  await page.goto(url + "/progress");
  await see("Мой прогресс");
  assert.deepEqual(await page.locator(".stats strong").allTextContents(), [
    "7",
    "76",
    "0",
  ]);
  assert.equal(await page.locator(".won").count(), 3);
  await check("progress");
  await page.goto(url);
  await see(lessons[7].intro.title);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("DEV-04: 26 → 76, five sections, seven widths OK");
}
