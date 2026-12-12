import { steps } from "./lesson.ts";
export type Attempt = { value: string; help: boolean };
export type Progress = {
  page: "home" | "intro" | "practice" | "finish";
  index: number;
  extra: boolean;
  answers: Record<string, Attempt>;
  hint: boolean;
};
export const initial: Progress = {
  page: "home",
  index: 0,
  extra: false,
  answers: {},
  hint: false,
};
export function correct(value: string, answer: string) {
  return value.trim().toLowerCase() === answer.toLowerCase();
}
export function results(p: Progress) {
  const done = steps.filter((_, i) => p.answers[i]);
  const missed = done.filter(
    ({ main }, i) => !correct(p.answers[i].value, main.answer),
  );
  const helped = done.filter((s, i) => missed.includes(s) || p.answers[i].help);
  return {
    points: done.length,
    badge: done.length === steps.length,
    missed,
    helped,
    alone: done.filter((s) => !helped.includes(s)),
  };
}
export function days(date = new Date()) {
  const local = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kamchatka",
  }).format(date);
  return Math.max(0, (Date.UTC(2027, 0, 20) - Date.parse(local)) / 86400000);
}
