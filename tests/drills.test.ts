import assert from "node:assert/strict";
import test from "node:test";
import { room, phrases, accepts, diagnose } from "../src/drills.ts";
import { isDrill, validDrill } from "../src/ticketSchema.mjs";
test("Положение и выражения · формы, направления, смысл", () => {
  for (const row of [...room, ...phrases]) {
    for (const key of [row[1], ...row[5].split("|")])
      assert(accepts(row, key.toUpperCase().replaceAll("'", "’")));
    assert(!accepts(row, ""));
    assert(!accepts(row, row[1] + " not"));
  }
  for (const [row, bad] of [
    [room[0], "The picture is to the right of the desk."],
    [room[1], "There is a window to the left of the desk."],
    [phrases[2], "Yesterday I went to home at seven."],
    [phrases[9], "I will must revise all the rules."],
  ] as const) {
    assert(!accepts(row, bad));
    assert(diagnose(row, bad));
  }
  assert(!accepts(phrases[6], "I took the exam."));
  assert(!accepts(room[8], "There was two books on the desk yesterday."));
});
test("Новые ответы ограничены по размеру и состоянию", () => {
  assert(isDrill("drill.room.11"));
  assert(!isDrill("drill.room.12"));
  assert(validDrill(JSON.stringify(["", "draft"])));
  for (const data of [
    ["", "matched"],
    [{}, "repeat"],
    ["x".repeat(301), "draft"],
    ["x", "fake"],
  ])
    assert(!validDrill(JSON.stringify(data)));
});
