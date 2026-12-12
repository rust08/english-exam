import type { Task, Lesson, Step } from "./types.ts";
const theory = "Авторское · тема 1, с. 5–6 и The verb To Be";
function pair(
  topic: string,
  hint: string,
  source: string,
  main: Task,
  extra: Task,
) {
  return { topic, hint, source, main, extra };
}
function choice(
  prompt: string,
  answer: string,
  translation: string,
  why: string,
): Task {
  return {
    kind: "choice",
    prompt,
    answer,
    translation,
    why,
    instruction: "Выбери форму to be",
    options: ["am", "is", "are"],
    errors: {
      am: "Am сочетается с I.",
      is: "Is подходит для he, she, it и одного имени.",
      are: "Are подходит для we, you, they и нескольких людей.",
    },
  };
}
function order(
  prompt: string,
  words: string,
  answer: string,
  why: string,
): Task {
  return {
    kind: "order",
    instruction: "Собери фразу по-английски",
    prompt,
    translation: prompt,
    options: words.split(" "),
    answer,
    why,
  };
}
function write(
  prompt: string,
  variants: string,
  translation: string,
  why: string,
  instruction: string,
  format?: Task["format"],
): Task {
  const [answer, ...alternatives] = variants.split("|");
  return {
    kind: "input",
    format,
    prompt,
    answer,
    alternatives,
    translation,
    why,
    instruction,
    label: format ? "Предложение" : "Ответ",
    placeholder: "Напиши по-английски",
  };
}
const fix = (p: string, a: string, t: string, w: string) =>
  write(p, a, t, w, "Исправь ошибку. Напиши всё предложение.", "correction");
const translate = (p: string, a: string, w: string, clue: string) =>
  write(p, a, p, w, "Переведи целиком. " + clue, "translation");
const forms = "Авторское · с. 1, упр. 1 и с. 6";
const neg = "Авторское · с. 2, упр. 5 и с. 6";
const question = "Авторское · с. 3, упр. 6 и с. 6";
const tr = "Авторское · с. 4, упр. 8 и с. 6";
const review = "Авторское · DEV-01 и DEV-03";
function time(hour: string, n: number, ru: string, action = false): Task {
  const forms = ["half past " + hour, hour + " thirty", n + ":30"];
  const answers = (action ? ["I get up at "] : ["It is ", "It's "]).flatMap(
    (prefix) => forms.map((v) => prefix + v),
  );
  return {
    ...translate(
      ru,
      answers.join("|"),
      action
        ? "Get up — вставать. Перед точным временем действия ставим at."
        : "Идёт " +
            (n === 8 ? "девятый" : "седьмой") +
            " час. После " +
            (n === 8 ? "восьми" : "шести") +
            " прошло полчаса, поэтому говорим half past " +
            hour +
            ".",
      action ? "Начни с I get up." : "Назови время через It is или It’s.",
    ),
    clockTarget: hour,
    action,
  };
}
const data = [
  pair(
    "I и am",
    "С I выбираем am.",
    forms,
    choice("I ___ in class.", "am", "Я на занятии.", "Говорю о себе — I am."),
    choice("I ___ tired.", "am", "Я устала.", "Перед tired после I ставим am."),
  ),
  pair(
    "Одно имя",
    "Имя одного человека можно заменить he или she.",
    forms,
    choice(
      "Anna ___ at home.",
      "is",
      "Анна дома.",
      "Anna — один человек, как she.",
    ),
    choice("Max ___ here.", "is", "Макс здесь.", "Max можно заменить на he."),
  ),
  pair(
    "Имя и я",
    "Если я вместе с кем-то, получается we.",
    forms,
    choice(
      "Anna and I ___ at home.",
      "are",
      "Мы с Анной дома.",
      "Anna is at home, но Anna and I — уже двое, поэтому are.",
    ),
    choice(
      "Leo and I ___ friends.",
      "are",
      "Мы с Лео друзья.",
      "Leo and I означает we.",
    ),
  ),
  pair(
    "You и are",
    "You означает «ты» или «вы». Форма одинаковая.",
    forms,
    choice(
      "You ___ early.",
      "are",
      "Ты пришла рано.",
      "Даже с одним собеседником говорим you are.",
    ),
    choice(
      "You ___ right.",
      "are",
      "Ты права.",
      "После you всегда are в настоящем времени.",
    ),
  ),
  pair(
    "Порядок слов",
    "Сначала кто, потом to be, потом где.",
    theory,
    order(
      "Мы дома.",
      "home We at are",
      "We are at home",
      "We требует are. At home — дома.",
    ),
    order(
      "Они в школе.",
      "school at They are",
      "They are at school",
      "После they идёт are.",
    ),
  ),
  pair(
    "Отрицание",
    "Not ставим после to be.",
    neg,
    order(
      "Она не готова.",
      "ready not She is",
      "She is not ready",
      "She is ready → She is not ready.",
    ),
    order(
      "Он не занят.",
      "busy is He not",
      "He is not busy",
      "Not идёт сразу за is.",
    ),
  ),
  pair(
    "Общий вопрос",
    "Вынеси форму to be перед подлежащим.",
    question,
    order(
      "Ты дома?",
      "home? Are at you",
      "Are you at home?",
      "Are уже выполняет работу глагола, do не нужен.",
    ),
    order(
      "Она здесь?",
      "here? she Is",
      "Is she here?",
      "Is переносим перед she.",
    ),
  ),
  pair(
    "Две части фразы",
    "Собери две части с and. В каждой нужен свой глагол.",
    theory,
    order(
      "Анна дома, а Макс здесь.",
      "is here Anna and is at Max home",
      "Anna is at home and Max is here",
      "После каждого имени ставим is.",
    ),
    order(
      "Лев здесь, а Ева дома.",
      "is Eva home Leo at and is here",
      "Leo is here and Eva is at home",
      "Обе части имеют своё is.",
    ),
  ),
  pair(
    "Пропущенный глагол",
    "Для нескольких людей подходит форма как у they.",
    forms,
    write(
      "My friends ___ here.",
      "are",
      "Мои друзья здесь.",
      "Friends — несколько друзей.",
      "Введи одно слово.",
    ),
    write(
      "The books ___ here.",
      "are",
      "Книги здесь.",
      "Books можно заменить на they.",
      "Введи одно слово.",
    ),
  ),
  pair(
    "Отрицательная форма",
    "Добавь not к нужной форме. Можно сократить.",
    neg,
    write(
      "She ___ at home.",
      "is not|isn't",
      "Её нет дома.",
      "Is not сокращается до isn’t.",
      "Введи отрицательную форму to be.",
    ),
    write(
      "They ___ ready.",
      "are not|aren't",
      "Они не готовы.",
      "Are not сокращается до aren’t.",
      "Введи отрицательную форму to be.",
    ),
  ),
  pair(
    "Вопрос целиком",
    "Поменяй местами подлежащее и глагол.",
    question,
    write(
      "He is busy.",
      "Is he busy?|Is he busy",
      "Он занят?",
      "В вопросе is стоит перед he.",
      "Сделай вопрос из утверждения.",
    ),
    write(
      "They are here.",
      "Are they here?|Are they here",
      "Они здесь?",
      "Are ставим перед they.",
      "Сделай вопрос из утверждения.",
    ),
  ),
  pair(
    "Краткий ответ",
    "Ответь от себя. В конце утвердительного ответа глагол звучит полностью.",
    question,
    write(
      "Are you ready?",
      "Yes, I am|Yes I am",
      "Ты готова? — Да.",
      "Yes, I am. На I’m ответ закончить нельзя, после сокращения нужно продолжение.",
      "Ответь кратко «да» от своего лица.",
    ),
    write(
      "Is she busy?",
      "Yes, she is|Yes she is",
      "Она занята? — Да.",
      "В конце краткого ответа нужно полное is.",
      "Ответь кратко «да» с she.",
    ),
  ),
  pair(
    "Исправляем согласование",
    "Проверь, кто выполняет роль подлежащего.",
    theory,
    fix(
      "He are at home.",
      "He is at home|He's at home",
      "Он дома.",
      "He требует is.",
    ),
    fix(
      "We is ready.",
      "We are ready|We're ready",
      "Мы готовы.",
      "С we нужна форма are.",
    ),
  ),
  pair(
    "Вопрос без do",
    "Для вопроса с to be достаточно переставить глагол.",
    question,
    fix(
      "Do you are busy?",
      "Are you busy?|Are you busy",
      "Ты занята?",
      "Убери do и поставь are перед you.",
    ),
    fix(
      "Does she is ready?",
      "Is she ready?|Is she ready",
      "Она готова?",
      "Does здесь лишнее. Начни с is.",
    ),
  ),
  pair(
    "Перевод отрицания",
    "Not следует сразу после am, is или are.",
    tr,
    translate(
      "Я не дома.",
      "I am not at home|I'm not at home|I am not home|I'm not home",
      "После I am идёт not. At home означает «дома».",
      "Используй home и to be.",
    ),
    translate(
      "Она не здесь.",
      "She is not here|She's not here|She isn't here",
      "Отрицаем is с помощью not.",
      "Используй here и to be.",
    ),
  ),
  pair(
    "Вопрос о месте",
    "После Where поставь форму to be.",
    tr,
    translate(
      "Где они?",
      "Where are they?|Where are they",
      "They требует are, в вопросе оно идёт перед they.",
      "Начни с Where.",
    ),
    translate(
      "Где Анна?",
      "Where is Anna?|Where is Anna|Where's Anna?|Where's Anna",
      "Anna — один человек, выбираем is.",
      "Используй Where и Anna.",
    ),
  ),
  pair(
    "Артикль и звук й",
    "Слушай первый звук, а не букву.",
    review,
    write(
      "It is ___ university.",
      "a",
      "Это университет.",
      "University начинается со звука [j], как «й», поэтому a.",
      "Введи неопределённый артикль.",
    ),
    write(
      "It is ___ uniform.",
      "a",
      "Это форма.",
      "В начале uniform слышен согласный [j].",
      "Введи неопределённый артикль.",
    ),
  ),
  pair(
    "Немая h",
    "Если h не слышно, учитывай следующий звук.",
    review,
    write(
      "It takes ___ hour.",
      "an",
      "Это занимает час.",
      "В hour буква h не читается. Первый звук гласный.",
      "Введи неопределённый артикль.",
    ),
    write(
      "He is ___ honest man.",
      "an",
      "Он честный человек.",
      "В honest начальная h не произносится.",
      "Введи неопределённый артикль.",
    ),
  ),
  pair(
    "Который час",
    "Half past — половина часа после названного часа.",
    review,
    time("eight", 8, "Сейчас половина девятого."),
    time("six", 6, "Сейчас половина седьмого."),
  ),
  pair(
    "Время действия",
    "Когда говоришь, во сколько что-то делаешь, перед временем нужен предлог.",
    review,
    time("eight", 8, "Я встаю в 8:30.", true),
    time("six", 6, "Я встаю в 6:30.", true),
  ),
];
const steps: Step[] = data.map(({ source, topic, hint, main, extra }, i) => {
  const id = "be02-" + String(i + 1).padStart(2, "0");
  return {
    id,
    topic,
    hint,
    level: 1 + Math.floor(i / 4),
    main: { ...main, id, source },
    extra: { ...extra, id: id + "-extra", source },
  };
});
export const practice: Lesson = {
  id: "lesson-02",
  storage: "kamchatka.lesson2.v2",
  minutes: 25,
  note: "to-be",
  steps,
  blocks: [
    "Выбираем форму",
    "She is ready → She is not ready → Is she ready? Для вопроса меняем порядок слов. Do не нужен.",
    "Пишем без вариантов",
    "Исправляем и переводим",
    "Повторяем артикли и время",
  ],
  intro: {
    title: "To Be. Как сказать, где я, и задать вопрос",
    heading: "Как сказать, где я",
    source: theory,
    phrase: "Anna is at home.",
    translation: "Анна дома.",
    parts: [
      ["Anna", "Один человек — как she. Выбираем is."],
      ["at home", "Дома. Запомни эти слова вместе."],
      ["and I", "Anna and I — мы с Анной. Теперь людей двое, поэтому are."],
    ],
    grammar:
      "Anna is at home. — Анна дома. Anna and I are at home. — Мы с Анной дома.",
    forms: ["I → am", "he / she / it → is", "we / you / they → are"],
  },
};
