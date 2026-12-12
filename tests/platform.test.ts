import test from "node:test";
import assert from "node:assert/strict";
import { course, lessons } from "../src/catalog.ts";
import { notes } from "../src/notes.ts";
import { steps } from "../src/lesson.ts";
import {
  pending,
  earned,
  initial,
  results,
  restart,
  restore,
  type Progress,
} from "../src/progress.ts";
const finished: Progress = {
  ...initial,
  page: "finish",
  index: steps.length - 1,
  answers: Object.fromEntries(
    steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
  ),
};
test("Каталог содержит только существующие ссылки, без уроков-заглушек", () => {
  assert.equal(new Set(course.map((m) => m.id)).size, 11);
  assert.deepEqual(
    course.flatMap((m) => m.lessonIds),
    lessons.map((l) => l.id),
  );
  for (const l of lessons) {
    assert.ok(notes.some((n) => n.id === l.note));
    assert.equal(new Set(l.steps.map((s) => s.id)).size, l.steps.length);
  }
});
test("Всё сама сохраняется при повторном прохождении без дублирования", () => {
  const p = restore(JSON.stringify(finished));
  assert.deepEqual(earned(p), ["solo"]);
  const again = restart(p, false);
  assert.equal(results(again).points, 6);
  assert.deepEqual(earned(restore(JSON.stringify(again))), ["solo"]);
  assert.deepEqual(earned({ ...again, answers: p.answers }), ["solo"]);
  const helped = structuredClone(finished);
  helped.answers.be.help = true;
  assert.deepEqual(earned(helped), []);
});
test("Очередь повторения учитывает нерешённые темы и очищается после правильного ответа", () => {
  const p = structuredClone(finished);
  p.answers.be.value = "is";
  p.answers.article.value = "";
  const retry = restart(p, true);
  assert.deepEqual(
    pending(retry).map((s) => s.id),
    ["be", "article"],
  );
  retry.answers.be = { value: "am", help: false };
  assert.deepEqual(
    pending(restore(JSON.stringify(retry))).map((s) => s.id),
    ["article"],
  );
  assert.deepEqual(earned(retry), []);
  retry.answers.article = { value: "an", help: false };
  retry.page = "finish";
  assert.deepEqual(earned(retry), ["retry"]);
  assert.deepEqual(pending(retry), []);
  const next = restart(retry, false);
  assert.deepEqual(earned(next), ["retry"]);
  assert.deepEqual(pending(next), []);
  assert.deepEqual(next.original, p.answers);
  assert.deepEqual(
    earned(restore(JSON.stringify({ ...next, answers: null }))),
    ["retry"],
  );
});
test("Старые попытки и дополнительные примеры не выдают награду за успешное повторение", () => {
  const p = structuredClone(finished);
  p.answers.be.value = "is";
  p.answers["be-extra"] = { value: "am", help: false };
  assert.deepEqual(earned(p), []);
  const retry = restart(p, true);
  assert.deepEqual(
    earned({
      ...retry,
      page: "finish",
      answers: { be: { value: "is", help: false } },
    }),
    [],
  );
  assert.deepEqual(
    earned(restore(JSON.stringify({ ...initial, earned: ["retry", "solo"] }))),
    [],
  );
});

import {
  lessonAwards,
  lessonStats,
  moduleStatus,
  totals,
} from "../src/summary.ts";
import { inputProps, type Task } from "../src/lesson.ts";
import { makeEngine } from "../src/progress.ts";
const second = {
  ...lessons[0],
  id: "fixture",
  storage: "test-only",
  steps: steps.slice(0, 2),
};
function session(p: Progress, lesson = lessons[0]) {
  const engine = makeEngine(lesson.steps);
  return {
    p,
    lesson,
    engine,
    result: engine.results(p),
    pending: engine.pending(p),
    saved: true,
    change: async () => {},
  };
}
test("Два урока, независимые результаты и общие значки", () => {
  const first = session(finished);
  const engine = makeEngine(second.steps);
  const p = structuredClone(engine.initial);
  p.answers.be = { value: "am", help: false };
  const partial = session(p, second);
  assert.deepEqual(totals([first, partial]), {
    points: 7,
    completed: 1,
    review: 0,
  });
  p.answers.article = { value: "a", help: false };
  const done = session(engine.restore(JSON.stringify(p)), second);
  assert.deepEqual(totals([first, done]), {
    points: 8,
    completed: 2,
    review: 0,
  });
  assert.deepEqual([...lessonAwards([first, done])], ["first", "solo"]);
  assert.equal(lessonStats(done).total, 2);
  assert.equal(lessonStats(first).total, 6);
});
test("Подписи ввода задаются данными", () => {
  const t: Task = { kind: "input", answer: "a", why: "", prompt: "" };
  assert.equal(inputProps(t).placeholder, "Ответ");
  for (const label of ["Артикль", "Предлог", "Слово", "Предложение", "Перевод"])
    assert.deepEqual(
      inputProps({ ...t, label, placeholder: "Введите текст" }),
      { "aria-label": label, placeholder: "Введите текст" },
    );
});
test("Пять статусов публикации", () => {
  assert.equal(moduleStatus(false, 0, 0, false), "В подготовке");
  assert.equal(moduleStatus(true, 2, 0, false), "Доступно");
  assert.equal(moduleStatus(true, 2, 1, true), "В процессе");
  assert.equal(moduleStatus(false, 1, 1, true), "Доступные уроки пройдены");
  assert.equal(moduleStatus(true, 2, 2, true), "Завершено");
});
for (const n of [1, 2])
  test("Основной прогресс после повторения " + n + " тем", () => {
    const p = structuredClone(finished);
    for (const s of steps.slice(0, n)) p.answers[s.id].value = "";
    const r = restart(p, true);
    for (const s of steps.slice(0, n))
      r.answers[s.id] = { value: s.extra.answer, help: false };
    r.page = "finish";
    const stats = lessonStats(session(r));
    assert.equal(stats.main, 6);
    assert.equal(stats.practice?.done, n);
    const full = restart(r, false);
    assert.equal(lessonStats(session(full)).main, 6);
    full.page = "practice";
    full.answers.be = { value: "", help: false };
    const resumed = restore(JSON.stringify(full));
    assert.deepEqual(resumed.original, p.answers);
    assert.deepEqual(earned(resumed), ["retry"]);
    assert.equal(lessonStats(session(resumed)).practice?.done, 1);
  });
test("Повреждённый earned на первом прохождении не выдаёт награды", () => {
  for (const value of [null, "solo", ["solo", "retry", "bad", "solo"]]) {
    const p = structuredClone(finished);
    for (const a of Object.values(p.answers)) a.value = "";
    const restored = restore(JSON.stringify({ ...p, earned: value }));
    assert.deepEqual([...lessonAwards([session(restored)])], ["first"]);
  }
});

import { confirmAwards } from "../src/progress.ts";
for (const award of ["retry", "solo"] as const) {
  test("Немедленная запись и восстановление " + award, () => {
    const original = structuredClone(finished);
    original.answers.be.value = "is";
    const attempt = restart(original, award === "retry");
    attempt.answers =
      award === "retry"
        ? { be: { value: "am", help: false } }
        : structuredClone(finished.answers);
    attempt.page = "finish";
    attempt.index = attempt.queue.length - 1;
    attempt.revision = 37;
    const saved = confirmAwards({ ...attempt, earned: earned(attempt) });
    assert.deepEqual(saved.earned, [award]);
    for (const patch of [
      { answers: null },
      { answers: { be: { value: [], help: false } } },
      { priorAwards: ["solo", "retry"] },
      { earned: ["unknown", "retry", "solo", "solo"] },
      { awardLog: [null] },
    ]) {
      const p = restore(JSON.stringify({ ...saved, ...patch }));
      assert.deepEqual(earned(p), [award]);
      assert.deepEqual(p.original, original.answers);
      assert.equal(p.revision, 37);
      const again = restart(restore(JSON.stringify(p)), false);
      again.answers = structuredClone(original.answers);
      assert.deepEqual(earned(restore(JSON.stringify(again))), [award]);
    }
  });
}
test("Предыдущая v2 с конфликтом списков и потерей ответа", () => {
  const data = {
    ...finished,
    original: { ...finished.answers, be: { value: "is", help: false } },
    review: true,
    index: 0,
    queue: ["be"],
    earned: ["retry", "retry", "bad"],
    priorAwards: ["solo"],
    answers: { be: { value: "am", help: false } },
  };
  assert.deepEqual(earned(restore(JSON.stringify(data))), ["retry"]);
  assert.deepEqual(
    earned(
      restore(JSON.stringify({ ...data, answers: null, priorAwards: [] })),
    ),
    ["retry"],
  );
  assert.deepEqual(
    earned(
      restore(
        JSON.stringify({ ...data, answers: null, priorAwards: undefined }),
      ),
    ),
    ["retry"],
  );
});

for (const id of ["solo", "retry"] as const) {
  test(
    "R09 и R10: сохранность " + id + " при повреждении одного источника",
    () => {
      const first = structuredClone(finished);
      first.answers.be.value = "is";
      const run = restart(first, id === "retry");
      run.answers = run.review
        ? { be: { value: "am", help: false } }
        : structuredClone(finished.answers);
      run.page = "finish";
      run.index = run.queue.length - 1;
      const awarded = confirmAwards({ ...run, earned: earned(run) });
      const failed = restart(awarded, false);
      failed.answers.be = { value: "", help: false };
      const wrong = id === "solo" ? "retry" : "solo";
      const code =
        wrong === "retry" ? "v1:retry:review" : "v1:solo:independent";
      for (const state of [awarded, failed]) {
        for (const patch of [
          { original: { ...first.answers, be: null } },
          { earned: [wrong] },
          { priorAwards: [wrong] },
          { awardLog: [code] },
          { awardLog: [...awarded.awardLog, code] },
          { answers: null },
        ]) {
          const restored = restore(JSON.stringify({ ...state, ...patch }));
          assert.deepEqual(earned(restored), [id]);
          if (patch.original && state.review) {
            assert.equal(results(restored).badge, false);
            assert.equal(results(restored).points, 0);
            assert.deepEqual(restored.answers, state.answers);
          }
          const reopened = restore(JSON.stringify(restored));
          assert.deepEqual(earned(reopened), [id]);
          const continued = restart(reopened, false);
          assert.deepEqual(earned(restore(JSON.stringify(continued))), [id]);
        }
      }
    },
  );
}
test("Один код без подтверждений не выдаёт наград", () => {
  const p = structuredClone(finished);
  p.answers.be.value = "";
  for (const code of ["v1:solo:independent", "v1:retry:review"])
    assert.deepEqual(
      earned(
        restore(
          JSON.stringify({
            ...p,
            original: p.answers,
            awardLog: [code, code],
            earned: [],
            priorAwards: [],
          }),
        ),
      ),
      [],
    );
});
