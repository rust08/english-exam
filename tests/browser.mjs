import { snapshot } from "./snapshot.mjs";
import { recoverHistory, regressions, allAssisted } from "./regressions.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("screens", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  await regressions(browser);
  await allAssisted(browser);
  for (const width of [360, 1366])
    for (const assisted of [false, true]) {
      const context = await browser.newContext({
        viewport: { width, height: width === 360 ? 800 : 768 },
        hasTouch: width === 360,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() =>
        Object.defineProperty(window, "speechSynthesis", { value: undefined }),
      );
      await page.goto(process.env.URL || "http://localhost:5173");
      const see = (t) => page.getByText(t, { exact: true }).first().waitFor();
      async function check(name) {
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              [...document.querySelectorAll("button")].every(
                (b) => b.offsetHeight >= 44,
              ),
          ),
          name,
        );
        if (name)
          await snapshot(page, "screens/" + width + "-" + name + ".png");
      }
      async function click(name) {
        const b = page.getByRole("button", { name, exact: true });
        if (width === 360) await b.tap();
        else await b.click();
        await page.waitForTimeout(50);
        await check();
      }
      await see("Начать");
      await check("home");
      await click("Начать");
      await click("Послушать I am a student.");
      await see("Озвучка недоступна. Можно прочитать фразу и идти дальше.");
      await page.locator("summary").click();
      await check("intro");
      await click("К заданиям");
      if (assisted) {
        await click("is");
        await check("feedback");
        await click("Ещё один пример");
        await page.reload();
        await see("I ___ at home.");
        await click("are");
        await page.reload();
        await see("Твой ответ — are");
      } else await click("am");
      await click("Дальше");
      if (assisted) await click("Подсказка");
      await click("a");
      await click("Дальше");
      await page.reload();
      await see("Мы студенты");
      if (width === 1366) {
        async function key(k, label) {
          await page.keyboard.press(k);
          const active = await page.evaluate(
            () =>
              document.activeElement.getAttribute("aria-label") ||
              document.activeElement.innerText,
          );
          assert.equal(active, label);
        }
        await key("Tab", "Добавить students");
        await key("Enter", "Добавить We");
        await key("Shift+Tab", "Убрать students");
        await key("Space", "Добавить students");
        await key("Tab", "Добавить We");
        await key("Enter", "Добавить are");
        await key("Space", "Добавить students");
        await key("Enter", "Проверить");
        await check("words");
        await page.keyboard.press("Enter");
        await see("Верно!");
      } else {
        for (const w of [
          "Добавить students",
          "Убрать students",
          "Добавить We",
          "Добавить are",
          "Добавить students",
        ])
          await click(w);
        await check("words");
        await click("Проверить");
      }
      await click("Дальше");
      await see("Половина восьмого");
      await page.locator("summary").click();
      await check("clock-intro");
      await click("К заданию");
      await check("clock");
      await click("Послушать It’s half past seven.");
      await click("7:30");
      await click("Послушать seven thirty");
      await click("Дальше");
      await click(assisted ? "Не знаю" : "at");
      await click("Дальше");
      await page.locator("input").fill("  IS ");
      await click("Проверить");
      await click("К итогам");
      for (let i = 0; i < 2; i++) {
        await see("За активность · 6 из 6 баллов");
        await see("Самостоятельно · " + (assisted ? 3 : 6));
        await see("Что повторить · " + (assisted ? 2 : 0));
        await check(assisted ? "review" : "success");
        if (!i) await page.reload();
      }
      if (assisted) {
        await click("Повторить ошибки");
        await see("I ___ at home.");
        await check("retry");
        await recoverHistory(page);
        await click("Дальше");
        await see("We meet ___ nine.");
        await click("at");
        await click("К итогам");
        await see("Завершено заданий · 2 из 2");
        await page.locator("summary").first().click();
        await check("history");
      }
      assert.equal(await page.getByText("Повторить ошибки").count(), 0);
      await click("Пройти урок ещё раз");
      await click("К заданиям");
      for (let i = 0; i < 6; i++) {
        if (i === 3) await click("К заданию");
        await click("Не знаю");
        await click(i === 5 ? "К итогам" : "Дальше");
      }
      await page.reload();
      await see("За активность · 6 из 6 баллов");
      await see("Что повторить · 6");
      const state = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("kamchatka.lesson1.v2")),
      );
      assert.equal(state.original.be.value, assisted ? "is" : "am");
      assert.deepEqual(state.earned, [assisted ? "retry" : "solo"]);
      await click("Вернуться на главную");
      await see("Мои значки · 2");
      await see("К повторению · 6");
      if (assisted) await check("completed");
      await see("Завершено уроков · 1");
      await page.getByRole("link", { name: "Повторение", exact: true }).click();
      await see("Тем для повторения · 6");
      if (assisted) await check("mistakes");
      await page.goBack();
      await see("To Be. Как сказать, где я, и задать вопрос");
      await page.getByRole("link", { name: "Курс", exact: true }).click();
      await page.locator(".modules a").first().click();
      await see("Урок пройден!");
      if (!assisted) {
        for (const patch of [
          { awardLog: ["v1:retry:review"] },
          { awardLog: [...state.awardLog, "v1:retry:review"] },
          { priorAwards: ["retry"] },
          { earned: [] },
          { original: { ...state.original, be: null } },
        ]) {
          await page.evaluate(
            (data) =>
              localStorage.setItem(
                "kamchatka.lesson1.v2",
                JSON.stringify(data),
              ),
            { ...state, ...patch },
          );
          for (let i = 0; i < 2; i++) {
            await page.reload();
            await page.getByText(/Значок «Всё сама»/).waitFor();
            assert.equal(
              await page.getByText(/Работа над ошибками/).count(),
              0,
            );
          }
        }
        await click("Пройти урок ещё раз");
        await page.reload();
        await see("Как представиться");
        assert.deepEqual(
          await page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("kamchatka.lesson1.v2")).earned,
          ),
          ["solo"],
        );
      }
      assert.deepEqual(errors, []);
      console.log(width, assisted ? "с помощью" : "самостоятельно", "OK");
      await context.close();
    }
  const audio = await browser.newPage();
  await audio.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: "ru-RU" }, { lang: "en-GB" }],
        cancel() {},
        speak(u) {
          window.spoken = [u.text, u.voice.lang, u.lang];
        },
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });
  await audio.goto(process.env.URL || "http://localhost:5173");
  await audio.getByText("Начать", { exact: true }).click();
  await audio.getByRole("button", { name: /Послушать/ }).click();
  assert.deepEqual(await audio.evaluate(() => window.spoken), [
    "I am a student.",
    "en-GB",
    "en-GB",
  ]);
  console.log("English voice mock OK");
} finally {
  await browser.close();
}
