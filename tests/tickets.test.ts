import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeTicket, parseBank, matches, reason } from "../src/ticket.ts";
import { idsFor, counts, validTickets } from "../src/ticketSchema.mjs";
import { rules, verbs } from "../src/revision6.ts";
import { lessons } from "../src/catalog.ts";
const bank = parseBank(readFileSync("docs/dev06/tickets.tsv", "utf8"));
const find = (id: string) => bank.find((t) => t.id === id)!;
test("8 историй, порядок, правила, допустимые варианты", () => {
  assert.deepEqual(
    bank.map((t) => t.id),
    idsFor(Object.keys(counts)),
  );
  assert.equal(bank.length, 41);
  assert.equal(verbs.length, 15);
  assert.deepEqual(
    new Set(bank.flatMap((t) => t.tags)),
    new Set(Object.keys(rules)),
  );
  for (const t of bank) {
    assert.ok(t.words && t.hint && t.why);
    for (const k of t.keys) {
      assert.ok(matches(t, " " + k.toUpperCase().replaceAll("'", "’") + "! "));
      assert.ok(!matches(t, k + " wrong"));
    }
  }
});
test("Смысл и грамматические ограничения", () => {
  for (const a of [
    "It is now half past seven",
    "It's half past seven now",
    "It's seven thirty",
    "It is 7:30 now",
  ])
    assert.ok(matches(find("morning-03"), a));
  for (const [id, v] of [
    ["winter-05", "She go skiing on Sundays"],
    ["library-01", "I didn't went"],
    ["room-03", "There is two books on the desk"],
    ["trip-02", "It will cold"],
    ["exams-04", "I will must review my notes"],
    ["exams-05", "I will can"],
    ["morning-05", "He mustn't go to university today"],
    ["morning-03", "now at half past seven"],
    ["morning-02", "My brother gets up half past seven"],
    ["winter-02", "It is hot"],
    ["room-01", "There is desk in my room"],
  ])
    assert.ok(!matches(find(id), v));
  assert.match(
    reason(find("morning-03"), "now at half past seven"),
    /Во сколько/,
  );
  assert.equal(reason(find("morning-03"), "It is eight"), "");
  assert.ok(
    !matches(find("room-02"), "The table is near the window", {
      "room-01": "There is a desk in my room",
    }),
  );
});
test("Разные наборы, ограниченная запись и заполненный курс", () => {
  let a = makeTicket();
  assert.deepEqual(a.stories, ["winter", "exams", "room"]);
  for (let i = 0; i < 60; i++) {
    const n = 3 + (i % 2),
      next = makeTicket(a, n);
    assert.equal(new Set(next.stories).size, n);
    assert.notDeepEqual([...next.stories].sort(), [...a.stories].sort());
    a = next;
  }
  a.done = true;
  for (const id of idsFor(a.stories)) a.answers[id] = find(id).en;
  const diary = {
    version: 1,
    current: a,
    last: a,
    first: a,
    verbs: {},
    repeat: {},
    drafts: Object.fromEntries(bank.map((t) => [t.id, t.en])),
  };
  const raw = JSON.stringify(diary);
  assert.ok(validTickets(raw));
  for (const bad of [
    { ...diary, bad: 1 },
    { ...diary, drafts: { bad: "x" } },
    { ...diary, current: { ...a, answers: { [a.at]: "x".repeat(301) } } },
  ])
    assert.ok(!validTickets(JSON.stringify(bad)));
  const all = Object.fromEntries(
    lessons.map((l) => {
      const answers = Object.fromEntries(
        l.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
      );
      return [
        l.id,
        JSON.stringify({
          raw: JSON.stringify({
            version: 2,
            answers,
            original: answers,
            page: "finish",
            revision: 100,
          }),
        }),
      ];
    }),
  );
  assert.ok(
    Buffer.byteLength(JSON.stringify({ ...all, "tickets.v1": raw })) < 256000,
  );
});
