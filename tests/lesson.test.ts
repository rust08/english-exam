import test from "node:test";
import assert from "node:assert/strict";
import { correct, initial, results, days } from "../src/progress.ts";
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
    p.answers[i] = { value: i ? main.answer : "", help: i === 1 };
    assert.equal(results(p).badge, i === 5);
  });
  p.answers["0-extra"] = { value: "am", help: false };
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
