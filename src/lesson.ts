export const intro = {
  source: "Пособие, тема 1, с. 5–6 и DEV-01",
  title: "Как сказать, кто я и который час",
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
  forms: ["I → am", "he / she / it → is", "we / you / they → are"],
};
export type Task = {
  prompt: string;
  options: string[];
  answer: string;
  why: string;
  time?: number;
  audio?: string;
  repeat?: string;
};
const verbs = ["am", "is", "are"],
  articles = ["a", "an", "без артикля"],
  prep = ["at", "on", "to"];
function step(topic: string, hint: string, main: Task, extra: Task) {
  return {
    topic,
    hint,
    main: { ...main, source: "Авторское, DEV-01" },
    extra: { ...extra, source: "Авторское, дополнительная практика" },
  };
}
export const steps = [
  step(
    "Формы to be",
    "Сначала найди того, о ком идёт речь. " + intro.forms.join(", "),
    {
      prompt: "I ___ a student.",
      options: verbs,
      answer: "am",
      why: "После I ставим am. Получается I am a student — я студентка.",
    },
    {
      prompt: "I ___ at home.",
      options: verbs,
      answer: "am",
      why: "С I снова нужно am. I am at home — я дома.",
    },
  ),
  step(
    "Артикли a и an",
    "Слушай первый звук следующего слова. Перед согласным ставим a, перед гласным — an.",
    {
      prompt: "She is ___ student.",
      options: articles,
      answer: "a",
      why: "Student начинается с согласного звука [s], поэтому a student. Сравни с гласным в an artist.",
    },
    {
      prompt: "He is ___ artist.",
      options: articles,
      answer: "an",
      why: "Artist начинается с гласного звука. He is an artist — он художник.",
    },
  ),
  step(
    "Порядок слов",
    "Сначала кто, затем форма to be, потом роль. С we и they используем are.",
    {
      prompt: "Мы студенты",
      options: ["students", "We", "are"],
      answer: "We are students",
      why: "We — мы, затем are. Студентов несколько, поэтому перед students нет a.",
    },
    {
      prompt: "Они учителя",
      options: ["teachers", "are", "They"],
      answer: "They are teachers",
      why: "После They ставим are. Teachers — множественное число, артикль a не нужен.",
    },
  ),
  step(
    "Время на часах",
    "Длинная стрелка на шестёрке — прошло 30 минут. Короткая показывает, после какого часа.",
    {
      prompt: "Который час?",
      options: ["7:15", "7:30", "8:30"],
      answer: "7:30",
      time: 7,
      audio: "It’s half past seven.",
      repeat: "seven thirty",
      why: "Half — половина часа, past seven — после семи. Полчаса после семи — это 7:30.",
    },
    {
      prompt: "Который час?",
      options: ["8:15", "8:30", "9:30"],
      answer: "8:30",
      time: 8,
      audio: "It’s half past eight.",
      repeat: "eight thirty",
      why: "Half past eight — полчаса после восьми, то есть 8:30.",
    },
  ),
  step(
    "Предлог времени",
    "Для точного времени выбирай at, для дня — on, для направления — to.",
    {
      prompt: "I get up ___ seven thirty.",
      options: prep,
      answer: "at",
      why: "Встаю в 7:30 — at seven thirty. Для дня говорим on Monday, для направления — to school.",
    },
    {
      prompt: "We meet ___ nine.",
      options: prep,
      answer: "at",
      why: "Встречаемся в девять. Это точное время, поэтому at nine.",
    },
  ),
  step(
    "It is",
    "Когда называем время, начинаем с It. " + intro.forms.join(", "),
    {
      prompt: "It ___ seven thirty.",
      options: [],
      answer: "is",
      why: "С it используем is. It is seven thirty — сейчас 7:30.",
    },
    {
      prompt: "It ___ ten o’clock.",
      options: [],
      answer: "is",
      why: "Час изменился, но с it по-прежнему нужен is. Сейчас десять.",
    },
  ),
];
