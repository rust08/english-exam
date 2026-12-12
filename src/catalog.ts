import { intro, steps } from "./lesson.ts";
import { makeEngine } from "./progress.ts";

export interface Lesson {
  id: string;
  storage: string;
  legacy?: string;
  note: string;
  minutes: number;
  intro: Pick<
    typeof intro,
    | "title"
    | "source"
    | "heading"
    | "phrase"
    | "translation"
    | "parts"
    | "grammar"
  > &
    Partial<typeof intro>;
  steps: typeof steps;
}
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
];
export const engines = Object.fromEntries(
  lessons.map((l) => [l.id, makeEngine(l.steps)]),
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
    ["lesson-01"],
  ),
  unit(
    "there",
    "There is / There are",
    "Описать комнату, назвать предметы и прочитать A Busy Day.",
    "8–9, 12–19",
  ),
  unit(
    "friend",
    "My Friend",
    "Описать друга и ответить на вопросы о нём.",
    "22–29",
  ),
  unit(
    "present",
    "Present Simple",
    "Рассказать о привычках и разобраться с окончанием -s.",
    "30–44",
  ),
  unit(
    "day",
    "My Working Day",
    "Прочитать текст и составить рассказ о своём дне.",
    "45–46",
  ),
  unit(
    "past",
    "Past Simple",
    "Рассказать о вчерашнем дне и потренировать формы глаголов.",
    "47–57",
  ),
  unit(
    "university",
    "Kamchatka State Technical University",
    "Прочитать текст о КамчатГТУ и подготовить ответы.",
    "58–60",
  ),
  unit(
    "modal",
    "Modal Verbs",
    "Сказать, что можно, нужно и стоит сделать, с can, must и should.",
    "61–70",
  ),
  unit(
    "profession",
    "Choosing a Profession",
    "Разобрать текст о выборе профессии и подготовить пересказ.",
    "92–93",
  ),
  unit(
    "tests",
    "Контрольные тесты",
    "Проверить грамматику на пяти тестах и разобрать трудные места.",
    "71–91",
  ),
  unit(
    "final",
    "Итоговая подготовка",
    "Пройти итоговый тест и повторить темы, где ещё нужна опора.",
    "94–97",
  ),
];
