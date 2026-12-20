import { week } from "./week.ts";
import { topics, tests, exam } from "./release.ts";
import { intro, steps } from "./lesson.ts";
import { makeEngine } from "./progress.ts";

import type { Lesson } from "./types.ts";
export type { Lesson } from "./types.ts";
import { practice } from "./practice.ts";
export const lessons: Lesson[] = [
  {
    id: "lesson-01",
    storage: "kamchatka.lesson1.v2",
    legacy: "kamchatka.lesson1.v1",
    minutes: 10,
    note: "to-be",
    intro,
    steps,
  },
  practice,
  ...week,
  ...topics,
  ...tests,
  exam,
];
export const engines = Object.fromEntries(
  lessons.map((l) => [l.id, makeEngine(l.steps, l.exam)]),
);

function unit(
  id: string,
  title: string,
  description: string,
  pages: string,
  lessonIds: string[] = [],
  contentComplete: boolean = false,
) {
  return {
    id,
    contentComplete,
    title,
    description,
    source: "Пособие · с. " + pages,
    lessonIds,
  };
}
export const course = [
  unit(
    "be",
    "The Verb To Be",
    "Представиться, рассказать о себе и задать собеседнику вопрос.",
    "1–7",
    ["lesson-01", "lesson-02", "lesson-03"],
  ),
  unit(
    "there",
    "There is / There are",
    "Описать комнату, назвать предметы и прочитать A Busy Day.",
    "8–9, 12–19",
    ["lesson-04"],
  ),
  unit(
    "friend",
    "My Friend",
    "Описать друга и ответить на вопросы о нём.",
    "22–29",
    ["lesson-05"],
  ),
  unit(
    "present",
    "Present Simple",
    "Рассказать о привычках и разобраться с окончанием -s.",
    "30–44",
    ["lesson-06"],
  ),
  unit(
    "day",
    "My Working Day",
    "Прочитать текст и составить рассказ о своём дне.",
    "45–46",
    ["lesson-07"],
  ),
  unit(
    "past",
    "Past Simple",
    "Рассказать о вчерашнем дне и потренировать формы глаголов.",
    "47–57",
    ["lesson-08"],
  ),
  unit(
    "university",
    "Kamchatka State Technical University",
    "Прочитать текст о КамчатГТУ и подготовить ответы.",
    "58–60",
    ["lesson-09"],
  ),
  unit(
    "modal",
    "Modal Verbs",
    "Сказать, что можно, нужно и стоит сделать, с can, must и should.",
    "61–70",
    ["lesson-10"],
  ),
  unit(
    "profession",
    "Choosing a Profession",
    "Разобрать текст о выборе профессии и подготовить пересказ.",
    "92–93",
    ["lesson-11"],
  ),
  unit(
    "tests",
    "Контрольные тесты",
    "Проверить грамматику на пяти тестах и разобрать трудные места.",
    "71–91",
    tests.map((t) => t.id),
  ),
  unit(
    "final",
    "Итоговая подготовка",
    "Перевести 3–4 ситуации со словарём или пройти тест по грамматике.",
    "94–97",
    ["lesson-17"],
  ),
];
