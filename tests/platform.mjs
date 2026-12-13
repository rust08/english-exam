import { examDraft } from "./examDraft.mjs";
import { examRevision } from "./examRevision.mjs";
import { releaseTest } from "./release.mjs";
import { weekRevision } from "./weekRevision.mjs";
import { weekTest } from "./week.mjs";
import { revisionTest } from "./revision.mjs";
import { practiceTest } from "./practice.mjs";
import { snapshot } from "./snapshot.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const url = process.env.URL || "http://localhost:5173";
const useWebkit = process.env.ENGINE === "webkit";
const browser = useWebkit
  ? await webkit.launch()
  : await chromium.launch({ executablePath: process.env.CHROMIUM });
const routes = {
  "/": "today",
  "/course": "course",
  "/notes": "notes",
  "/notes/to-be": "to-be",
  "/review": "review",
  "/progress": "progress",
  "/settings": "settings",
  "/lesson/lesson-01": "lesson",
};
const pages = ["Сегодня", "Курс", "Конспекты", "Повторение", "Прогресс"];
const errors = [];
const btn = (page, name) => page.getByRole("button", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });
const seen = (page, text) =>
  page.getByText(text, { exact: true }).first().waitFor();
async function open(page, path) {
  await page.goto(url + path);
  await page.locator("h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function layout(page, name, width) {
  const dims = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    small: [...document.querySelectorAll("button,nav a")]
      .filter((el) => el.offsetHeight > 0 && el.offsetHeight < 44)
      .map((el) => el.innerText),
    overlap:
      document.querySelector("nav") &&
      getComputedStyle(document.querySelector("nav")).position === "fixed" &&
      document.querySelector("footer").getBoundingClientRect().bottom +
        scrollY >
        document.documentElement.scrollHeight -
          document.querySelector("nav").offsetHeight,
  }));
  assert.ok(
    dims.width <= dims.viewport && !dims.small.length && !dims.overlap,
    JSON.stringify({ name, width, dims }),
  );
  if (!useWebkit && [390, 1366].includes(width))
    await snapshot(page, "screens/platform/" + width + "-" + name + ".png");
}
try {
  await examRevision(browser, url);
  await examDraft(browser, url, useWebkit);
  await releaseTest(browser, url, useWebkit);
  await weekRevision(browser, url, useWebkit);
  await weekTest(browser, url, useWebkit);
  await practiceTest(browser, url, useWebkit);
  await revisionTest(browser, url, useWebkit);
  await practiceTest(browser, url, useWebkit, true);
  await mkdir("screens/platform", { recursive: true });
  for (const width of [320, 360, 390, 430, 768, 1366, 1920]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 768 ? 844 : 900 },
      hasTouch: width < 768,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(5000);
    for (const [path, name] of Object.entries(routes)) {
      await open(page, path);
      await layout(page, name, width);
      if (path === "/") {
        await btn(page, "Начать").waitFor();
        assert.equal(await page.locator("nav a").count(), 5);
        for (const label of pages) await link(page, label).waitFor();
      }
      if (path === "/notes/to-be") {
        await btn(page, "Для переписывания").click();
        await btn(page, "Обычный режим").waitFor();
        await layout(page, "copy", width);
        await page.reload();
        await btn(page, "Печать").waitFor();
      }
    }
    await open(page, "/");
    await btn(page, "Продолжить").waitFor();
    await link(page, "Курс").click();
    await seen(page, "Карта курса");
    await link(page, "Конспекты").click();
    await page.waitForURL("**/notes");
    await page.goBack();
    await seen(page, "Карта курса");
    await page.goForward();
    await page.waitForURL("**/notes");
    await page.close();
    console.log("Routes, history, sizes", width, "OK");
  }
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const speech = new EventTarget();
    speech.cancel = () => {};
    speech.getVoices = () => [];
    speech.speak = (u) => {
      window.sample = [u.voice.name, u.rate];
    };
    Object.defineProperty(window, "speechSynthesis", { value: speech });
    window.SpeechSynthesisUtterance = class {};
    window.print = () => {
      window.printed = true;
    };
  });
  await open(page, "/settings");
  await page.getByText(/Английский голос пока/).waitFor();
  async function voices() {
    await page.evaluate(() => {
      window.speechSynthesis.getVoices = () =>
        ["Lily", "James"].map((name) => ({ name, lang: "en-GB" }));
      window.speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
  }
  await voices();
  await page.locator("select").selectOption("James");
  await page.locator("[type=range]").press("ArrowRight");
  await page.locator("[type=checkbox]").check();
  await btn(page, "Послушать I am a student.").click();
  assert.deepEqual(await page.evaluate(() => window.sample), ["James", 0.84]);
  await page.reload();
  await page.locator("h1").waitFor();
  await voices();
  assert.equal(await page.locator("select").inputValue(), "James");
  assert.ok(await page.locator("[type=checkbox]").isChecked());
  await open(page, "/");
  await link(page, "Курс").click();
  await link(page, "Конспекты").click();
  await page.locator('.paper.task[href="/notes/to-be"]').click();
  await btn(page, "Печать").waitFor();
  await page.reload();
  await link(page, "Все конспекты").click();
  await page.waitForURL("**/notes");
  await page.goBack();
  await seen(page, "Карта курса");
  await page.goForward();
  await page.waitForURL("**/notes");
  await page.goForward();
  await btn(page, "Печать").waitFor();
  await link(page, "Курс").click();
  await page.locator(".modules a").first().click();
  await voices();
  await btn(page, "Послушать I am a student.").click();
  assert.deepEqual(await page.evaluate(() => window.sample), ["James", 0.84]);
  await btn(page, "К заданиям").click();
  await btn(page, "is").click();
  await btn(page, "Дальше").click();
  await seen(page, "She is ___ student.");
  await link(page, "Открыть конспект").click();
  await btn(page, "В закладки").click();
  await btn(page, "Я переписала конспект").click();
  await btn(page, "Печать").click();
  assert.ok(await page.evaluate(() => window.printed));
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.locator("nav").isVisible(), false);
  assert.equal(await page.locator("table").isVisible(), true);
  assert.equal(await btn(page, "Печать").isVisible(), false);
  if (!useWebkit)
    await page.pdf({ path: "/tmp/lesson-note.pdf", format: "A4" });
  await page.emulateMedia({ media: "screen" });
  await page.reload();
  await btn(page, "В закладках").waitFor();
  await btn(page, "Переписано · убрать отметку").click();
  await link(page, "Вернуться к уроку").click();
  await seen(page, "She is ___ student.");
  await page.goBack();
  await seen(page, "Карта курса");
  await page.goForward();
  await seen(page, "She is ___ student.");
  await link(page, "Сегодня").click();
  await link(page, "Прогресс").click();
  await seen(page, "Любознательность");
  await seen(page, "Мои значки · 1");
  await link(page, "Повторение").click();
  await seen(page, "Тем для повторения · 1");
  await btn(page, "Продолжить урок").click();
  await seen(page, "She is ___ student.");
  await btn(page, "a").click();
  await btn(page, "Дальше").click();
  await btn(page, "Добавить We").click();
  await link(page, "Открыть конспект").click();
  await link(page, "Вернуться к уроку").click();
  await btn(page, "Убрать We").waitFor();
  for (const name of [
    "Добавить are",
    "Добавить students",
    "Проверить",
    "Дальше",
    "К заданию",
    "7:30",
    "Дальше",
    "at",
    "Дальше",
  ])
    await btn(page, name).click();
  await page.locator("input").fill("is");
  await link(page, "Открыть конспект").click();
  await link(page, "Вернуться к уроку").waitFor();
  await page.goBack();
  await page.locator("input").waitFor();
  assert.equal(await page.locator("input").inputValue(), "is");
  await btn(page, "Проверить").click();
  await btn(page, "К итогам").click();
  await btn(page, "Вернуться на главную").click();
  await seen(page, "Мои значки · 2");
  await link(page, "Повторение").click();
  await seen(page, "Тем для повторения · 1");
  await btn(page, "Повторить ошибки").click();
  await seen(page, "I ___ at home.");
  await btn(page, "am").click();
  await btn(page, "К итогам").click();
  await btn(page, "Вернуться на главную").click();
  await link(page, "Повторение").click();
  await seen(page, "Тем для повторения · 0");
  await link(page, "Курс").click();
  await seen(page, "Завершено · 6 из 6 шагов");
  await seen(page, "Последнее повторение · 1 из 1");
  if (!useWebkit)
    await snapshot(page, "screens/platform/course-after-review.png");
  await link(page, "Прогресс").click();
  await page.reload();
  await seen(page, "Мои значки · 3");
  await page.locator("summary").first().click();
  assert.deepEqual(
    await page.locator("section.paper").first().locator("dd").allTextContents(),
    ["1", "1", "0", "6", "5", "1"],
  );
  assert.deepEqual(await page.locator(".stats strong").allTextContents(), [
    "1",
    "6",
    "0",
  ]);
  const key = "kamchatka.lesson1.v2";
  const saved = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  assert.deepEqual(saved.earned, ["retry"]);
  for (const patch of [
    { priorAwards: ["solo"] },
    { awardLog: ["v1:solo:independent"] },
    { awardLog: [...saved.awardLog, "v1:solo:independent"] },
    { earned: ["solo"] },
    { answers: null },
    { answers: { be: { value: [], help: false } } },
    { original: { ...saved.original, be: null } },
  ]) {
    await page.evaluate(
      ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
      { key, data: { ...saved, ...patch } },
    );
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await seen(page, patch.original ? "Мои значки · 2" : "Мои значки · 3");
      if (patch.original)
        assert.deepEqual(
          await page.locator(".stats strong").allTextContents(),
          ["0", "0", "0"],
        );
      assert.equal(
        await page.locator(".won").filter({ hasText: "Всё сама" }).count(),
        0,
      );
      await page
        .locator(".won")
        .filter({ hasText: "Работа над ошибками" })
        .waitFor();
    }
  }
  await link(page, "Повторение").click();
  await btn(page, "Пройти урок ещё раз").click();
  await seen(page, "Как представиться");
  await btn(page, "К заданиям").click();
  await btn(page, "Не знаю").click();
  await btn(page, "Дальше").waitFor();
  await open(page, "/progress");
  await page
    .locator(".won")
    .filter({ hasText: "Работа над ошибками" })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Voice settings, notes, print, achievements and continuation OK");
} finally {
  await browser.close();
}
