import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
  const host = "http://127.0.0.1:4307";
  let writes = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/sync") && r.postDataJSON().action === "write")
      writes++;
  });
  const done = () =>
    page
      .locator("footer")
      .getByText("Синхронизировано", { exact: true })
      .waitFor({ timeout: 6000 });
  const manual = () => page.locator("footer button").click();
  await page.clock.install();
  await page.goto(host + "/settings");
  await page.getByText("Создать код", { exact: true }).click();
  await done();
  await page.goto(host + "/tickets/room");
  await done();
  const field = page.locator("textarea");
  for (let i = 1; i <= 100; i++) {
    await field.fill("test " + i);
    await page.clock.fastForward(1000);
  }
  assert.equal(writes, 0);
  await page.reload();
  assert.equal(await field.inputValue(), "test 100");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.clock.fastForward(450000);
  assert.equal(writes, 0);
  await page.clock.fastForward(51000);
  await done();
  assert.equal(writes, 1);
  await page.clock.fastForward(610000);
  await done();
  assert.equal(writes, 1);
  await field.fill("test 101");
  await manual();
  await done();
  assert.equal(writes, 2);
  await manual();
  await done();
  assert.equal(writes, 2);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "100 edits, reload, focus -> 1 automatic write. Manual -> 1. Idle, repeated sync -> 0.",
  );
} finally {
  await browser.close();
}
