import { chromium, webkit } from "playwright";
import { randomBytes, createHash } from "node:crypto";
import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { readFile } from "node:fs/promises";
const live = process.env.TEST_NEW_DB === "1";
const host = live ? "http://127.0.0.1:4310" : "http://127.0.0.1:4307";
const code = randomBytes(12).toString("hex");
const records = Object.fromEntries(
  lessons
    .slice(0, 6)
    .map((l) => [
      l.storage,
      JSON.stringify({
        version: 2,
        page: "finish",
        revision: 17,
        answers: Object.fromEntries(
          l.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
        ),
      }),
    ]),
);
for (const note of new Set(lessons.slice(0, 7).map((l) => l.note)))
  records["kamchatka.diary.v1.copied." + note] = "true";
records["drill.room.0"] = JSON.stringify(["My draft", "draft"]);
const link = "kamchatka.cloud.v1";
const web = await webkit.launch(),
  chrome = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const a = await web.newPage({ viewport: { width: 320, height: 568 } }),
    b = await chrome.newPage();
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  const done = (p) =>
    p
      .locator("footer")
      .getByText("Синхронизировано", { exact: true })
      .waitFor();
  const check = async (p) => {
    await p.goto(host + "/progress");
    await p.locator(".stats strong").first().waitFor();
    assert.deepEqual(
      (await p.locator(".stats strong").allTextContents()).slice(0, 3),
      ["6", "66", "0"],
    );
  };
  await a.goto(host + "/settings");
  await a.evaluate((x) => Object.assign(localStorage, x), {
    ...records,
    [link]: JSON.stringify({ code, base: {} }),
  });
  await a.reload();
  const download = a.waitForEvent("download");
  await click(a, "Скачать копию");
  const buffer = await readFile(await (await download).path());
  assert(!buffer.includes(code));
  await a.getByText(/Баллы — 66 · Переписано — 5/).waitFor();
  assert(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await b.goto(host + "/settings");
  const upload = (buf) =>
    b
      .locator("input[type=file]")
      .setInputFiles({
        name: "copy.json",
        mimeType: "application/json",
        buffer: buf,
      });
  const damaged = JSON.parse(buffer);
  delete damaged.data["lesson-02"];
  await upload(Buffer.from(JSON.stringify(damaged)));
  await b.getByText(/Файл пуст/).waitFor();
  assert.equal(
    await b.evaluate((k) => localStorage.getItem(k), lessons[0].storage),
    null,
  );
  await upload(buffer);
  await click(b, "Загрузить на устройство");
  await check(b);
  assert(
    await b.evaluate(
      (x) => Object.entries(x).every(([k, v]) => localStorage.getItem(k) === v),
      records,
    ),
  );
  console.log(
    "WebKit 320 to Chromium file transfer, checksum, 66 points and five notes OK",
  );
  if (live) {
    console.log(
      "Temporary test row",
      createHash("sha256").update(code).digest("hex"),
    );
    await click(a, "Перенести с этого устройства");
    await done(a);
    const request = (action, data, tag) =>
      fetch(host + "/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Course-Key": code },
        body: JSON.stringify({ action, data, tag }),
      });
    const { data, tag } = await (await request("read")).json();
    assert.deepEqual(data, JSON.parse(buffer).data);
    assert.equal((await request("migrate", {})).status, 409);
    assert.equal(
      (await request("write", { ...data, "star.past": "true" }, tag)).status,
      200,
    );
    assert.equal((await request("write", {}, tag)).status, 409);
    const d = await chrome.newPage();
    await d.goto(host + "/settings");
    await d.getByPlaceholder("Вставь личный код").fill(code);
    await click(d, "Подключить");
    await done(d);
    await check(d);
    await check(a);
    console.log(
      "Real migration, stale tag, duplicate insert and second device OK",
    );
  }
} finally {
  await web.close();
  await chrome.close();
}
