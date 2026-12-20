// Local adapter only. Never output the temporary connection secret.
import assert from "node:assert/strict";
import { lessons } from "../src/catalog.ts";
import { makeTicket, parseBank } from "../src/ticket.ts";
import { readFileSync } from "node:fs";
const bank = parseBank(readFileSync("docs/dev06/tickets.tsv", "utf8"));
const data = Object.fromEntries(
  lessons.map((l) => {
    const answers = Object.fromEntries(
      l.steps.map((s) => [s.id, { value: s.main.answer, help: false }]),
    );
    return [
      l.id,
      JSON.stringify({
        raw: JSON.stringify({
          answers,
          original: answers,
          version: 2,
          page: "finish",
          revision: 32,
          earned: ["solo"],
          awardLog: ["v1:solo:independent"],
        }),
      }),
    ];
  }),
);
const full = makeTicket();
full.done = true;
const drafts = Object.fromEntries(bank.map((t) => [t.id, t.en]));
full.answers = Object.fromEntries(
  bank.filter((t) => full.stories.includes(t.story)).map((t) => [t.id, t.en]),
);
data["tickets.v1"] = JSON.stringify({
  version: 1,
  current: full,
  first: full,
  last: full,
  drafts,
  repeat: {},
  verbs: {},
});
console.log(
  "Full test profile, bytes",
  Buffer.byteLength(JSON.stringify(data)),
);
let secret = "";
function request(action, data, tag) {
  return fetch("http://127.0.0.1:4307/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Course-Key": secret },
    body: JSON.stringify({ action, data, tag }),
  });
}
const created = await request("create", data);
assert.equal(created.status, 200);
const { code, tag } = await created.json();
secret = code;
assert.equal(
  (await request("write", { ...data, "tickets.v1": "{}" }, tag)).status,
  400,
);
assert.equal(
  (await request("write", { ...data, "lesson-18": "x" }, tag)).status,
  400,
);
assert.equal(
  (await request("write", { ...data, "lesson-01": "x".repeat(256000) }, tag))
    .status,
  413,
);
assert.equal((await request("write", data, tag)).status, 200);
assert.equal((await request("write", data, tag)).status, 409);
assert.deepEqual((await (await request("read")).json()).data, data);
console.log("Schema, size, stale tag and read OK");
