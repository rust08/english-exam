import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const host = "http://127.0.0.1:4307";
const c = await chromium.launch({ executablePath: process.env.CHROMIUM }),
  w = await webkit.launch();
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const done = (p) =>
  p.locator("footer").getByText("Синхронизировано", { exact: true }).waitFor();
const read = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("tickets.v1")));
const input = (p) => p.getByLabel("Перевод", { exact: true });
async function refresh(p) {
  await p.reload();
  await done(p);
}
try {
  const a = await c.newPage(),
    b = await w.newPage();
  await a.goto(host + "/tickets");
  await click(a, "Билет");
  await input(a).fill("draft");
  await a.goto(host + "/settings");
  await click(a, "Создать код");
  await done(a);
  const code = await a.getByLabel("Личный код").inputValue();
  async function connect(p) {
    await p.goto(host + "/settings");
    await p.getByPlaceholder("Вставь личный код").fill(code);
    await click(p, "Подключить");
    await done(p);
  }
  await connect(b);
  await b.goto(host + "/tickets");
  assert.equal(await input(b).inputValue(), "draft");
  await done(b);
  await b.context().setOffline(true);
  await input(b).fill("");
  await click(b, "Синхронизировать сейчас");
  await b
    .locator("footer")
    .getByText(/Нет связи/)
    .waitFor();
  await b.context().setOffline(false);
  await done(b);
  await refresh(a);
  assert.equal((await read(a)).current.answers["winter-01"], "");
  await a.goto(host + "/tickets");
  await done(a);
  await b.context().setOffline(true);
  await input(b).fill("another");
  await input(a).fill("It's winter.");
  await click(a, "Синхронизировать сейчас");
  await done(a);
  await b.context().setOffline(false);
  await b
    .locator("footer")
    .getByText(/Выбери попытку/)
    .waitFor();
  await b.goto(host + "/settings");
  await b.getByRole("button", { name: /В облаке ·/ }).click();
  await done(b);
  assert.ok(
    await b.evaluate(
      () => !!localStorage.getItem("kamchatka.cloud.v1.backup.tickets.v1"),
    ),
  );
  await b.goto(host + "/tickets");
  await done(b);
  assert.equal(await input(b).inputValue(), "It's winter.");
  await click(b, "Сдать билет");
  await click(b, "Подтвердить сдачу");
  await click(b, "Синхронизировать сейчас");
  await done(b);
  await refresh(a);
  assert.ok((await read(a)).current.done);
  await click(a, "Новый билет");
  await input(a).fill("second");
  await click(a, "Сдать билет");
  await click(a, "Подтвердить сдачу");
  await click(a, "Синхронизировать сейчас");
  await done(a);
  await refresh(b);
  const record = await read(b);
  assert.equal(record.current.id, (await read(a)).current.id);
  assert.notEqual(record.first.id, record.current.id);
  if (process.env.OLD_DIST) {
    const old = await c.newPage();
    await old.route(host + "/**", (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path === "/api/sync") return r.continue();
      return r.fulfill({
        path: resolve(
          process.env.OLD_DIST,
          path.startsWith("/assets/") ? path.slice(1) : "index.html",
        ),
      });
    });
    await connect(old);
    assert.equal(await read(old), null);
    await old.evaluate(() =>
      localStorage.setItem("kamchatka.diary.v1.star.past", "true"),
    );
    await refresh(old);
    await refresh(b);
    assert.equal(
      await b.evaluate(() =>
        localStorage.getItem("kamchatka.diary.v1.star.past"),
      ),
      "true",
    );
    assert.deepEqual(await read(b), record);
    assert.deepEqual(
      await b.evaluate(() =>
        JSON.parse(
          JSON.parse(localStorage.getItem("kamchatka.cloud.v1")).base[
            "tickets.v1"
          ],
        ),
      ),
      record,
    );
  }
  console.log("Ticket transfer, offline, conflict, old client and history OK");
} finally {
  await c.close();
  await w.close();
}
