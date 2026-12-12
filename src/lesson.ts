export const intro = {
  source: "Пособие, тема 1, с. 5–6 и DEV-01",
  title: "Как сказать, кто я и который час",
  heading: "Как представиться",
  articleHeading: "Когда нужны a и an?",
  timeHeading: "Половина восьмого",
  timeDetails: "Когда нужен at?",
  phrase: "I am a student.",
  translation: "Я студентка",
  parts: [
    ["I", "я"],
    [
      "am",
      "Связывает «я» и «студентка». По-русски мы опускаем «есть», а в английском нужен глагол.",
    ],
    [
      "a",
      "Говорим об одном человеке и называем его роль, поэтому перед student ставим a.",
    ],
    ["student", "студентка"],
  ],
  comparison: [
    "I am Anna. — Anna моё имя.",
    "I am a student. — student говорит, кто я.",
  ],
  grammar:
    "Местоимение заменяет имя или название. Вместо Anna можно сказать she — она. Глагол to be означает «быть». Когда говорим, кто мы или какие мы, он связывает части фразы. В настоящем времени выбираем am, is или are.",
  pronouns: [
    ["I", "я", "am", "I am Anna.", "Я Анна."],
    ["He", "он", "is", "He is a student.", "Он студент."],
    ["She", "она", "is", "She is at home.", "Она дома."],
    ["It", "оно, это", "is", "It is a book.", "Это книга."],
    ["We", "мы", "are", "We are students.", "Мы студенты."],
    ["You", "ты, вы", "are", "You are here.", "Ты здесь. / Вы здесь."],
    ["They", "они", "are", "They are friends.", "Они друзья."],
  ],
  articles:
    "В наших примерах мы называем роль или профессию одного человека. Можно сказать «один студент» или «один художник», поэтому здесь ставим a или an. Перед именем Anna его нет. Выбираем по первому звуку следующего слова. Перед согласным — a student, перед гласным — an artist. Во множественном числе — students, без a или an.",
  clock: ["It’s seven thirty.", "It’s half past seven."],
  time: "Seven — семь, half — половина, past — после. Прошло полчаса после семи. По-русски это «половина восьмого», потому что уже идёт восьмой час.",
  compareTime:
    "It is seven thirty. — Сейчас 7:30. Просто называем время. I get up at seven thirty. — Я встаю в 7:30. Здесь говорим, когда происходит действие, поэтому перед точным временем нужен at.",
  forms: ["I → am", "he / she / it → is", "we / you / they → are"],
};
export type Task = {
  instruction?: string;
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
const verbs = ["am", "is", "are"],
  articles = ["a", "an", "без артикля"],
  prep = ["at", "on", "to"];
function step(
  id: string,
  topic: string,
  hint: string,
  main: Task,
  extra: Task,
) {
  return {
    id,
    topic,
    hint,
    main: { ...main, id, source: "Авторское, DEV-01" },
    extra: {
      ...extra,
      id: id + "-extra",
      source: "Авторское, дополнительная практика",
    },
  };
}
export const steps = [
  step(
    "be",
    "Формы to be",
    "Сначала найди того, о ком идёт речь. " + intro.forms.join(", "),
    {
      prompt: "I ___ a student.",
      kind: "choice",
      errors: {
        is: "Форма is подходит к he, she и it. С I нужна форма am.",
        are: "Are подходит к we, you и they. С I нужна форма am.",
      },
      options: verbs,
      answer: "am",
      why: "После I ставим am. Получается I am a student — я студентка.",
    },
    {
      prompt: "I ___ at home.",
      kind: "choice",
      errors: {
        is: "Форма is подходит к he, she и it. С I нужна форма am.",
        are: "Are подходит к we, you и they. С I нужна форма am.",
      },
      options: verbs,
      answer: "am",
      why: "С I снова нужно am. I am at home — я дома.",
    },
  ),
  step(
    "article",
    "Артикли a и an",
    intro.articles,
    {
      prompt: "She is ___ student.",
      kind: "choice",
      errors: {
        an: "An ставим перед гласным звуком. В student слышим [s].",
        "без артикля":
          "Речь об одной студентке. Здесь перед названием роли нужен артикль.",
      },
      options: articles,
      answer: "a",
      why: "Student начинается с согласного звука [s], поэтому a student. Сравни с гласным в an artist.",
    },
    {
      prompt: "He is ___ artist.",
      kind: "choice",
      errors: {
        a: "A подошло бы перед student, но artist начинается с гласного звука.",
        "без артикля":
          "Называем профессию одного человека, поэтому здесь нужен артикль.",
      },
      options: articles,
      answer: "an",
      why: "Artist начинается с гласного звука. He is an artist — он художник.",
    },
  ),
  step(
    "order",
    "Порядок слов",
    "Сначала кто, затем форма to be, потом роль. С we и they используем are.",
    {
      prompt: "Мы студенты",
      kind: "order",
      options: ["students", "We", "are"],
      answer: "We are students",
      why: "We — мы, затем are. Студентов несколько, поэтому перед students нет a.",
    },
    {
      prompt: "Они учителя",
      kind: "order",
      options: ["teachers", "are", "They"],
      answer: "They are teachers",
      why: "После They ставим are. Teachers — множественное число, артикль a не нужен.",
    },
  ),
  step(
    "time",
    "Время на часах",
    "Длинная стрелка на шестёрке — прошло 30 минут. Короткая показывает, после какого часа.",
    {
      prompt: "Который час?",
      kind: "choice",
      errors: {
        "7:15": "Это четверть часа. Длинная стрелка была бы на тройке.",
        "8:30": "В 8:30 короткая стрелка уже между восемью и девятью.",
      },
      options: ["7:15", "7:30", "8:30"],
      answer: "7:30",
      time: 7,
      audio: "It’s half past seven.",
      repeat: "seven thirty",
      why: "Half — половина часа, past seven — после семи. Полчаса после семи — это 7:30.",
    },
    {
      prompt: "Который час?",
      kind: "choice",
      errors: {
        "8:15":
          "15 минут — это четверть часа. Здесь длинная стрелка на шестёрке.",
        "9:30": "В 9:30 короткая стрелка уже прошла девятку.",
      },
      options: ["8:15", "8:30", "9:30"],
      answer: "8:30",
      time: 8,
      audio: "It’s half past eight.",
      repeat: "eight thirty",
      why: "Half past eight — полчаса после восьми, то есть 8:30.",
    },
  ),
  step(
    "at",
    "Предлог времени",
    "Для точного времени выбирай at, для дня — on, для направления — to.",
    {
      prompt: "I get up ___ seven thirty.",
      kind: "choice",
      errors: {
        on: "On подходит для дня, например on Monday. Здесь назван час.",
        to: "To указывает направление в go to school. Здесь отвечаем на вопрос «когда?».",
      },
      options: prep,
      answer: "at",
      why: "Встаю в 7:30 — at seven thirty. Для дня говорим on Monday, для направления — to school.",
    },
    {
      prompt: "We meet ___ nine.",
      kind: "choice",
      errors: {
        on: "On подходит для дня, например on Monday. Здесь назван час.",
        to: "To указывает направление в go to school. Здесь отвечаем на вопрос «когда?».",
      },
      options: prep,
      answer: "at",
      why: "Встречаемся в девять. Это точное время, поэтому at nine.",
    },
  ),
  step(
    "it",
    "It is",
    "Когда называем время, начинаем с It. " + intro.forms.join(", "),
    {
      prompt: "It ___ seven thirty.",
      kind: "input",
      label: "Глагол",
      placeholder: "Глагол",
      instruction: "Введи только глагол",
      answer: "is",
      why: "С it используем is. It is seven thirty — сейчас 7:30.",
    },
    {
      prompt: "It ___ ten o’clock.",
      kind: "input",
      label: "Глагол",
      placeholder: "Глагол",
      instruction: "Введи только глагол",
      answer: "is",
      why: "Час изменился, но с it по-прежнему нужен is. Сейчас десять.",
    },
  ),
];

export function inputProps(task: Extract<Task, { kind: "input" }>) {
  return {
    "aria-label": task.label ?? "Ответ",
    placeholder: task.placeholder ?? task.label ?? "Ответ",
  };
}
