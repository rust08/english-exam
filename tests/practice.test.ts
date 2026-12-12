import test from "node:test";
import assert from "node:assert/strict";
import { practice } from "../src/practice.ts";
import { lessons, course } from "../src/catalog.ts";
import { correct, makeEngine } from "../src/progress.ts";
import { cards, explain, restoreCards } from "../src/feedback.ts";
const steps = practice.steps;
test("Уникальные ключи и полные пары заданий", () => {
  const ids = new Set();
  assert.equal(new Set(lessons.map((l) => l.storage)).size, lessons.length);
  assert.deepEqual(
    course.flatMap((m) => m.lessonIds),
    lessons.map((l) => l.id),
  );
  assert.equal(steps.length, 20);
  for (const lesson of lessons)
    for (const [i, s] of lesson.steps.entries()) {
      assert.ok(s.hint && s.topic);
      if (lesson === practice) assert.equal(s.level, 1 + Math.floor(i / 4));
      assert.notDeepEqual(
        [s.main.prompt, s.main.time],
        [s.extra.prompt, s.extra.time],
      );
      for (const t of [s.main, s.extra]) {
        assert.ok(t.id && !ids.has(t.id));
        ids.add(t.id);
        assert.ok(t.source && t.why && t.prompt);
        if (lesson === practice) assert.ok(t.instruction && t.translation);
        for (const a of [t.answer, ...(t.alternatives ?? [])]) {
          assert.ok(a.trim() && correct(a, t));
          assert.ok(!correct(a + " wrong", t));
        }
        if (t.kind === "choice") assert.ok(t.options.includes(t.answer));
        if (t.kind === "order")
          assert.deepEqual(t.answer.split(" ").sort(), [...t.options].sort());
      }
    }
});
test("Восстановление черновиков первого урока", () => {
  for (const s of lessons[0].steps)
    for (const t of [s.main, s.extra])
      if (t.kind === "order")
        assert.deepEqual(
          restoreCards(cards(t.options), t.answer)
            .map((id) => t.options[Number(id)])
            .join(" "),
          t.answer,
        );
});
test("Отдельные карточки для двух is", () => {
  const deck = cards(["is", "he", "is"]);
  assert.notEqual(deck[0].id, deck[2].id);
  assert.notEqual(deck[0].label, deck[2].label);
});
test("Проверка времени и отдельные ошибки", () => {
  const t = steps[18].main;
  for (const v of [
    " It's half past eight.",
    "IT’S  EIGHT THIRTY",
    "It is 8:30",
    "It’s 8:30",
  ])
    assert.ok(correct(v, t));
  for (const [value, n] of [
    ["now at half past ten", 3],
    ["It's half past nine", 1],
    ["It’s at eight thirty", 1],
    ["half past eight", 1],
  ] as const) {
    assert.ok(!correct(value, t));
    assert.equal(explain(t, value).length, n);
  }
  assert.doesNotMatch(explain(t, "half past eight").join(" "), /now/);
  assert.ok(!correct("I get up eight thirty", steps[19].main));
  assert.ok(!correct("It is not eight thirty", t));
  assert.ok(!correct("Yes, I’m", steps[11].main));
  assert.ok(!correct("I am at home", steps[14].main));
  assert.ok(!correct("She isnt here", steps[14].extra));
});
test("Альтернативы после восстановления и награды", () => {
  const engine = makeEngine(steps);
  const saved = engine.restore(
    JSON.stringify({
      ...engine.initial,
      page: "finish",
      answers: Object.fromEntries(
        steps.map((s) => [
          s.id,
          { value: s.main.alternatives?.at(-1) ?? s.main.answer, help: false },
        ]),
      ),
    }),
  );
  assert.equal(engine.results(saved).alone.length, 20);
  assert.deepEqual(engine.pending(saved), []);
  assert.deepEqual(engine.earned(saved), ["solo"]);
});
