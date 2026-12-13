// Run after build with the preview server used by npm run e2e.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { lessons } from "../src/catalog.ts";
import { snapshot } from "./snapshot.mjs";
const url = process.env.URL || "http://127.0.0.1:4202";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROMIUM } : {},
  );
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(6000);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
    const shot = async (name) => {
      if (engine === chromium) await snapshot(p, "screens/r2/" + name + ".png");
    };
    await p.goto(url);
    for (const id of [
      "uni-name",
      "test1-lesson",
      "test3-simon",
      "test3-letter",
      "test5-answer",
      "final-museum",
    ]) {
      const l = lessons.find((l) => l.steps.some((s) => s.id === id));
      const index = l.steps.findIndex((s) => s.id === id),
        s = l.steps[index];
      async function start(review) {
        const answers = Object.fromEntries(
          l.steps
            .slice(0, review ? l.steps.length : index)
            .map((t) => [
              t.id,
              { value: t.id === id ? "" : t.main.answer, help: false },
            ]),
        );
        const data = {
          version: 2,
          revision: review ? 50 : 20,
          page: "practice",
          ...(review
            ? {
                original: answers,
                answers: {},
                index: 0,
                queue: [id],
                review: true,
              }
            : { answers, index }),
        };
        await p.evaluate(
          ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
          [l.storage, data],
        );
        await p.goto(url + "/lesson/" + l.id);
      }
      async function check(t, mode) {
        await see(t.prompt);
        await click("Подсказка");
        const hint = t.hint ?? s.hint;
        await see(hint);
        if (id === "uni-name" && mode === "extra") await shot("lab");
        if (id === "test1-lesson" && mode === "main") await shot("article");
        await click("Не знаю");
        await p.locator(".feedback").waitFor();
        assert.ok(
          (await p.locator(".feedback").innerText()).includes(t.why),
          id + mode,
        );
        await p.getByText("Подробнее", { exact: true }).click();
        assert.ok(
          (await p.locator(".feedback details").last().innerText()).includes(
            hint,
          ),
        );
        if (id === "test3-letter" && mode === "main") await shot("letter");
        if (id === "final-museum" && mode === "review") await shot("museum");
      }
      if (!l.exam) {
        await start(false);
        await check(s.main, "main");
        await click("Ещё один пример");
        await check(s.extra, "extra");
      }
      await start(true);
      await check(s.extra, "review");
      console.log(engine.name(), id, "OK");
    }
  } finally {
    await browser.close();
  }
}
