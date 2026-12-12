import { intro } from "./lesson.ts";
type Block = {
  title: string;
  rule: string;
  examples?: string[][];
  table?: string[][];
};
type Note = {
  id: string;
  title: string;
  subtitle: string;
  sources: string[];
  blocks: Block[];
};
export const notes: Note[] = [
  {
    id: "to-be",
    title: "Глагол To Be — настоящее время",
    subtitle: "Как сказать, кто мы, где мы и как себя чувствуем",
    sources: [
      "Пособие КамчатГТУ · тема 1, с. 5–6",
      "Дополнительная теория · The verb To Be",
      "Авторские пояснения, примеры, краткие ответы, артикли и памятка",
    ],
    blocks: [
      {
        title: "Зачем нужен to be",
        rule: "To be — «быть», «являться», «находиться». По-русски говорим «Я дома». В английской фразе между «я» и «дома» нужен глагол. В настоящем времени у to be три формы.",
        examples: [
          ["I am at home.", "Я дома."],
          ["We are students.", "Мы студенты."],
          ["She is ready.", "Она готова."],
        ],
      },
      {
        title: "Выбираем форму",
        rule: "Местоимение заменяет имя или название. Anna → she, Anna and I → we. Сначала найди, о ком речь.",
        table: [
          ["Кто", "Перевод", "Форма", "Кратко"],
          ...intro.pronouns.map(([en, ru, v], i) => [
            en,
            ru,
            v,
            ["I’m", "He’s", "She’s", "It’s", "We’re", "You’re", "They’re"][i],
          ]),
        ],
      },
      {
        title: "Утверждение",
        rule: "Кто + am / is / are + продолжение. Вместо местоимения можно назвать имя.",
        examples: [
          ["Anna is a student.", "Анна — студентка."],
          ["They’re happy.", "Они счастливы."],
        ],
      },
      {
        title: "Отрицание",
        rule: "Поставь not сразу после глагола. Сокращай is not до isn’t, are not до aren’t. Для I am not используй I’m not.",
        examples: [
          ["I’m not tired.", "Я не устала."],
          ["He isn’t late.", "Он не опаздывает."],
          ["We aren’t at home.", "Мы не дома."],
        ],
      },
      {
        title: "Вопрос",
        rule: "Перенеси am, is или are перед тем, о ком спрашиваешь. Do и does здесь не нужны. Если есть вопросительное слово, оно стоит первым.",
        examples: [
          ["Is Anna at home?", "Анна дома?"],
          ["Are you ready?", "Ты готова?"],
          ["Where are they?", "Где они?"],
        ],
      },
      {
        title: "Краткие ответы",
        rule: "В ответе на вопрос «да или нет» повтори форму to be с подходящим местоимением. После Yes в конце короткого ответа форму оставляй полной.",
        examples: [
          ["Are you ready? — Yes, I am.", "Ты готова? — Да."],
          ["Is he here? — No, he isn’t.", "Он здесь? — Нет."],
          ["Are they students? — Yes, they are.", "Они студенты? — Да."],
        ],
      },
      {
        title: "Почему a student и an artist?",
        rule: "Исчисляемое существительное называет то, что можно посчитать. Например, a cat — two cats (кот — два кота), a book — two books (книга — две книги). Когда называем роль одного человека, перед таким словом ставим a или an. Важен первый звук следующего слова, а не буква. Перед согласным звуком — a, перед гласным — an.",
        examples: [
          ["She is an artist.", "Она художница. Первый звук гласный."],
          ["It is a university.", "Это университет. В начале слышится «й»."],
          ["It is an hour.", "Это один час. Буква h не произносится."],
          [
            "We are students.",
            "Мы студенты. Во множественном числе a и an не нужны.",
          ],
        ],
      },
      {
        title: "Типичные ошибки",
        rule: "Сверь подлежащее с глаголом и проверь порядок слов.",
        examples: [
          ["I student → I am a student.", "Я студентка. Нужны am и артикль a."],
          ["She are ready → She is ready.", "Она готова. С she выбираем is."],
          [
            "Do you are tired? → Are you tired?",
            "Ты устала? Поставь are в начало.",
          ],
        ],
      },
      {
        title: "Памятка",
        rule: "I → am · he, she, it → is · we, you, they → are. Для отрицания добавь not. Для вопроса вынеси глагол вперёд.",
      },
    ],
  },
];
