import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { exam } from "../src/release.ts";
import { snapshot } from "./snapshot.mjs";
import { mkdir } from "node:fs/promises";
export async function releaseTest(browser, url, webkit) {
  const context = await browser.newContext();
  const p = await context.newPage();
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const input = p.locator("input");
  await mkdir("screens/release", { recursive: true });
  async function layout(name) {
    await p.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 390, 430, 768, 1366, 1920]) {
      await p.setViewportSize({ width, height: 800 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      );
      if (!webkit && [390, 1366].includes(width))
        await snapshot(p, "screens/release/" + width + "-" + name + ".png");
    }
    await p.setViewportSize({ width: 390, height: 800 });
  }
  async function answer(t) {
    if (t.kind === "choice") await click(t.answer);
    else {
      await input.fill(t.answer);
      await input.press("Enter");
    }
    await see("Верно!");
  }
  await p.goto(url);
  await p.evaluate(
    (old) =>
      old.forEach((l, i) =>
        localStorage.setItem(
          l.legacy ?? l.storage,
          JSON.stringify({
            version: i ? 2 : 1,
            page: "finish",
            index: l.steps.length - 1,
            answers: Object.fromEntries(
              l.steps.map((s, j) => [
                i ? s.id : j,
                { value: s.main.answer, help: false },
              ]),
            ),
          }),
        ),
      ),
    lessons.slice(0, 7),
  );
  await p.reload();
  await see(lessons[7].intro.title);
  await p.getByText(/Баллы за активность · 76/).waitFor();
  await layout("today");
  await p.goto(url + "/course");
  await see("Карта курса");
  assert.equal(await p.locator(".modules section:has(a)").count(), 11);
  await layout("map");
  for (const l of lessons.slice(7, 16)) {
    await p.goto(url + "/lesson/" + l.id);
    await see(l.intro.heading);
    await layout(l.id);
    await click("К заданиям");
    let draft = false,
      reading = false;
    for (const [i, s] of l.steps.entries()) {
      await see(s.main.prompt);
      if (!i) {
        await click("Не знаю");
        await click("Ещё один пример");
        await answer(s.extra);
      } else {
        if (s.main.reading && !reading) {
          await layout(l.id + "-text");
          reading = true;
        }
        if (!draft && s.main.kind === "input") {
          await input.fill("draft");
          await p.getByText("Открыть конспект").click();
          await click("Для переписывания");
          await see("Обычный режим");
          await p.getByText("Вернуться к уроку").click();
          await p.reload();
          assert.equal(await input.inputValue(), "draft");
          draft = true;
        }
        await answer(s.main);
      }
      await click(i === l.steps.length - 1 ? "К итогам" : "Дальше");
    }
    await see("Что повторить · 1");
    await click("Повторить ошибки");
    await answer(l.steps[0].extra);
    await click("К итогам");
    await see("Повторение завершено!");
    await p.reload();
    await see("Что повторить · 0");
    console.log(l.id, "completed + retry OK");
  }
  const path = url + "/lesson/" + exam.id;
  await p.goto(path);
  await click("К заданиям");
  await see(exam.steps[0].main.prompt);
  const second = await context.newPage();
  await second.goto(path);
  await second.getByText(exam.steps[0].main.prompt).waitFor();
  await click("Пропустить");
  await second.getByText(exam.steps[1].main.prompt).waitFor();
  await second.close();
  const read = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), exam.storage);
  for (let round = 0; round < 2; round++) {
    for (let i = round ? 0 : 1; i < 15; i++) {
      const t = exam.steps[i].main;
      await see(t.prompt);
      assert.equal(await p.locator(".feedback").count(), 0);
      if (t.kind === "choice") {
        await click(t.answer);
        await p.locator("[aria-pressed=true]").first().waitFor();
      } else {
        await input.fill(t.answer);
        if (i === 2 && !round) {
          await p.reload();
          assert.equal(await input.inputValue(), t.answer);
          await layout("exam");
          assert.deepEqual((await read()).answers, {});
        }
      }
      if (i < 14) await click("Дальше");
    }
    if (!round) {
      await click("Вопрос 1, без ответа");
      await click("leave");
      await click("Вопрос 15, есть ответ");
      await see(exam.steps[14].main.prompt);
    }
    await click("Сдать тест");
    await click("Подтвердить сдачу");
    await see("Итог по навыкам");
    await p.reload();
    await see("Самостоятельно · " + (round ? 15 : 14));
    await see("За активность · 15 из 15 баллов");
    if (!round) {
      await layout("results");
      await p.getByText("Привычки · 0 из 1").click();
      await p.getByText("Конспект · Привычки").click();
      await p.getByText("Вернуться к уроку").click();
      await click("Повторить ошибки");
      await answer(exam.steps[0].extra);
      await click("К итогам");
      await see("Повторение завершено!");
      await click("Пройти урок ещё раз");
      await click("К заданиям");
    }
  }
  assert.equal((await read()).original["final-leaves"].value, "leave");
  await p.goto(url + "/progress");
  await see("Мой прогресс");
  assert.deepEqual(await p.locator(".stats strong").allTextContents(), [
    "17",
    "161",
    "0",
  ]);
  await p.goto(url);
  await see("Занятие завершено");
  assert.deepEqual(errors, []);
  await context.close();
  console.log("76 → 161, 2 tabs, resubmit OK");
}
