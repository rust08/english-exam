import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { parseBank } from "../src/ticket.ts";
import assert from "node:assert/strict";
import { snapshot } from "./snapshot.mjs";
const bank = parseBank(readFileSync("docs/dev06/tickets.tsv", "utf8"));
const url = "http://127.0.0.1:4307";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROMIUM } : {},
  );
  try {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    ctx.setDefaultTimeout(12000);
    await ctx.addInitScript(() =>
      Object.defineProperty(window, "speechSynthesis", { value: undefined }),
    );
    let p = await ctx.newPage();
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
    const input = () => p.getByLabel("Перевод", { exact: true });
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("tickets.v1")));
    async function shot(name) {
      for (const width of [320, 390, 1366]) {
        await p.setViewportSize({ width, height: width === 320 ? 568 : 850 });
        await p.evaluate(() => document.fonts.ready);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + width,
        );
        if (engine === chromium)
          await snapshot(p, "docs/dev06/screens/" + name + width + ".png");
      }
      await p.setViewportSize({ width: 320, height: 568 });
    }
    await p.goto(url);
    await p.locator('a[href="/tickets"]').click();
    await click("Подсказка");
    await see("Словарик");
    await input().fill("It's winter.");
    await click("Проверить");
    await see("Совпало");
    await p.locator(".audio").click();
    await p.getByText(/Озвучка недоступна/).waitFor();
    await shot("winter");
    await click("Правила");
    await p.getByText("Future Simple", { exact: true }).click();
    await click("Потренироваться · Future Simple");
    await input().waitFor();
    await click("Глаголы");
    await p.getByLabel("Past Simple").fill("were");
    await click("Проверить");
    await click("Повторить ошибки · 1");
    await p.getByLabel("Past Simple").fill("was");
    await click("Проверить");
    await shot("verbs");
    await click("Билет");
    assert.ok(
      await p.getByRole("button", { name: "Сдать билет" }).isDisabled(),
    );
    await input().fill("Winter is here.");
    await input().focus();
    await p.waitForFunction(() => {
      const r = document.activeElement.getBoundingClientRect();
      return (
        document.activeElement.matches("input") &&
        r.top >= 0 &&
        r.bottom < innerHeight - 80
      );
    });
    await input().press("Tab");
    await click("Сдать билет");
    await see("Пропущено · 15");
    await click("Вернуться");
    await p.reload();
    assert.equal(await input().inputValue(), "Winter is here.");
    await input().fill("");
    await p.reload();
    assert.equal(await input().inputValue(), "");
    await input().fill("Winter is here.");
    await input().press("Enter");
    for (const t of bank.slice(1, 16)) {
      assert.equal((await data()).current.at, t.id);
      await input().fill(t.en);
      if (t.id !== "room-04") await input().press("Enter");
    }
    await shot("ticket");
    assert.equal(await p.locator(".breakdown,.audio").count(), 0);
    assert.ok(
      !(await p.locator(".tickets").innerText()).includes("It's winter"),
    );
    await click("Сдать билет");
    await click("Подтвердить сдачу");
    await see("Билет сдан");
    assert.equal(await p.locator(".breakdown").count(), 16);
    await click("По смыслу верно");
    await p.getByText(/Самопроверка · 1/).waitFor();
    await p
      .locator(".breakdown")
      .first()
      .getByText("Повторить", { exact: true })
      .click();
    await click("Повторить трудные · 1");
    await input().fill("It is winter");
    await click("Проверить");
    await click("Билет");
    await click("Новый билет");
    await input().fill("draft");
    p.once("dialog", (d) => d.dismiss());
    await click("Новый билет");
    await p.goto(url + "/notes/to-be");
    await p.goBack();
    assert.equal(await input().inputValue(), "draft");
    const peer = await ctx.newPage();
    await peer.addInitScript(() =>
      window.addEventListener(
        "storage",
        (e) => e.stopImmediatePropagation(),
        true,
      ),
    );
    await peer.goto(url + "/tickets");
    await peer.getByText("Сдать билет", { exact: true }).click();
    await input().fill("new");
    await peer.getByText("Подтвердить сдачу", { exact: true }).click();
    assert.equal((await data()).current.done, false);
    await peer.close();
    await p.close();
    p = await ctx.newPage();
    await p.goto(url + "/tickets");
    assert.equal(await input().inputValue(), "new");
    await click("Сдать билет");
    await click("Подтвердить сдачу");
    assert.equal((await data()).first.answers["winter-01"], "Winter is here.");
    await click("Пересдать");
    assert.equal(await input().inputValue(), "");
    console.log(engine.name(), "tickets, repeat, history, stale, sizes OK");
  } finally {
    await browser.close();
  }
}
