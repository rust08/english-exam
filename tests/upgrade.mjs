// Serve the published dist and candidate separately. Only the routing changes,
// not the URL in the address bar or the storage belonging to this profile.
import { chromium, webkit } from "playwright";
import { lessons } from "../src/catalog.ts";
import assert from "node:assert/strict";
const url = process.env.URL || "http://127.0.0.1:4202";
const old = process.env.OLD_URL || "http://127.0.0.1:4201";
const exam = lessons.at(-1);
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROMIUM } : {},
  );
  try {
    for (const score of [76, 161]) {
      const p = await browser.newPage();
      p.setDefaultTimeout(6000);
      const previous = () =>
        p.route("**/*", (r) =>
          r.continue({ url: r.request().url().replace(url, old) }),
        );
      const points = async () => {
        await p.goto(url + "/progress");
        await p.locator(".stats strong").first().waitFor();
        assert.equal(
          (await p.locator(".stats strong").allTextContents())[1],
          String(score),
        );
      };
      const snapshot = () =>
        p.evaluate(
          (key) =>
            Object.fromEntries(
              Object.entries(localStorage).filter(([k]) => k !== key),
            ),
          exam.storage + ".draft",
        );
      await previous();
      await p.goto(url);
      await p.evaluate(
        ({ lessons, score }) => {
          for (const [i, l] of lessons.entries()) {
            const done = score === 161 || i < 7;
            const answers = done
              ? Object.fromEntries(
                  l.steps.map((s, j) => [
                    i ? s.id : j,
                    { value: s.main.answer, help: false },
                  ]),
                )
              : {};
            const data = {
              version: i ? 2 : 1,
              revision: 17,
              index: done ? l.steps.length - 1 : 0,
              page: done ? "finish" : "intro",
              answers,
            };
            if (done && i > 0)
              Object.assign(data, {
                original: answers,
                earned: ["solo"],
                awardLog: ["v1:solo:independent"],
              });
            localStorage.setItem(l.legacy ?? l.storage, JSON.stringify(data));
          }
          for (const [name, value] of Object.entries({
            "star.past": "true",
            speed: "0.9",
            voice: "test",
            reduced: "true",
          }))
            localStorage.setItem("kamchatka.diary.v1." + name, value);
        },
        { lessons, score },
      );
      await points();
      const path = url + "/lesson/lesson-17";
      if (score === 76) {
        await p.goto(path);
        for (const name of ["К заданиям", "leaves", "Дальше", "Пропустить"])
          await p.getByRole("button", { name, exact: true }).click();
        await p.locator("input").fill("d");
        assert.equal(
          await p.evaluate(
            (key) => localStorage.getItem(key),
            exam.storage + ".draft",
          ),
          null,
        );
      }
      const before = await snapshot();
      const bundle = () => p.locator("script[src]").first().getAttribute("src");
      const v1 = await bundle();
      await p.unrouteAll();
      await p.reload();
      assert.notEqual(await bundle(), v1);
      if (score === 76) {
        assert.equal(await p.locator("input").inputValue(), "d");
        await p.getByText("Сохранено", { exact: true }).waitFor();
        await p.locator("input").fill("do");
      }
      await points();
      assert.deepEqual(await snapshot(), before);
      await previous();
      await points();
      assert.equal(await bundle(), v1);
      if (score === 76) {
        await p.goto(path);
        assert.equal(await p.locator("input").inputValue(), "do");
        await p.getByText("Без ответа · 13", { exact: true }).waitFor();
      }
      assert.deepEqual(await snapshot(), before);
      await p.close();
      console.log(engine.name(), score, "R1 -> R2 -> R1 OK");
    }
  } finally {
    await browser.close();
  }
}
