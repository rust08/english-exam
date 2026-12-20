export const ticketKey = "tickets.v1";
export const counts = {
  winter: 7,
  exams: 5,
  room: 4,
  library: 5,
  trip: 5,
  morning: 5,
  park: 4,
  class: 6,
};
export const idsFor = (stories) =>
  stories.flatMap((s) =>
    Array.from({ length: counts[s] }, (_, i) => s + "-0" + (i + 1)),
  );
const ids = idsFor(Object.keys(counts));
const object = (v) => v && typeof v === "object" && !Array.isArray(v);
const map = (v, keys, check) =>
  object(v) &&
  Object.entries(v).every(([k, x]) => keys.includes(k) && check(x));
const text = (v) => typeof v === "string" && v.length <= 300;
function attempt(t) {
  if (
    !object(t) ||
    !Array.isArray(t.stories) ||
    ![3, 4].includes(t.stories.length) ||
    new Set(t.stories).size !== t.stories.length ||
    !t.stories.every((s) => typeof s === "string" && Object.hasOwn(counts, s))
  )
    return false;
  const keys = idsFor(t.stories);
  return (
    map(t, ["stories", "answers", "id", "at", "done", "marks"], () => true) &&
    text(t.id) &&
    !!t.id &&
    keys.includes(t.at) &&
    typeof t.done === "boolean" &&
    map(t.answers, keys, text) &&
    map(t.marks, keys, (v) => ["self", "repeat"].includes(v)) &&
    (t.done
      ? Object.values(t.answers).some((x) => x.trim())
      : !Object.keys(t.marks).length)
  );
}
export function validTickets(raw) {
  try {
    if (typeof raw !== "string" || new TextEncoder().encode(raw).length > 90000)
      return false;
    const v = JSON.parse(raw);
    return (
      map(
        v,
        ["version", "current", "first", "last", "repeat", "drafts", "verbs"],
        () => true,
      ) &&
      v.version === 1 &&
      ["current", "first", "last"].every(
        (k) =>
          v[k] === undefined ||
          (attempt(v[k]) && (k === "current" || v[k].done)),
      ) &&
      map(v.repeat, ids, (x) => x === true) &&
      map(v.drafts, ids, text) &&
      map(
        v.verbs,
        Array.from({ length: 15 }, (_, i) => String(i)),
        (x) => x === true,
      )
    );
  } catch {
    return false;
  }
}

export function isDrill(k) {
  return /^drill\.(room|phrases)\.([0-9]|1[01])$/.test(k);
}
export function validDrill(raw) {
  try {
    if (typeof raw !== "string" || raw.length > 2200) return false;
    const pair = JSON.parse(raw);
    return (
      Array.isArray(pair) &&
      pair.length === 2 &&
      text(pair[0]) &&
      ["draft", "repeat", "matched", "self"].includes(pair[1]) &&
      (!["matched", "self"].includes(pair[1]) || !!pair[0].trim())
    );
  } catch {
    return false;
  }
}
