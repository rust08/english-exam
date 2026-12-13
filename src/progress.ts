import { steps as firstSteps, type Task } from "./lesson.ts";
export type Attempt = { value: string; help: boolean };
type Answers = Record<string, Attempt>;
export type Progress = {
  credited?: string[];
  sheet?: Record<string, string>;
  version: 2;
  revision: number;
  page: "home" | "intro" | "practice" | "clock" | "finish";
  queue: string[];
  index: number;
  extra: boolean;
  hint: boolean;
  answers: Answers;
  original?: Answers;
  review: boolean;
  pending?: string[];
  awardLog?: string[];
  priorAwards?: ("solo" | "retry")[];
  earned?: ("solo" | "retry")[];
};
function receipt(id: "solo" | "retry") {
  return id === "solo" ? "v1:solo:independent" : "v1:retry:review";
}
export function confirmAwards(p: Progress) {
  return { ...p, awardLog: p.earned?.map(receipt) ?? [] };
}
function normalize(v: string) {
  return v
    .trim()
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/ *\.$/, "");
}
export function correct(value: string, answer: string | Task) {
  if (typeof answer === "string")
    return value.trim().toLowerCase() === answer.toLowerCase();
  if (answer.kind !== "input") return correct(value, answer.answer);
  return [answer.answer, ...(answer.alternatives ?? [])].some(
    (a) => normalize(a) === normalize(value),
  );
}
export function makeEngine(steps: import("./types.ts").Step[], exam = false) {
  const ids = steps.map((s) => s.id);
  const initial: Progress = {
    version: 2,
    original: undefined,
    revision: 0,
    page: "home",
    queue: ids,
    index: 0,
    extra: false,
    hint: false,
    answers: {},
    review: false,
  };
  // Union of submitted, nonempty main answers. Drafts and retries never earn credit.
  function credits(p: Progress) {
    return ids.filter(
      (id) =>
        p.credited?.includes(id) ||
        p.original?.[id]?.value.trim() ||
        (!p.review && p.page === "finish" && p.answers[id]?.value.trim()),
    );
  }
  function results(p: Progress) {
    const done = steps.filter((s) => p.answers[s.id]);
    const missed = done.filter(
      (s) => !correct(p.answers[s.id].value, p.review ? s.extra : s.main),
    );
    const answered = exam
      ? done.filter((s) => p.answers[s.id].value.trim())
      : done;
    const helped = answered.filter(
      (s) => p.answers[s.id].help || (!exam && missed.includes(s)),
    );
    return {
      skipped: done.length - answered.length,
      completed: answered.length,
      points: exam
        ? credits(p).length
        : p.original
          ? ids.length
          : p.review
            ? 0
            : done.length,
      missed,
      helped,
      alone: answered.filter((s) => !helped.includes(s) && !missed.includes(s)),
      badge:
        !!p.original ||
        (!p.review &&
          done.length === ids.length &&
          (!exam || answered.length > 0)),
    };
  }
  function pending(p: Progress) {
    const missed = results(p).missed;
    const prior = p.review ? p.queue : (p.pending ?? []);
    return steps.filter(
      (s) => missed.includes(s) || (!p.answers[s.id] && prior.includes(s.id)),
    );
  }
  function earned(p: Progress) {
    const badges = new Set(p.priorAwards);
    const r = results(p);
    if (!r.badge) return [...badges];
    if (
      (!p.review && r.alone.length === ids.length) ||
      (p.original &&
        results({ ...p, answers: p.original, review: false }).alone.length ===
          ids.length)
    )
      badges.add("solo");
    if (
      p.review &&
      p.page === "finish" &&
      r.completed === p.queue.length &&
      !r.missed.length
    )
      badges.add("retry");
    return [...badges];
  }
  function restart(p: Progress, review: boolean): Progress {
    return {
      ...initial,
      revision: p.revision,
      ...(exam ? { credited: credits(p) } : {}),
      answers: {},
      original:
        p.original ?? (!p.review && results(p).badge ? p.answers : undefined),
      review,
      page: review ? "practice" : "intro",
      queue: review ? pending(p).map((s) => s.id) : ids,
      pending: pending(p).map((s) => s.id),
      awardLog: earned(p).map(receipt),
      priorAwards: earned(p),
      earned: earned(p),
    };
  }
  function record(v: unknown): v is Record<string, unknown> {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }
  function valid(a: unknown, t: Task): a is Attempt {
    if (
      !record(a) ||
      typeof a.help !== "boolean" ||
      typeof a.value !== "string"
    )
      return false;
    const v = a.value;
    if (v === "") return true;
    if (t.kind === "input") return !!v.trim();
    if (t.kind === "choice") return t.options.includes(v);
    return v.split(" ").sort().join(" ") === [...t.options].sort().join(" ");
  }
  function clean(
    raw: unknown,
    queue: string[],
    review: boolean,
    legacy = false,
  ) {
    const answers: Answers = {};
    if (!record(raw)) return answers;
    steps.forEach((s, i) => {
      if (!queue.includes(s.id)) return;
      const key = legacy ? String(i) : s.id;
      const a = raw[key],
        extra = raw[key + "-extra"];
      if (!valid(a, review ? s.extra : s.main)) return;
      answers[s.id] = a;
      if (!review && !correct(a.value, s.main) && valid(extra, s.extra))
        answers[s.extra.id] = extra;
    });
    return answers;
  }
  function restore(json: string | null): Progress {
    if (!json) return initial;
    let r: unknown;
    try {
      r = JSON.parse(json);
    } catch {
      return initial;
    }
    if (!record(r)) return initial;
    const legacy = r.version === undefined || r.version === 1;
    if (!legacy && r.version !== 2) return initial;
    const history = clean(r.original, ids, false);
    const original =
      !legacy && ids.every((id) => history[id]) ? history : undefined;
    const revision =
      typeof r.revision === "number" &&
      Number.isSafeInteger(r.revision) &&
      r.revision >= 0
        ? r.revision
        : 0;
    // A retry can be valid even if the original answers are unreadable.
    const review = !legacy && r.review === true;
    const queue = review ? r.queue : ids;
    const validQueue =
      Array.isArray(queue) &&
      queue.length > 0 &&
      new Set(queue).size === queue.length &&
      queue.every((id) => ids.includes(id));
    const answers = validQueue ? clean(r.answers, queue, review, legacy) : {};
    // One damaged field cannot grant an award or erase a previously confirmed one.
    const known = ["solo", "retry"] as const;
    const savedAwards = !legacy
      ? known.filter((id) => {
          const listed = Array.isArray(r.earned) && r.earned.includes(id);
          const prior =
            Array.isArray(r.priorAwards) && r.priorAwards.includes(id);
          const logged =
            Array.isArray(r.awardLog) && r.awardLog.includes(receipt(id));
          if ([listed, prior, logged].filter(Boolean).length >= 2) return true;
          if (!original || r.awardLog !== undefined || !listed) return false;
          // Pre-receipt v2: old cumulative lists or a just-finished attempt.
          const lostAttempt = validQueue && queue.some((id) => !answers[id]);
          return (
            r.priorAwards === undefined ||
            (lostAttempt &&
              r.page === "finish" &&
              id === (review ? "retry" : "solo"))
          );
        })
      : undefined;
    const confirmed = savedAwards?.length
      ? {
          awardLog: savedAwards.map(receipt),
          priorAwards: savedAwards,
          earned: savedAwards,
        }
      : {};
    const activity = exam
      ? {
          credited: ids.filter(
            (id) => Array.isArray(r.credited) && r.credited.includes(id),
          ),
        }
      : {};
    const fallback: Progress = {
      ...initial,
      revision,
      ...confirmed,
      ...activity,
    };
    if (original)
      Object.assign(fallback, {
        original,
        answers: original,
        page: "finish",
        index: ids.length - 1,
      });
    if (!record(r.answers) || !validQueue) return fallback;
    // An empty object is expected at the start of a new attempt.
    if (
      original &&
      (!exam || review) &&
      Object.keys(r.answers).length !== Object.keys(answers).length
    )
      return fallback;
    const base: Progress = {
      ...initial,
      ...activity,
      answers,
      original,
      review,
      queue,
      revision,
    };
    if (original && Array.isArray(r.pending))
      base.pending = r.pending.filter((id) => ids.includes(id));
    if (savedAwards?.length) {
      base.awardLog = savedAwards.map(receipt);
      base.priorAwards = savedAwards;
      base.earned = savedAwards;
    }
    const missing = queue.findIndex((id) => !answers[id]);
    const cursor =
      typeof r.index === "number" &&
      Number.isInteger(r.index) &&
      r.index >= 0 &&
      r.index < queue.length
        ? r.index
        : -1;
    if (exam && !review && r.page === "finish" && missing !== -1) {
      // Never fill a damaged answer from the key or a previous attempt.
      return {
        ...base,
        page: "practice",
        index: missing,
        credited: credits({ ...base, page: "finish" }),
        answers: {},
        sheet: Object.fromEntries(
          Object.entries(answers).map(([id, a]) => [id, a.value]),
        ),
      };
    }
    if (exam && !review && r.page === "practice") {
      const sheet: Record<string, string> = {};
      if (record(r.sheet))
        for (const s of steps) {
          const v = r.sheet[s.id];
          if (typeof v === "string" && valid({ value: v, help: false }, s.main))
            sheet[s.id] = v;
        }
      return {
        ...base,
        answers: {},
        sheet,
        index: Math.max(cursor, 0),
        page: "practice",
      };
    }
    if (!review && !Object.keys(answers).length && r.page !== "practice")
      return {
        ...base,
        page: r.page === "intro" || original ? "intro" : "home",
      };
    if (
      missing === -1 &&
      (r.page !== "practice" || cursor !== queue.length - 1)
    )
      return { ...base, page: "finish", index: queue.length - 1 };
    // Only an unanswered step or feedback on the preceding answer can be active.
    const index =
      missing === -1
        ? queue.length - 1
        : cursor === missing - 1 && cursor >= 0 && r.page === "practice"
          ? cursor
          : missing;
    const id = queue[index],
      s = steps.find((s) => s.id === id)!;
    const a = answers[id];
    const extra =
      !!a &&
      !review &&
      !correct(a.value, s.main) &&
      r.extra === true &&
      cursor === index;
    const page =
      r.page === "clock" && s.main.time && !a && !review ? "clock" : "practice";
    return {
      ...base,
      index,
      page,
      extra,
      hint: cursor === index && r.hint === true,
    };
  }
  return { initial, results, restart, restore, pending, earned };
}
export const { initial, results, restart, restore, pending, earned } =
  makeEngine(firstSteps);
export function days(date = new Date()) {
  const local = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kamchatka",
  }).format(date);
  return Math.max(0, (Date.UTC(2027, 0, 20) - Date.parse(local)) / 86400000);
}
