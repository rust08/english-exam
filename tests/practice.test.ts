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

test("Время с ведущим нулём и ошибки в конструкции", () => {
  for (const [key, h, wrong] of [
    ["main", "08", "06"],
    ["extra", "06", "08"],
  ] as const) {
    const clock = steps[18][key],
      action = steps[19][key];
    for (const prefix of ["It’s", "It is", "It's"]) {
      const value = prefix + " " + h + ":30";
      assert.ok(correct(value, clock));
      assert.deepEqual(explain(clock, value), []);
    }
    assert.ok(correct("I get up at " + h + ":30.", action));
    for (const suffix of [
      wrong + ":30",
      h + ":31",
      "0" + h + ":30",
      h + ".30",
      h + ":3",
    ]) {
      assert.ok(!correct("It's " + suffix, clock));
      assert.ok(!correct("I get up at " + suffix, action));
    }
    assert.ok(!correct("I get up " + h + ":30", action));
    assert.ok(!correct("It's at " + h + ":30", clock));
    assert.ok(!correct("It isn't " + h + ":30", clock));
  }
});
test("Специализированные сообщения относятся только к своему заданию", () => {
  for (const text of [
    "It's thirty",
    "It’s thirty",
    "It is thirty",
    "It's banana thirty",
    "It's half past",
  ]) {
    assert.doesNotMatch(
      explain(steps[18].main, text).join(" "),
      /Проверь час|здесь не подходит/,
    );
  }
  for (const [i, s] of steps.entries())
    for (const t of [s.main, s.extra]) {
      assert.equal(
        explain(t, "Yes, I'm").some((m) => m.includes("краткого ответа")),
        i === 11,
      );
      assert.ok((t.hint ?? s.hint).trim());
    }
  assert.match(steps[8].extra.hint!, /книг/);
  assert.match(steps[11].extra.hint!, /she/);
});
test("Ответы, повторение и solo при перестановке пар", () => {
  const answers = Object.fromEntries(
    steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
  );
  answers["be02-19"].value = "It's 08:30";
  answers["be02-20"].value = "I get up at 08:30";
  const engine = makeEngine([...steps].reverse());
  const saved = engine.restore(
    JSON.stringify({ ...engine.initial, answers, page: "finish" }),
  );
  assert.equal(engine.results(saved).alone.length, 20);
  assert.deepEqual(engine.earned(saved), ["solo"]);
  assert.deepEqual(engine.pending(saved), []);
  const retry = engine.restore(
    JSON.stringify({
      ...saved,
      original: answers,
      review: true,
      queue: ["be02-19"],
      answers: { "be02-19": { value: "It's 06:30", help: false } },
    }),
  );
  assert.equal(engine.results(retry).alone.length, 1);
  assert.equal(retry.original?.["be02-19"].value, "It's 08:30");
});
test("Точная причина для каждой ошибки во времени", () => {
  const t = steps[18].main,
    a = steps[19].main;
  for (const [task, value, patterns] of [
    [
      t,
      "now at half past ten",
      [/Проверь час/, /at лишнее/, /Не хватает It is/],
    ],
    [t, "It's half past nine", [/Проверь час/]],
    [t, "It's at eight thirty", [/at лишнее/]],
    [t, "Half past eight", [/Не хватает It is/]],
    [a, "I get up eight thirty", [/добавь at/]],
    [t, "It's thirty", [/Укажи час/]],
    [t, "It's at 08:30", [/at лишнее/]],
  ] as const) {
    assert.ok(!correct(value, task));
    const reasons = explain(task, value);
    assert.equal(reasons.length, patterns.length);
    patterns.forEach((p, i) => assert.match(reasons[i], p));
  }
  for (const v of [
    "It is half past eight now",
    "It’s 08:30 now",
    "It's eight thirty now.",
  ])
    assert.ok(correct(v, t));
  for (const v of [
    "It's now 08:30",
    "It is on 08:30",
    "It is 08:30 now now",
    "It is 08:30 tomorrow",
  ])
    assert.ok(!correct(v, t));
  for (const v of ["I get up on 08:30", "I get up at 08:30 now"])
    assert.ok(!correct(v, a));
});
test("Вставка шага и обмен №2 и №3 сохраняют привязку ответов", () => {
  const copy = [...steps];
  [copy[1], copy[2]] = [copy[2], copy[1]];
  const old = makeEngine(steps);
  const saved = JSON.stringify({
    ...old.initial,
    page: "finish",
    answers: Object.fromEntries(
      steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
    ),
  });
  const engine = makeEngine(copy);
  const p = engine.restore(saved);
  assert.equal(engine.results(p).alone.length, 20);
  assert.equal(p.answers["be02-02"].value, "is");
  assert.equal(p.answers["be02-03"].value, "are");
  assert.deepEqual(engine.earned(p), ["solo"]);
  const id = "inserted";
  copy.unshift({
    ...steps[0],
    id,
    main: { ...steps[0].main, id },
    extra: { ...steps[0].extra, id: id + "-extra" },
  });
  const inserted = makeEngine(copy);
  const r = inserted.restore(saved);
  assert.equal(inserted.results(r).alone.length, 20);
  assert.deepEqual(inserted.earned(r), []);
  assert.equal(new Set(copy.flatMap((s) => [s.main.id, s.extra.id])).size, 42);
  steps.forEach((s, i) => {
    assert.equal(s.id, "be02-" + String(i + 1).padStart(2, "0"));
    assert.equal(s.extra.id, s.id + "-extra");
    assert.equal(s.level, copy.find((c) => c.id === s.id)?.level);
  });
});

test("Конечное now не скрывает пропуск часа и не меняет проверку ответа", () => {
  for (const t of [steps[18].main, steps[18].extra]) {
    for (const v of [
      "It's thirty now",
      "It’s thirty now.",
      "It is half past now",
    ]) {
      assert.equal(correct(v, t), false);
      assert.deepEqual(explain(t, v), ["Укажи час вместе с минутами."]);
    }
    const valid = t === steps[18].main ? "It’s 08:30 now" : "It’s 06:30 now";
    assert.ok(correct(valid, t));
    assert.deepEqual(explain(t, valid), []);
    const wrong = explain(t, "It’s half past nine now");
    assert.equal(wrong.length, 1);
    assert.match(wrong[0], /Проверь час/);
  }
});
