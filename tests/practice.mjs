import { practice } from "../src/practice.ts";
import { steps } from "../src/lesson.ts";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { snapshot } from "./snapshot.mjs";
export async function practiceTest(browser, url, webkit, solo = false) {
  await mkdir("screens/practice", { recursive: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = async (text) =>
    page.getByText(text, { exact: true }).first().waitFor();
  const widths = [320, 360, 390, 430, 768, 1366, 1920];
  async function layout(name) {
    if (solo) return;
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      );
      if (!webkit && [390, 1366].includes(width))
        await snapshot(page, "screens/practice/" + width + "-" + name + ".png");
    }
    await page.setViewportSize({ width: 360, height: 760 });
  }
  await page.goto(url);
  await page.evaluate(
    (answers) =>
      localStorage.setItem(
        "kamchatka.lesson1.v1",
        JSON.stringify({ page: "finish", index: 5, answers }),
      ),
    Object.fromEntries(
      steps.map((s, i) => [i, { value: s.main.answer, help: false }]),
    ),
  );
  await page.reload();
  await see(practice.intro.title);
  await click("Начать");
  await click("К заданиям");
  for (const [i, { main: t }] of practice.steps.entries()) {
    await see(t.prompt);
    if ([0, 7, 10, 12, 15, 18].includes(i)) await layout("step-" + (i + 1));
    if (!solo && i === 2) {
      await click("Подсказка");
      await see(practice.steps[i].hint);
    }
    if (t.kind === "choice") await click(t.answer);
    else if (t.kind === "order") {
      if (i === 7) {
        await click("Добавить is 1");
        await click("Добавить is 5");
        await page.reload();
        await click("Убрать is 1");
        await click("Убрать is 5");
      }
      const used = new Set();
      for (const word of t.answer.split(" ")) {
        const j = t.options.findIndex((v, k) => v === word && !used.has(k));
        used.add(j);
        await click(
          "Добавить " +
            word +
            (t.options.indexOf(word) !== t.options.lastIndexOf(word)
              ? " " + (j + 1)
              : ""),
        );
      }
      await click("Проверить");
    } else {
      const value =
        i === 18
          ? solo
            ? "It's 08:30"
            : "now at half past ten"
          : i === 19
            ? solo
              ? "I get up at 08:30"
              : "I get up at eight thirty."
            : (t.alternatives?.[0] ?? t.answer);
      await page.locator("input").fill(value);
      if (i === 14) {
        await page.getByText("Открыть конспект").click();
        await page.getByText("Вернуться к уроку").click();
        await page.reload();
        assert.equal(await page.locator("input").inputValue(), value);
      }
      await page.locator("input").press("Enter");
    }
    if (!solo && i === 18) {
      await clickCheck();
      async function clickCheck() {
        await page.getByText(/Здесь at лишнее/).waitFor();
        await page.getByText(/Не хватает It is/).waitFor();
        await page.getByText(/Проверь час/).waitFor();
      }
      await layout("feedback");
      await click("Ещё один пример");
      await page.locator("input").fill("It’s 6:30");
      await click("Проверить");
    }
    await see("Верно!");
    if (i === 14) {
      await page.reload();
      await see("Верно!");
    }
    await click(i === 19 ? "К итогам" : "Дальше");
  }
  if (solo) {
    await see("Самостоятельно · 20");
    await page.reload();
    await see("Самостоятельно · 20");
    await see("Что повторить · 0");
    assert.deepEqual(
      await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)).earned,
        practice.storage,
      ),
      ["solo"],
    );
    await page.close();
    console.log("20 independent answers including 08:30, zero errors, solo OK");
    return;
  }
  await see("Самостоятельно · 18");
  await see("Что повторить · 1");
  await layout("results");
  await click("Повторить ошибки");
  await page.locator("input").fill("It's six thirty");
  await click("Проверить");
  await see("Верно!");
  await click("К итогам");
  await click("Вернуться на главную");
  await page.getByRole("link", { name: "Прогресс", exact: true }).click();
  await page.reload();
  await see("Мой прогресс");
  assert.deepEqual(await page.locator(".stats strong").allTextContents(), [
    "2",
    "26",
    "0",
  ]);
  await page.close();
  console.log(
    "Lesson 2: 20 steps, old save, draft, hints, feedback, retry, 26 points OK",
  );
}
