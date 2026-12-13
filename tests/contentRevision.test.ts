import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { correct } from "../src/progress.ts";
const steps = lessons.flatMap((l) => l.steps);
const tasks = steps.flatMap((s) => [s.main, s.extra]);
function byId(id: string) {
  const t = tasks.find((t) => t.id === id);
  assert.ok(t, id);
  return t;
}

test("322 задания · идентификаторы, ключи, содержимое и варианты выбора", () => {
  assert.equal(lessons.length, 17);
  assert.equal(new Set(tasks.map((t) => t.id)).size, 322);
  let variants = 0;
  for (const s of steps) {
    assert.equal(s.main.id, s.id);
    assert.equal(s.extra.id, s.id + "-extra");
    for (const t of [s.main, s.extra]) {
      for (const field of [t.prompt, t.why, t.hint ?? s.hint, t.answer])
        assert.ok(field.trim(), t.id);
      if (t.reading)
        assert.ok(t.reading.meaning.trim() && t.reading.text.trim(), t.id);
      if (t.kind === "choice")
        assert.deepEqual(
          t.options.filter((o) => correct(o, t)),
          [t.answer],
        );
      for (const value of [t.answer, ...(t.alternatives ?? [])]) {
        assert.ok(correct(value, t), t.id);
        assert.ok(!correct(value + " wrong", t), t.id);
        variants++;
      }
    }
  }
  assert.equal(variants, 457);
});

test("Подсказка направляет, разбор объясняет именно этот пример", () => {
  for (const s of steps.filter((s) => /^(test|final)/.test(s.id)))
    for (const t of [s.main, s.extra])
      assert.notEqual(t.hint ?? s.hint, t.why, t.id);
  assert.match(byId("uni-name-extra").hint!, /опыты/);
  assert.match(byId("uni-six-extra").hint!, /корпуса/);
  assert.match(byId("job-school-extra").hint!, /где/);
  assert.match(byId("test3-letter").why, /She → her.*I wrote to her/);
  assert.match(byId("test3-letter-extra").why, /I spoke to her/);
  assert.match(byId("test3-simon-extra").why, /Max/);
  assert.match(byId("test5-answer-extra").why, /Yesterday/);
  assert.match(byId("final-museum-extra").why, /Столица Англии/);
});

test("Обе версии · артикль, время, вспомогательные глаголы и предлоги", () => {
  for (const suffix of ["", "-extra"]) {
    for (const id of ["test1-lesson", "test1-pass"]) {
      const t = byId(id + suffix);
      assert.match(t.prompt, /артикль/);
      assert.ok(correct("the", t) && !correct("this", t));
    }
    const where = byId("final-where" + suffix),
      time = byId("final-time" + suffix);
    assert.match(where.prompt, /Present Simple/);
    assert.match(time.prompt, /Ровно/);
    assert.ok(correct("do", where) && correct("at", time));
    for (const v of ["does", "did", "will", "are"])
      assert.ok(!correct(v, where));
    for (const v of ["on", "by", "before", "after", "in"])
      assert.ok(!correct(v, time));
  }
});

test("Явные альтернативы сохраняют смысл и отрицание", () => {
  assert.match(byId("be02-19").instruction!, /now.*в конце/);
  for (const [id, yes, no] of [
    ["room-meet-extra", ["at", "by", "near"], ["in", "on", "to"]],
    [
      "be02-19",
      ["It's 08:30", "It is eight thirty", "It’s half past eight now"],
      ["It’s at 08:30", "It’s half past nine"],
    ],
    [
      "self-clock-extra",
      ["It’s now half past five"],
      ["It’s now half past five now"],
    ],
    ["be02-20-extra", ["I get up at 06:30"], ["I get up by 06:30"]],
    [
      "test4-pay-extra",
      ["could not", "couldn't", "couldn’t"],
      ["could", "can’t"],
    ],
    [
      "final-must",
      ["must not", "mustn't", "mustn’t"],
      ["must", "don’t have to"],
    ],
    [
      "modal-free-extra",
      ["do not have to", "don’t have to"],
      ["must not", "have to"],
    ],
    [
      "past-no-extra",
      ["We didn’t go home", "We did not go home"],
      ["We didn’t went home", "We went home"],
    ],
  ] as const) {
    const t = byId(id);
    for (const v of yes) assert.ok(correct(v, t), id + v);
    for (const v of no) assert.ok(!correct(v, t), id + v);
  }
});
