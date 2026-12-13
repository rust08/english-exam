import assert from "node:assert/strict";
import { exam } from "../src/release.ts";
import { snapshot } from "./snapshot.mjs";

export async function examDraft(browser, url, webkit) {
  const path = url + "/lesson/lesson-17",
    k = exam.storage,
    key = k + ".draft";
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 568 },
  });
  ctx.setDefaultTimeout(5000);
  let p;
  const input = () => p.getByRole("textbox", { name: "Ответ" });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const read = (storage) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), storage);
  async function reopen() {
    await p?.close();
    p = await ctx.newPage();
    await p.goto(path);
  }
  async function third() {
    await click("К заданиям");
    await click("Вопрос 3, без ответа");
    await see("Вопрос 3 из 15");
  }
  await reopen();
  await third();
  assert.equal(await p.getByText("Сохранено", { exact: true }).count(), 0);
  const count = await p.evaluate(() => localStorage.length);
  await input().pressSequentially("did");
  await see("Сохранено");
  assert.equal(await p.evaluate(() => localStorage.length), count + 1);
  await reopen();
  assert.equal(await input().inputValue(), "did");
  await input().press("Enter");
  await see("Вопрос 4 из 15");
  await click("Назад");
  await input().fill("do");
  await click("Сдать тест");
  await click("Вернуться к вопросам");
  await reopen();
  assert.equal(await input().inputValue(), "do");
  await p.goto(url + "/notes/to-be");
  await p.locator("h1").waitFor();
  await p.goBack();
  assert.equal(await input().inputValue(), "do");
  await input().fill("");
  await reopen();
  assert.equal(await input().inputValue(), "");
  await see("Без ответа · 15");
  assert.ok(await p.getByText("Сдать тест").isDisabled());
  const peer = await ctx.newPage();
  await peer.goto(path);
  await peer.locator("input").waitFor();
  await input().fill("do");
  await peer.waitForFunction(
    () => document.querySelector("input")?.value === "do",
  );
  await click("Сдать тест");
  await peer.locator("input").fill("");
  await see("Без ответа · 15");
  assert.ok(await p.getByText("Сдать тест", { exact: true }).isDisabled());
  assert.equal(await p.getByText("Подтвердить сдачу").count(), 0);
  await input().fill("do");
  await peer.waitForFunction(
    () => document.querySelector("input")?.value === "do",
  );
  await click("Сдать тест");
  await peer.locator("input").fill("does");
  await p.waitForFunction(
    () => document.querySelector("input")?.value === "does",
  );
  await see("Сдать тест");
  assert.equal(await p.getByText("Подтвердить сдачу").count(), 0);
  assert.deepEqual((await read(k)).answers, {});
  await peer.addInitScript(() =>
    window.addEventListener(
      "storage",
      (e) => e.stopImmediatePropagation(),
      true,
    ),
  );
  await peer.reload();
  assert.equal(await peer.locator("input").inputValue(), "does");
  await input().fill("do");
  assert.equal((await read(key)).value, "do");
  assert.equal(await peer.locator("input").inputValue(), "does");
  await peer.locator("input").fill("late");
  assert.equal((await read(key)).value, "do");
  await p.reload();
  assert.equal(await input().inputValue(), "do");
  assert.deepEqual((await read(k)).answers, {});
  assert.equal(
    await p
      .locator('.feedback, .card details, .card button:has-text("Подсказка")')
      .count(),
    0,
  );
  assert.ok(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll("button")].every(
          (b) =>
            (b.offsetHeight >= 44 && b.getAttribute("aria-label")) ||
            (b.offsetHeight >= 44 && b.textContent.trim()),
        ),
    ),
  );
  if (!webkit) {
    await snapshot(p, "screens/r2/saved-320.png");
    await p.setViewportSize({ width: 1366, height: 768 });
    await snapshot(p, "screens/r2/saved-1366.png");
    await input().focus();
    await p.keyboard.press("Tab");
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent.trim()),
      "Назад",
    );
  }
  await click("Сдать тест");
  await click("Подтвердить сдачу");
  await see("Тест сдан");
  await peer.locator("input").fill("too late");
  assert.equal((await read(k)).answers["final-where"].value, "do");
  await click("Пройти урок ещё раз");
  await third();
  assert.equal(await input().inputValue(), "");
  await input().fill("new");
  await peer.locator("input").fill("old");
  await peer.getByText("Дальше", { exact: true }).click();
  await reopen();
  assert.equal(await input().inputValue(), "new");
  assert.equal((await read(k)).original["final-where"].value, "do");
  await ctx.close();

  for (const denied of [false, true]) {
    p = await browser.newPage({ viewport: { width: 320, height: 568 } });
    p.setDefaultTimeout(5000);
    await p.addInitScript(
      ({ denied, key }) => {
        if (denied)
          Object.defineProperty(window, "localStorage", {
            get() {
              throw new DOMException("disabled", "SecurityError");
            },
          });
        else {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) {
            if (this === localStorage && k === key)
              throw new DOMException("full", "QuotaExceededError");
            return set.call(this, k, v);
          };
        }
      },
      { denied, key },
    );
    await p.goto(path);
    await third();
    await input().fill("do");
    await p
      .getByRole("status")
      .filter({ hasText: "Не удалось сохранить" })
      .waitFor();
    assert.equal(await p.getByText("Сохранено", { exact: true }).count(), 0);
    if (!webkit && !denied) await snapshot(p, "screens/r2/failed-320.png");
    await click("Дальше");
    await click("Назад");
    assert.equal(await input().inputValue(), "do");
    await click("Сдать тест");
    await click("Подтвердить сдачу");
    await see("Самостоятельно · 1");
    await p.close();
  }
  console.log(
    "UX01 close, edit, clear, sync, stale, retake, storage failures OK",
  );
}
