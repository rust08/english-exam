import assert from "node:assert/strict";
const url = process.env.URL || "http://localhost:5173";
const key = "kamchatka.lesson1.v2";
export async function regressions(browser) {
  const context = await browser.newContext();
  context.setDefaultTimeout(4000);
  const a = await context.newPage(),
    b = await context.newPage();
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  const click = (p, name) => button(p, name).click();
  const read = (p) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  await a.goto(url);
  await click(a, "Начать");
  await click(a, "К заданиям");
  await button(a, "am").waitFor();
  // Hold back events in the second tab to force a stale write.
  await b.addInitScript(() =>
    window.addEventListener("storage", (e) => e.stopImmediatePropagation()),
  );
  await b.goto(url + "/lesson/lesson-01");
  await button(b, "is").waitFor();
  await click(a, "am");
  await click(a, "Дальше");
  await click(a, "a");
  await button(a, "Дальше").waitFor();
  await click(b, "is");
  await button(b, "Дальше").waitFor();
  const state = await read(b);
  assert.equal(state.answers.be.value, "am");
  assert.equal(state.answers.article.value, "a");
  await click(b, "Дальше");
  await a.getByText("Мы студенты").waitFor();
  console.log("Stale write and storage event OK");
  await context.close();
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(url);
  await page.evaluate(() =>
    localStorage.setItem(
      "kamchatka.lesson1.v1",
      JSON.stringify({
        page: "practice",
        index: 1,
        answers: { 1: { value: "a", help: false } },
      }),
    ),
  );
  await page.goto(url + "/lesson/lesson-01");
  await click(page, "am");
  await button(page, "Дальше").waitFor();
  assert.equal((await read(page)).answers.article.value, "a");
  await page.evaluate((k) => localStorage.setItem(k, "{"), key);
  await page.goto(url);
  await button(page, "Начать").waitFor();
  console.log("Sparse v1 and broken JSON OK");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => [{ lang: "ru-RU" }], cancel() {} },
    });
  });
  await page.reload();
  await page.getByText(/Не удалось сохранить/).waitFor();
  await click(page, "Начать");
  await click(page, "Послушать I am a student.");
  await page.getByText(/Озвучка недоступна/).waitFor();
  await click(page, "К заданиям");
  await click(page, "am");
  await button(page, "Дальше").waitFor();
  console.log("Blocked storage and non-English voices OK");
  await page.close();
}
export async function allAssisted(browser) {
  for (const hints of [false, true]) {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto(url);
    await click("Начать");
    await click("К заданиям");
    for (let i = 0; i < 6; i++) {
      if (i === 3) await click("К заданию");
      if (hints) await click("Подсказка");
      if (i === 2) {
        for (const w of hints
          ? ["We", "are", "students"]
          : ["students", "We", "are"])
          await click("Добавить " + w);
        await click("Проверить");
      } else if (i === 5) {
        await page.locator("input").fill(hints ? "is" : "am");
        await click("Проверить");
      } else
        await click(
          (hints
            ? ["am", "a", null, "7:30", "at"]
            : ["are", "an", null, "8:30", "on"])[i],
        );
      await click(i === 5 ? "К итогам" : "Дальше");
    }
    await page.getByText("Самостоятельно · 0").waitFor();
    await page.getByText("С помощью · 6").waitFor();
    await page.getByText("Что повторить · " + (hints ? 0 : 6)).waitFor();
    console.log(hints ? "All hints OK" : "All wrong OK");
    await page.close();
  }
}

export async function recoverHistory(page) {
  const read = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const before = await read();
  assert.equal(
    Object.keys(before.original).filter((id) => !id.endsWith("-extra")).length,
    6,
  );
  const other = await page.context().newPage();
  other.setDefaultTimeout(4000);
  // Leave this tab on the old revision until it tries to answer.
  await other.addInitScript(() =>
    window.addEventListener("storage", (e) => e.stopImmediatePropagation()),
  );
  await other.goto(url + "/lesson/lesson-01");
  await other.getByText("I ___ at home.").waitFor();
  await page.evaluate((k) => {
    const state = JSON.parse(localStorage.getItem(k));
    state.answers = null;
    localStorage.setItem(k, JSON.stringify(state));
  }, key);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await page.getByText("Значок «Первый урок»").waitFor();
    await page.getByText("За активность · 6 из 6 баллов").waitFor();
    await page.getByText("Завершено заданий · 6 из 6").waitFor();
  }
  await page.getByRole("button", { name: "Повторить ошибки" }).click();
  await page.getByText("I ___ at home.").waitFor();
  const resumed = await read();
  assert.equal(resumed.revision, before.revision + 1);
  assert.deepEqual(resumed.original, before.original);
  await other.getByRole("button", { name: "are", exact: true }).click();
  // An ordinary action in the recovered tab must still work.
  await page.getByRole("button", { name: "am", exact: true }).click();
  await page.getByText("Верно!", { exact: true }).waitFor();
  await other.reload();
  await other.getByText("Верно!", { exact: true }).waitFor();
  const saved = await read();
  assert.equal(saved.revision, before.revision + 2);
  assert.deepEqual(saved.original, before.original);
  assert.equal(saved.answers.be.value, "am");
  await other.close();
  console.log("R12: recovery, reload, stale tab and continued practice OK");
}
