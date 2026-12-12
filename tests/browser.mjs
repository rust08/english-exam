import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("screens", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const width of [360, 1366])
    for (const assisted of [false, true]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 360 ? 800 : 768 },
        hasTouch: width === 360,
      });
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
          await page.screenshot({
            path: "screens/" + width + "-" + name + ".png",
            fullPage: true,
          });
      }
      async function click(name) {
        const b = page.getByRole("button", { name, exact: true });
        if (width === 360) await b.tap();
        else {
          await b.focus();
          await b.press("Enter");
        }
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
        await click("am");
      } else await click("am");
      await click("Дальше");
      if (assisted) await click("Подсказка");
      await click("a");
      await click("Дальше");
      await page.reload();
      await see("Мы студенты");
      await click("students");
      await click("students ×");
      for (const w of ["We", "are", "students", "Проверить", "Дальше"])
        await click(w);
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
        await see("6 из 6 очков");
        await see("Самостоятельно · " + (assisted ? 3 : 6));
        await see("Что повторить · " + (assisted ? 2 : 0));
        await check(assisted ? "review" : "success");
        if (!i) await page.reload();
      }
      await click("На главную");
      await click("Итоги");
      assert.deepEqual(errors, []);
      console.log(width, assisted ? "с помощью" : "самостоятельно", "OK");
      await page.close();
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
