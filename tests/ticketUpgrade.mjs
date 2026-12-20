import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { lessons } from "../src/catalog.ts";
const host = "http://127.0.0.1:4307";
if (!process.env.OLD_DIST) throw Error("Supply OLD_DIST for main");
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROMIUM } : {},
  );
  try {
    for (const n of [76, 161]) {
      const p = await browser.newPage();
      const old = () =>
        p.route(host + "/**", (r) => {
          const path = new URL(r.request().url()).pathname;
          return r.fulfill({
            path: resolve(
              process.env.OLD_DIST,
              path.startsWith("/assets/") ? path.slice(1) : "index.html",
            ),
          });
        });
      await old();
      await p.goto(host);
      await p.evaluate(
        (ls) => {
          for (const [i, l] of ls.entries()) {
            const answers = Object.fromEntries(
              l.steps.map((s, j) => [
                i ? s.id : j,
                { value: s.main.answer, help: false },
              ]),
            );
            localStorage.setItem(
              l.legacy ?? l.storage,
              JSON.stringify({
                version: i ? 2 : 1,
                page: "finish",
                revision: 17,
                answers,
                ...(i
                  ? {
                      original: answers,
                      earned: ["solo"],
                      awardLog: ["v1:solo:independent"],
                    }
                  : {}),
              }),
            );
          }
          localStorage.setItem("kamchatka.diary.v1.star.past", "true");
          localStorage.setItem("kamchatka.diary.v1.speed", "0.8");
        },
        lessons.slice(0, n === 76 ? 7 : 17),
      );
      const data = () =>
        p.evaluate(() =>
          Object.fromEntries(
            Object.entries(localStorage).filter(([k]) => k !== "tickets.v1"),
          ),
        );
      const initial = await data();
      async function points() {
        await p.goto(host + "/progress");
        await p.locator(".stats strong").first().waitFor();
        assert.equal(
          (await p.locator(".stats strong").allTextContents())[1],
          String(n),
        );
        assert.deepEqual(await data(), initial);
      }
      await points();
      await p.unrouteAll();
      await p.goto(host + "/tickets");
      await p.getByRole("button", { name: "Билет", exact: true }).click();
      await p.getByLabel("Перевод", { exact: true }).fill("still here");
      await points();
      await old();
      await points();
      await p.unrouteAll();
      await p.goto(host + "/tickets");
      assert.equal(
        await p.getByLabel("Перевод", { exact: true }).inputValue(),
        "still here",
      );
      console.log(engine.name(), n, "upgrade + rollback OK");
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
