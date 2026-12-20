import { counts, idsFor } from "./ticketSchema.mjs";
export const titles: Record<string, string> = {
  winter: "Зима",
  exams: "Сессия",
  room: "Моя комната",
  library: "Библиотека",
  trip: "За городом",
  morning: "Утро",
  park: "Старый парк",
  class: "Занятия",
};
export function parseBank(raw: string) {
  return raw
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [id, ru, en, variants, tags, hint, words, why] = line.split("\t");
      return {
        id,
        story: id.split("-")[0],
        ru,
        en,
        keys: [en, ...variants.split("|")],
        tags: tags.split(","),
        hint,
        words,
        why,
      };
    });
}
export type Sentence = ReturnType<typeof parseBank>[number];
export function normalize(v: string) {
  return v
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.!?…]+\s*$/, "")
    .replace(/,/g, " ")
    .replace(/\b(it|that|there|he)'s\b/g, "$1 is")
    .replace(/\b(i|it|we|there)'ll\b/g, "$1 will")
    .replace(/\b(they|we)'re\b/g, "$1 are")
    .replace(/\bi'm\b/g, "i am")
    .replace(/\bcan't\b/g, "cannot")
    .replace(/\b(is|do|did|does|were|must|need)n't\b/g, "$1 not")
    .replace(/\b4\b/g, "four")
    .trim()
    .replace(/\s+/g, " ");
}
export function matches(
  t: Sentence,
  v: string,
  answers: Record<string, string> = {},
) {
  const value = normalize(v);
  if (!t.keys.some((k) => normalize(k) === value)) return false;
  if (t.story === "room" && ["room-02", "room-03"].includes(t.id)) {
    const before = ["room-01", "room-02"]
      .filter((id) => id < t.id)
      .map((id) => answers[id]?.toLowerCase().match(/\b(desk|table)\b/)?.[0])
      .find(Boolean);
    if (before && !value.includes(before)) return false;
  }
  return true;
}
export function reason(t: Sentence, v: string) {
  const x = normalize(v);
  if (
    t.id === "morning-03" &&
    /\bat (half past seven|seven thirty|0?7:30)\b/.test(x)
  )
    return "«Который час?» — It is half past seven. «Во сколько?» — at half past seven. Now не заменяет It is.";
  if (/\bwill (must|can)\b/.test(x))
    return "Два модальных глагола подряд здесь не ставим. Для обязанности — will have to, для возможности — will be able to.";
  if (t.id === "morning-05" && x.includes("must not"))
    return "Must not запрещает действие. Здесь нужно сказать, что идти необязательно.";
  if (/\bdid not went\b/.test(x))
    return "Прошлое уже показано словом did. После него нужно go.";
  if (t.id === "winter-05" && /\bshe go skiing/.test(x))
    return "Для she в настоящем нужно goes.";
  if (t.id === "room-03" && /there is two books/.test(x))
    return "Две книги — множественное число. Нужно there are.";
  if (t.id === "trip-02" && x === "it will cold")
    return "Перед cold пропущено be.";
  return "";
}
export type Attempt = {
  id: string;
  stories: string[];
  at: string;
  answers: Record<string, string>;
  done: boolean;
  marks: Record<string, "self" | "repeat">;
};
export type Diary = {
  version: 1;
  current?: Attempt;
  first?: Attempt;
  last?: Attempt;
  drafts: Record<string, string>;
  repeat: Record<string, true>;
  verbs: Record<string, true>;
};
export function makeTicket(
  previous?: Attempt,
  size = Math.random() < 0.5 ? 3 : 4,
): Attempt {
  const pool = Object.keys(counts);
  const stories = previous ? ([] as string[]) : ["winter", "exams", "room"];
  if (previous) {
    while (stories.length < size)
      stories.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
    if (
      previous.stories.length === size &&
      stories.every((s) => previous.stories.includes(s))
    )
      stories[0] = pool[0];
  }
  return {
    stories,
    id: crypto.randomUUID(),
    at: idsFor(stories)[0],
    done: false,
    answers: {},
    marks: {},
  };
}
