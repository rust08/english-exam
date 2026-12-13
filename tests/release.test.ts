import assert from "node:assert/strict";
import test from "node:test";
import { lessons, course, engines } from "../src/catalog.ts";
import { notes } from "../src/notes.ts";
import { exam, tests, topics } from "../src/release.ts";
import { correct } from "../src/progress.ts";
import { maximum } from "../src/summary.ts";
const e = engines[exam.id];
test("11 разделов, 161 шаг и связи конспектов", () => {
  assert.equal(course.filter((m) => m.lessonIds.length).length, 11);
  assert.equal(maximum(lessons), 161);
  assert.deepEqual(
    tests.map((l) => l.steps.length),
    [6, 6, 6, 6, 6],
  );
  assert.equal(exam.steps.length, 15);
  for (const l of topics) {
    assert.equal(l.steps.length, 10);
    assert.equal(l.steps[0].main.kind, "choice");
    assert.ok(l.steps.filter((s) => s.main.kind === "input").length >= 4);
    assert.ok(
      l.steps.some(
        (s) => s.main.kind === "input" && s.main.answer.split(" ").length >= 3,
      ),
    );
    assert.ok(l.steps.slice(-2).every((s) => s.note));
  }
  for (const l of lessons.slice(7))
    for (const s of l.steps)
      assert.ok(notes.some((n) => n.id === (s.note ?? l.note)));
});
test("Лист до сдачи не создаёт баллы или значки", () => {
  const sheet = Object.fromEntries(
    exam.steps.map((s) => [s.id, s.main.answer]),
  );
  const p = e.restore(
    JSON.stringify({
      ...e.initial,
      page: "practice",
      index: 8,
      sheet,
      revision: 24,
    }),
  );
  assert.deepEqual(p.sheet, sheet);
  assert.equal(p.index, 8);
  assert.equal(p.revision, 24);
  assert.equal(e.results(p).points, 0);
  assert.deepEqual(e.earned(p), []);
  assert.deepEqual(e.pending(p), []);
  assert.deepEqual(
    e.restore(
      JSON.stringify({
        ...p,
        sheet: { "final-leaves": "wrong", "final-where": false, alien: "a" },
      }),
    ).sheet,
    {},
  );
});
test("История после повторной сдачи и пропуска", () => {
  const answers = Object.fromEntries(
    exam.steps.map((s, i) => [
      s.id,
      { value: i ? s.main.answer : "", help: false },
    ]),
  );
  const first = e.restore(
    JSON.stringify({ ...e.initial, page: "finish", answers }),
  );
  assert.equal(e.pending(first).length, 1);
  assert.equal(e.results(first).alone.length, 14);
  const repeat = e.restart(first, false);
  const resumed = e.restore(
    JSON.stringify({
      ...repeat,
      page: "practice",
      index: 3,
      sheet: { "final-leaves": "leaves" },
    }),
  );
  assert.deepEqual(resumed.original, answers);
  assert.equal(e.results(resumed).points, 14);
  const done = e.restore(
    JSON.stringify({
      ...resumed,
      page: "finish",
      answers: { ...answers, "final-leaves": { value: "leaves", help: false } },
    }),
  );
  assert.deepEqual(done.original, answers);
  assert.deepEqual(e.earned(done), ["solo"]);
  assert.equal(e.results(done).points, 15);
});
test("Сокращения и неверные конструкции", () => {
  const find = (id: string) =>
    topics.flatMap((l) => l.steps).find((s) => s.id === id)!.main;
  for (const [id, v] of [
    ["past-did", "Did she went home?"],
    ["past-no", "I didn't worked"],
    ["modal-free", "mustn't"],
    ["modal-ban", "don't have to"],
    ["modal-base", "to go"],
    ["modal-ask", "Do you can help?"],
    ["job-want", "I want be a pilot"],
  ])
    assert.ok(!correct(v, find(id)));
  assert.ok(correct("I didn’t work.", find("past-no")));
  assert.ok(correct("mustn’t", find("modal-ban")));
});

test("R01 · уникальные номера, пропуски и ошибочный ответ", () => {
  let p = e.initial;
  const restore = (data: unknown) => e.restore(JSON.stringify(data));
  for (const [indices, points] of [
    [[2], 1],
    [[0], 2],
    [exam.steps.map((_, i) => i), 15],
    [[2], 15],
  ] as const) {
    const answers = Object.fromEntries(
      exam.steps.map((s, i) => [
        s.id,
        {
          help: false,
          value: indices.some((n) => i === n)
            ? points === 2
              ? "leave"
              : s.main.answer
            : "",
        },
      ]),
    );
    p = restore({ ...p, page: "finish", answers });
    const r = e.results(p);
    assert.equal(r.completed, indices.length);
    assert.equal(r.skipped, 15 - indices.length);
    assert.equal(r.helped.length, 0);
    assert.equal(r.points, points);
    assert.equal(r.alone.length, points === 2 ? 0 : indices.length);
    assert.equal(e.pending(p).length, 15 - r.alone.length);
    if (points === 1) {
      assert.deepEqual(e.earned(p), []);
      const retry = e.restart(p, true);
      assert.equal(
        e.results({
          ...retry,
          answers: { "final-leaves": { value: "leaves", help: false } },
        }).points,
        1,
      );
    }
    p = restore(e.restart(p, false));
    assert.equal(e.results(p).points, points);
    assert.equal(p.original?.["final-where"].value, "do");
  }
});
test("R02 · сохранение четырнадцати ответов без подстановки ключей", () => {
  for (const bad of [undefined, null, {}, { value: {}, help: false }]) {
    const answers = Object.fromEntries(
      exam.steps.map((s, i) => [
        s.id,
        { value: i ? s.main.answer : "leave", help: false },
      ]),
    );
    const raw = {
      ...e.initial,
      page: "finish",
      revision: 90,
      answers: { ...answers, "final-where": bad },
    };
    const p = e.restore(JSON.stringify(raw));
    assert.equal(p.index, 2);
    assert.equal(p.page, "practice");
    assert.equal(p.revision, 90);
    assert.equal(Object.keys(p.sheet!).length, 14);
    assert.equal(p.sheet!["final-leaves"], "leave");
    assert.equal(p.sheet!["final-where"], undefined);
    assert.deepEqual(p.answers, {});
    assert.deepEqual(e.earned(p), []);
    const again = e.restore(
      JSON.stringify({
        ...p,
        index: 3,
        sheet: { ...p.sheet, "final-where": "do" },
      }),
    );
    assert.equal(Object.keys(again.sheet!).length, 15);
    assert.equal(e.results(again).points, 14);
    assert.deepEqual(e.earned(again), []);
  }
});
