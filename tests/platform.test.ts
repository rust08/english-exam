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
