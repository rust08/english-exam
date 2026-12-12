import test from "node:test";
import assert from "node:assert/strict";
import {
  correct,
  initial,
  restore,
  restart,
  results,
  days,
} from "../src/progress.ts";
import { steps } from "../src/lesson.ts";
test("Проверка всех форматов", () => {
  steps.forEach(({ main }, i) =>
    assert.ok(
      correct(
        ["am", "a", "We are students", "7:30", "at", " IS "][i],
        main.answer,
      ),
    ),
  );
  for (const value of ["", "i s", "It is", "am"])
    assert.equal(correct(value, "is"), false);
  assert.equal(correct("We students are", steps[2].main.answer), false);
});
test("Очки за каждый шаг один раз, помощь и повторение", () => {
  const p = structuredClone(initial);
  assert.equal(results(p).points, 0);
  steps.forEach(({ main }, i) => {
    p.answers[steps[i].id] = { value: i ? main.answer : "", help: i === 1 };
    assert.equal(results(p).badge, i === 5);
  });
  p.answers["be-extra"] = { value: "am", help: false };
  const r = results(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(
    [r.points, r.alone.length, r.helped.length, r.missed.length],
    [6, 4, 2, 1],
  );
});
test("Камчатская полночь и нижняя граница", () => {
  for (const [date, n] of [
    ["2027-01-19T11:59Z", 1],
    ["2027-01-19T12:00Z", 0],
    ["2027-01-21T00:00Z", 0],
  ] as const)
    assert.equal(days(new Date(date)), n);
});
test("Повреждённое сохранение и неверные типы", () => {
  for (const raw of [
    "{",
    "null",
    "[]",
    '{"answers":[]}',
    '{"answers":{"0":null}}',
    '{"version":8,"answers":{}}',
  ])
    assert.deepEqual(restore(raw), initial);
  for (const a of [
    null,
    { value: 7, help: true },
    { value: "is", help: 0 },
    { value: "wrong", help: false },
  ]) {
    const p = restore(
      JSON.stringify({
        page: "finish",
        answers: { 0: a },
        index: 900,
        extra: "yes",
      }),
    );
    assert.deepEqual(p.answers, {});
    assert.equal(results(p).badge, false);
  }
});
test("Восстановление v1 с пропуском и сохранение ответа на второй вопрос", () => {
  const p = restore(
    JSON.stringify({
      page: "practice",
      index: 1,
      answers: { 1: { value: "a", help: false } },
    }),
  );
  assert.equal(p.index, 0);
  assert.deepEqual(results(p).alone, [steps[1]]);
  assert.equal(p.version, 2);
});
test("v1 с дополнительным примером переходит в v2", () => {
  const p = restore(
    JSON.stringify({
      page: "practice",
      index: 0,
      extra: true,
      hint: true,
      answers: {
        0: { value: "is", help: false },
        "0-extra": { value: "are", help: true },
      },
    }),
  );
  assert.ok(p.extra && p.hint);
  assert.equal(p.answers["be-extra"].value, "are");
  assert.deepEqual(restore(JSON.stringify(p)), p);
});
test("Для каждого отвлекающего варианта есть разбор", () => {
  for (const s of steps)
    for (const t of [s.main, s.extra])
      if (t.kind === "choice")
        for (const o of t.options) if (o !== t.answer) assert.ok(t.errors[o]);
});
for (const mode of ["ошибки", "не знаю", "подсказки"])
  test("Все ответы — " + mode, () => {
    const p = structuredClone(initial);
    steps.forEach(
      (s, i) =>
        (p.answers[s.id] = {
          value:
            mode === "ошибки"
              ? ["is", "an", "students We are", "7:15", "to", "am"][i]
              : mode === "не знаю"
                ? ""
                : s.main.answer,
          help: mode === "подсказки",
        }),
    );
    const r = results(restore(JSON.stringify(p)));
    assert.deepEqual(
      [r.points, r.completed, r.alone.length, r.helped.length, r.missed.length],
      [6, 6, 0, 6, mode === "подсказки" ? 0 : 6],
    );
    const again = restart(p, false);
    assert.equal(results(again).points, 6);
    assert.equal(results(again).completed, 0);
    assert.deepEqual(again.original, p.answers);
  });
