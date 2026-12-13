import test from "node:test";
import assert from "node:assert/strict";
import { course, lessons, engines } from "../src/catalog.ts";
import { notes } from "../src/notes.ts";
import { correct } from "../src/progress.ts";
import { explain } from "../src/feedback.ts";
import { maximum, totals } from "../src/summary.ts";
import { week } from "../src/week.ts";

test("Пять разделов с конспектами и практикой", () => {
  assert.deepEqual(
    course.filter((m) => m.lessonIds.length).map((m) => m.id),
    ["be", "there", "friend", "present", "day"],
  );
  assert.equal(notes.length, 5);
  assert.equal(week.length, 5);
  for (const l of week) {
    assert.ok(l.minutes >= 10 && l.minutes <= 20);
    assert.equal(l.steps.length, 10);
    assert.equal(l.steps[0].main.kind, "choice");
    assert.ok(l.steps.filter((s) => s.main.kind === "input").length >= 4);
    assert.ok(
      l.steps.some(
        (s) => s.main.kind === "input" && s.main.answer.split(" ").length >= 3,
      ),
    );
    assert.ok(l.steps.slice(-2).every((s) => s.main.kind === "input"));
    for (const s of l.steps)
      for (const t of [s.main, s.extra]) {
        assert.match(t.source, /Авторская адаптация · с\. /);
        if (t.reading)
          assert.ok(
            t.reading.text && t.reading.meaning && t.reading.vocabulary,
          );
      }
  }
});
test("Прежние 26 баллов, новый максимум, повторения без двойного зачёта", () => {
  for (const [catalog, limit] of [
    [lessons.slice(0, 2), 26],
    [lessons, 76],
  ] as const) {
    assert.equal(maximum(catalog), limit);
    const sessions = catalog.map((l, i) => {
      const engine = engines[l.id];
      const answers = Object.fromEntries(
        l.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
      );
      const p = engine.restore(
        JSON.stringify({ ...engine.initial, page: "finish", answers }),
      );
      assert.deepEqual(engine.earned(p), ["solo"]);
      const again = engine.restart(p, false);
      assert.equal(engine.results(again).points, l.steps.length);
      assert.deepEqual(again.original, answers);
      return {
        result: engine.results(p),
        pending: engine.pending(p),
        legacy: i < 2,
      };
    });
    assert.equal(totals(sessions).points, limit);
    assert.equal(totals(sessions.filter((s) => s.legacy)).points, 26);
  }
});
test("Действие, признак, артикли, направление и время", () => {
  const find = (id: string) =>
    week.flatMap((l) => l.steps).find((s) => s.id === id)!.main;
  for (const [id, wrong] of [
    ["ps-question", "Does she works?"],
    ["ps-be", "Does she busy?"],
    ["day-sentence", "I go at school to eight"],
    ["self-clock", "It's at half past nine"],
    ["self-sound", "an"],
    ["room-question", "Does there a TV?"],
    ["ps-not", "She plays chess"],
    ["day-road", "07:45"],
  ]) {
    assert.ok(!correct(wrong, find(id)));
  }
  assert.match(
    explain(find("ps-question"), "Does she works?").join(" "),
    /без -s/,
  );
  assert.doesNotMatch(
    explain(find("ps-question"), "Does she works?").join(" "),
    /без do/,
  );
  assert.match(explain(find("ps-be"), "Does she busy?").join(" "), /без do/);
  assert.ok(correct("She doesn’t play chess.", find("ps-not")));
  assert.ok(correct("08:15", find("day-road")));
});
