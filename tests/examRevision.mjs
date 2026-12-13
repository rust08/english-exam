import assert from "node:assert/strict";
import { exam } from "../src/release.ts";
export async function examRevision(browser, url) {
  const p = await browser.newPage({ viewport: { width: 390, height: 800 } });
  p.setDefaultTimeout(7000);
  const path = url + "/lesson/lesson-17",
    k = exam.storage;
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const input = p.locator("input");
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  async function submit(points) {
    await click("Сдать тест");
    await click("Подтвердить сдачу");
    await see("Тест сдан");
    await p.reload();
    await see("За активность · " + points + " из 15 баллов");
  }
  await p.goto(path);
  await click("К заданиям");
  assert.ok(await p.getByText("Сдать тест").isDisabled());
  await click("Пропустить");
  await click("Пропустить");
  await input.fill("do");
  await submit(1);
  await see("Самостоятельно · 1");
  await see("С помощью · 0");
  await see("Что повторить · 14");
  assert.ok(!(await read()).earned.includes("solo"));
  const first = (await read()).answers;
  await click("Пройти урок ещё раз");
  await click("К заданиям");
  await click("leave");
  await submit(2);
  await see("Самостоятельно · 0");
  await click("Пройти урок ещё раз");
  await click("К заданиям");
  for (const [i, s] of exam.steps.entries()) {
    await see(s.main.prompt);
    if (s.main.kind === "choice") await click(s.main.answer);
    else await input.fill(s.main.answer);
    if (i < 14) await click("Дальше");
  }
  await submit(15);
  const full = await read();
  assert.ok(full.earned.includes("solo"));
  await click("Пройти урок ещё раз");
  await click("К заданиям");
  await click("leaves");
  await submit(15);
  assert.deepEqual((await read()).original, first);
  for (const nested of [false, true]) {
    const copy = structuredClone(full);
    // Independent snapshots must not reuse a draft revision from the other repair.
    copy.revision = (await read()).revision + 1;
    if (nested) copy.answers["final-where"] = { value: [], help: false };
    else {
      delete copy.answers["final-where"];
      delete copy.original;
    }
    await p.evaluate(
      ([key, v]) => localStorage.setItem(key, JSON.stringify(v)),
      [k, copy],
    );
    for (let i = 0; i < 2; i++) {
      await p.reload();
      await see("Без ответа · 1");
      assert.equal(await input.inputValue(), "");
      assert.equal(await p.getByText("Итог по навыкам").count(), 0);
    }
    await input.fill("do");
    await click("Дальше");
    await see("Вопрос 4 из 15");
    await p.reload();
    await see("Без ответа · 0");
    await submit(15);
    const restored = await read();
    assert.deepEqual(restored.answers, full.answers);
    assert.ok(restored.earned.includes("solo"));
    if (nested) assert.deepEqual(restored.original, first);
  }
  await p.close();
  console.log("R01 1/2/15/15 and R02 missing/malformed OK");
}
