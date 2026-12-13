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
    course
      .slice(0, 5)
      .filter((m) => m.lessonIds.length)
      .map((m) => m.id),
    ["be", "there", "friend", "present", "day"],
  );
  assert.equal(notes.length, 12);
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
    [lessons.slice(0, 7), 76],
    [lessons, 161],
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

test("Срединное now · зачёт при восстановлении без изменения текста", () => {
  const l = week[0],
    engine = engines[l.id],
    s = l.steps[8];
  for (const [t, h] of [
    [s.main, "nine"],
    [s.extra, "five"],
  ] as const) {
    for (const prefix of ["It is", "It's", "IT’S"])
      for (const suffix of [
        "half past " + h,
        "now half past " + h,
        "half past " + h + " now",
      ])
        assert.ok(correct(" " + prefix + "  " + suffix + ". ", t));
    for (const phrase of [
      "It's now half past eight",
      "It's now at half past " + h,
      "It's now half past " + h + " now",
      "It's now " + h + " thirty",
      "It's now half past",
      "It's half now past " + h,
    ])
      assert.ok(!correct(phrase, t));
  }
  const value = "It’s now half past nine.";
  const saved = engine.restore(
    JSON.stringify({
      ...engine.initial,
      page: "finish",
      answers: Object.fromEntries(
        l.steps.map((step) => [
          step.id,
          { help: false, value: step === s ? value : step.main.answer },
        ]),
      ),
    }),
  );
  assert.equal(saved.answers[s.id].value, value);
  assert.equal(engine.results(saved).alone.length, 10);
  assert.deepEqual(engine.pending(saved), []);
  assert.deepEqual(engine.earned(saved), ["solo"]);
  assert.equal(engine.results(engine.restart(saved, false)).points, 10);
  assert.ok(!correct("It's now half past eight", lessons[1].steps[18].main));
});
test("У ворот и ровно в шесть · разные предлоги", () => {
  const l = week[1],
    s = l.steps[9],
    e = engines[l.id];
  assert.ok(!correct("by", s.main));
  assert.ok(correct("at", s.main));
  for (const value of ["by", "at", "on", "in", "to"]) {
    const p = e.restore(
      JSON.stringify({
        ...e.initial,
        review: true,
        queue: [s.id],
        page: "finish",
        answers: { [s.id]: { value, help: false } },
      }),
    );
    assert.equal(e.pending(p).length, ["at", "by"].includes(value) ? 0 : 1);
  }
  assert.match(s.extra.hint!, /by/);
});
test("Распорядок · интервалы и время не взаимозаменяемы", () => {
  const road = week[4].steps[3],
    length = week[4].steps[6];
  const cases = [
    [road.main, ["8:15", "08:15"]],
    [road.extra, ["7:45", "07:45"]],
    [length.main, ["30"]],
    [length.extra, ["45"]],
  ] as const;
  for (const [t, allowed] of cases)
    for (const value of [
      "8:15",
      "08:15",
      "7:45",
      "07:45",
      "30",
      "45",
      "8:45",
      "7:15",
    ])
      assert.equal(
        correct(value, t),
        allowed.some((a) => a === value),
      );
  assert.match(road.hint, /Past/);
  assert.match(road.extra.hint!, /Отними/);
  assert.match(length.hint, /Half/);
  assert.match(length.extra.hint!, /разницу/);
  assert.doesNotMatch(road.extra.hint! + length.extra.hint!, /45/);
});
