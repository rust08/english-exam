export type Reading = { text: string; meaning: string; vocabulary: string };
export type Task = {
  reading?: Reading;
  hint?: string;
  shortAnswer?: boolean;
  instruction?: string;
  alternatives?: string[];
  translation?: string;
  format?: "correction" | "translation";
  clockTarget?: string;
  action?: boolean;
  prompt: string;

  answer: string;
  why: string;
  time?: number;
  audio?: string;
  repeat?: string;
} & (
  | { kind: "choice"; options: string[]; errors: Record<string, string> }
  | { kind: "order"; options: string[] }
  | { kind: "input"; label?: string; placeholder?: string }
);

type Item = Task & { id: string; source: string };
export type Step = {
  id: string;
  topic: string;
  hint: string;
  note?: string;
  level?: number;
  main: Item;
  extra: Item;
};
export interface Lesson {
  id: string;
  storage: string;
  legacy?: string;
  note: string;
  exam?: boolean;
  second?: Lesson["oral"];
  oral?: { plan: string; sample: string[]; check: string };
  minutes: number;
  steps: Step[];
  blocks?: string[];
  intro: {
    title: string;
    ruleLabel?: string;
    heading: string;
    source: string;
    phrase: string;
    translation: string;
    parts: string[][];
    grammar: string;
    pronouns?: string[][];
    comparison?: string[];
    forms?: string[];
    articles?: string;
    articleHeading?: string;
    clock?: string[];
    timeHeading?: string;
    time?: string;
    timeDetails?: string;
    compareTime?: string;
  };
}
