import assert from "node:assert/strict";
import { week } from "../src/week.ts";
export async function weekRevision(browser, url, webkit) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
  page.setDefaultTimeout(5000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const input = page.locator("input");
  const submit = async (value) => {
    await input.fill(value);
    assert.equal(await input.inputValue(), value);
    await input.press("Enter");
    await page.locator(".feedback").waitFor();
  };
  async function start(l, index) {
    await page.goto(url);
    await page.evaluate(
      ([key, p]) => localStorage.setItem(key, JSON.stringify(p)),
      [
        l.storage,
        {
          version: 2,
          page: "practice",
          index,
          revision: 100,
          answers: Object.fromEntries(
            l.steps
              .slice(0, index)
              .map((s) => [s.id, { value: s.main.answer, help: false }]),
          ),
        },
      ],
    );
    await page.goto(url + "/lesson/" + l.id);
    await see(l.steps[index].main.prompt);
  }
  const [self, room, friend, , day] = week;
  await start(friend, 3);
  const translation = page.getByText("Сверить перевод", { exact: true });
  assert.equal(await translation.count(), 0);
  await submit("Sometimes");
  await see("Верно!");
  await page.locator(".feedback:focus").waitFor();
  if (!webkit) {
    await page.keyboard.press("Tab");
    assert.ok(
      await translation.evaluate(
        (e) =>
          e === document.activeElement &&
          e.getBoundingClientRect().top >= 0 &&
          e.getBoundingClientRect().bottom <= innerHeight,
      ),
    );
    await page.keyboard.press("Enter");
  } else await translation.click();
  assert.ok(
    (await page.locator(".feedback").innerText()).includes(
      friend.steps[3].main.reading.meaning,
    ),
  );
  await start(self, 8);
  await submit("It’s now half past nine.");
  await see("Верно!");
  await click("Дальше");
  await submit("at");
  await click("К итогам");
  await see("Самостоятельно · 10");
  await page.reload();
  await see("Что повторить · 0");
  assert.deepEqual(
    await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).earned,
      self.storage,
    ),
    ["solo"],
  );
  for (const [l, index, wrong, good] of [
    [self, 8, "It's now half past ten", "It is now half past five"],
    [room, 9, "by", "by"],
    [day, 3, "07:45", "07:45"],
    [day, 6, "45", "45"],
  ]) {
    await start(l, index);
    const s = l.steps[index];
    async function hint(t, value) {
      const expected = t.hint ?? s.hint;
      await click("Подсказка");
      await see(expected);
      await submit(value);
      await page.getByText("Подробнее", { exact: true }).click();
      assert.ok(
        (await page.locator(".feedback details").last().innerText()).includes(
          expected,
        ),
      );
    }
    await hint(s.main, wrong);
    await click("Ещё один пример");
    await hint(s.extra, good);
    await see("Верно!");
    for (const next of l.steps.slice(index + 1)) {
      await click("Дальше");
      await submit(next.main.answer);
      await see("Верно!");
    }
    await click("К итогам");
    await see("Что повторить · 1");
    await click("Повторить ошибки");
    if (l === room) {
      await submit("on");
      await click("К итогам");
      await see("Что повторить · 1");
      await page.reload();
      await click("Повторить ошибки");
    }
    await hint(s.extra, good);
    await see("Верно!");
    await click("К итогам");
    await see("Повторение завершено!");
    await page.reload();
    await see("Что повторить · 0");
    await see("За активность · 10 из 10 баллов");
    assert.equal(
      await page.evaluate(
        ([k, id]) => JSON.parse(localStorage.getItem(k)).original[id].value,
        [l.storage, s.id],
      ),
      wrong,
    );
  }
  await page.close();
  console.log("DEV-04-R1: translation, solo, gate, day hints and retries OK");
}
