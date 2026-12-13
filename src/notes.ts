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
      {
        title: "О себе и знакомых предметах",
        rule: "Одна роль — a или an. Когда говорим о группе в целом, артикля нет. Если предмет уже знаком собеседнику, используем the.",
        examples: [
          ["I am a student. We are students.", "Я студентка. Мы студенты."],
          [
            "I have a cat. The cat is grey.",
            "У меня есть кот. Этот кот серый.",
          ],
          [
            "Where are you from? I’m from Kamchatka.",
            "Откуда ты? Я с Камчатки.",
          ],
          [
            "It’s half past nine. I start work at half past nine.",
            "Сейчас половина десятого. Я начинаю работу в половине десятого.",
          ],
        ],
      },
    ],
  },
  {
    id: "there",
    title: "There is / There are",
    subtitle: "Что где находится · A Busy Day",
    sources: ["Пособие · с. 8–9, 12–19", "Авторская адаптация"],
    blocks: [
      {
        title: "Что есть в комнате",
        rule: "Сначала скажи, что есть, затем где. Один предмет — is. Несколько — are.",
        examples: [
          ["There is a desk in the room.", "В комнате есть стол."],
          ["There are two chairs.", "Есть два стула."],
        ],
      },
      {
        title: "Вопрос и отрицание",
        rule: "Перенеси глагол перед there для вопроса. Для отрицания после is или are поставь not.",
        examples: [
          ["Is there a sofa? No, there isn’t.", "Есть диван? Нет."],
          [
            "Are there any books? There aren’t any books.",
            "Есть книги? Книг нет.",
          ],
        ],
      },
      {
        title: "Место",
        rule: "In — внутри пространства. On — на поверхности. At — у точки встречи.",
        examples: [
          [
            "in the hall · on the wall · at the door",
            "в холле · на стене · у двери",
          ],
        ],
      },
      {
        title: "A Busy Day",
        rule: "Сначала найди предмет, затем его признак и место.",
        examples: [
          ["There is a green sofa in the hall.", "В холле зелёный диван."],
          ["There are letters on the table.", "На столе письма."],
        ],
      },
    ],
  },
  {
    id: "friend",
    title: "My Friend",
    subtitle: "Как рассказать о друге",
    sources: ["Пособие · с. 22–29", "Авторская адаптация"],
    blocks: [
      {
        title: "Знакомство",
        rule: "His — его, her — её. После my, his и her перед существительным артикль не нужен.",
        examples: [
          ["His name is Michael.", "Его зовут Майкл."],
          ["She is my friend.", "Она моя подруга."],
        ],
      },
      {
        title: "Характер",
        rule: "What is he like? — Какой он? Назови качество после is.",
        examples: [
          ["kind · honest · modest", "добрый · честный · скромный"],
          ["friendly · responsible", "дружелюбный · ответственный"],
          ["He is ready to help.", "Он готов помочь."],
        ],
      },
      {
        title: "Вместе",
        rule: "Что вы делаете вместе? Как часто? Often — часто, sometimes — иногда.",
        examples: [
          ["We often listen to music.", "Мы часто слушаем музыку."],
          ["We sometimes visit museums.", "Мы иногда ходим в музеи."],
        ],
      },
      {
        title: "Что ты ценишь",
        rule: "После respect назови человека, а после for — причину.",
        examples: [
          [
            "I respect him for his fairness.",
            "Я уважаю его за справедливость.",
          ],
          ["I miss her.", "Я скучаю по ней."],
        ],
      },
    ],
  },
  {
    id: "present",
    title: "Present Simple",
    subtitle: "Привычки, вопросы и отрицания",
    sources: ["Пособие · с. 30–44", "Авторская адаптация"],
    blocks: [
      {
        title: "Что происходит регулярно",
        rule: "Every day — каждый день. С I, we, you, they оставь глагол без окончания. С he, she, it в утверждении прибавь -s.",
        examples: [
          ["I read. She reads.", "Я читаю. Она читает."],
          ["It rains.", "Идёт дождь."],
        ],
      },
      {
        title: "Как выбрать окончание",
        rule: "После ch, sh, ss, x добавь -es. После согласной замени y на ies. После гласной y остаётся.",
        examples: [
          ["watch → watches · wash → washes", "смотреть · мыть"],
          ["study → studies · play → plays", "учиться · играть"],
        ],
      },
      {
        title: "Do и does",
        rule: "В вопросах и отрицаниях с he, she, it используй does. В остальных случаях — do. Основной глагол теряет окончание.",
        examples: [
          [
            "Does she work? She doesn’t work.",
            "Она работает? Она не работает.",
          ],
          ["Do they read? They don’t read.", "Они читают? Они не читают."],
        ],
      },
      {
        title: "Если уже есть to be",
        rule: "Busy — качество. Глагол is сам выходит вперёд. Do не требуется.",
        examples: [
          ["Is she busy? She isn’t busy.", "Она занята? Она не занята."],
        ],
      },
    ],
  },
  {
    id: "day",
    title: "My Working Day",
    subtitle: "Время, дорога и рассказ о дне",
    sources: ["Пособие · с. 45–46", "Авторская адаптация"],
    blocks: [
      {
        title: "Утро",
        rule: "Назови действие, затем время с at.",
        examples: [
          ["I get up at seven.", "Я встаю в семь."],
          [
            "I have breakfast at a quarter to eight.",
            "Я завтракаю без четверти восемь.",
          ],
        ],
      },
      {
        title: "Который час",
        rule: "Past — сколько прошло после часа. To — сколько осталось до следующего часа. A quarter — 15 минут.",
        examples: [
          ["a quarter past eight · a quarter to eight", "8:15 · 7:45"],
          ["half past seven", "7:30"],
        ],
      },
      {
        title: "Дорога",
        rule: "To указывает направление. Перед home после go и walk предлог не ставим.",
        examples: [
          ["I go to the institute by bus.", "Я еду в институт на автобусе."],
          ["I walk home.", "Я иду домой пешком."],
        ],
      },
      {
        title: "Вечер",
        rule: "For показывает длительность действия. Составь рассказ от подъёма до сна.",
        examples: [
          [
            "I study English for half an hour.",
            "Я занимаюсь английским полчаса.",
          ],
          ["I go to bed at eleven.", "Я ложусь в одиннадцать."],
        ],
      },
    ],
  },
];

function addNote(
  id: string,
  title: string,
  subtitle: string,
  pages: string,
  sections: [string, string, string, string][],
) {
  notes.push({
    id,
    title,
    subtitle,
    sources: ["Пособие · с. " + pages, "Авторская адаптация"],
    blocks: sections.map(([title, rule, en, ru]) => ({
      title,
      rule,
      examples: [[en, ru]],
    })),
  });
}
addNote("past", "Past Simple", "Как говорить о прошлом", "47–57", [
  [
    "Состояние",
    "I, he, she, it → was. We, you, they → were. В вопросе поменяй местами глагол и подлежащее.",
    "Were you busy? I wasn’t busy.",
    "Ты была занята? Я не была занята.",
  ],
  [
    "Действие",
    "Добавь -ed. После согласной y переходит в i. Неправильные формы запоминай парами.",
    "work → worked · study → studied · go → went · see → saw · have → had · write → wrote",
    "работать · учиться · идти · видеть · иметь · писать",
  ],
  [
    "Вопрос и отрицание",
    "Прошлое уже выражено в did. После did и didn’t используй начальную форму.",
    "Did she go? She didn’t go.",
    "Она пошла? Она не пошла.",
  ],
  [
    "Вчера и обычно",
    "Every day — привычка. Yesterday — завершённое действие.",
    "She walks every day. Yesterday she walked home.",
    "Она гуляет каждый день. Вчера она пошла домой пешком.",
  ],
]);
addNote(
  "university",
  "Kamchatka State Technical University",
  "Пересказ по пособию",
  "58–60",
  [
    [
      "Город",
      "Факты приведены по учебному тексту. Where спрашивает о месте.",
      "The university is in Petropavlovsk-Kamchatsky.",
      "Университет находится в Петропавловске-Камчатском.",
    ],
    [
      "Направление",
      "Train здесь означает «готовить специалистов».",
      "It trains specialists for the fishing industry.",
      "Он готовит специалистов для рыбной промышленности.",
    ],
    [
      "Кампус",
      "How many — сколько? More than — более.",
      "Six academic buildings and more than thirty laboratories.",
      "Шесть учебных корпусов и более тридцати лабораторий.",
    ],
    [
      "Наука",
      "Что могут делать студенты? После can ставим начальную форму.",
      "Students can publish scientific articles.",
      "Студенты могут публиковать научные статьи.",
    ],
  ],
);
addNote("modal", "Modal Verbs", "Возможность, совет и запрет", "61–70", [
  [
    "Умение и желание",
    "После can начальная форма без to. После want перед действием нужно to.",
    "I can go. I want to go.",
    "Могу пойти. Хочу пойти.",
  ],
  [
    "Вопрос",
    "Поставь модальный глагол в начало. Do не нужен.",
    "Can you help? Should I wait?",
    "Можешь помочь? Мне стоит подождать?",
  ],
  [
    "Совет и обязанность",
    "Should — совет, must — требование.",
    "You should rest. You must stop.",
    "Тебе стоит отдохнуть. Ты обязана остановиться.",
  ],
  [
    "Отрицание",
    "Cannot = can’t. Must not = mustn’t. Если делать необязательно, используй don’t have to.",
    "You mustn’t enter. You don’t have to enter.",
    "Вход запрещён. Входить необязательно.",
  ],
]);
addNote(
  "profession",
  "Choosing a Profession",
  "Как объяснить свой выбор",
  "92–93",
  [
    [
      "Моя цель",
      "После want ставь to be, затем профессию с артиклем.",
      "I want to be a pilot.",
      "Я хочу быть пилотом.",
    ],
    [
      "Интересы",
      "Назови интересы и способности. Причину вводит because.",
      "I like this job because I love music.",
      "Мне нравится эта работа, потому что я люблю музыку.",
    ],
    [
      "Подготовка",
      "Скажи, кто может дать совет и чему стоит учиться.",
      "Teachers can give advice. I should study maths.",
      "Учителя могут дать совет. Мне стоит учить математику.",
    ],
  ],
);
addNote(
  "pronouns",
  "Местоимения и сравнение",
  "Кто делает и на кого направлено действие",
  "80–84, 94–97",
  [
    [
      "Кто и кого",
      "До действия ставим подлежащее. После глагола или предлога выбираем объектную форму.",
      "I → me · he → him · she → her · we → us · they → them",
      "я → меня · он → его · она → её · мы → нас · они → их",
    ],
    [
      "Чей",
      "Перед предметом ставим my, your, his, her, our или their.",
      "This is our teacher.",
      "Это наш учитель.",
    ],
    [
      "Количество",
      "Many — с тем, что считают поштучно. Much — с неисчисляемым.",
      "How many pages? How much water?",
      "Сколько страниц? Сколько воды?",
    ],
    [
      "Сравнение",
      "У good особые формы.",
      "good → better → the best",
      "хороший → лучше → лучший",
    ],
  ],
);
addNote(
  "tenses",
  "Три времени",
  "Как найти подсказку в предложении",
  "30–57, 89–91",
  [
    [
      "Обычно",
      "Every day — Present Simple. У he и she появляется -s.",
      "She works every day.",
      "Она работает каждый день.",
    ],
    [
      "Вчера",
      "Last week и yesterday указывают на прошлое.",
      "draw → drew · see → saw · meet → met",
      "рисовать · видеть · встречаться",
    ],
    [
      "Прогноз",
      "После will используй начальную форму.",
      "She will study next year.",
      "В следующем году она будет учиться.",
    ],
  ],
);
addNote("culture", "Страноведение", "Географические названия", "94–97", [
  [
    "Великобритания",
    "Названия городов обычно без артикля.",
    "London is the capital of England.",
    "Лондон — столица Англии.",
  ],
  [
    "Музей",
    "В названии этого музея нужен the.",
    "The British Museum is in London.",
    "Британский музей находится в Лондоне.",
  ],
  [
    "США",
    "В названии страны с States ставим the.",
    "The USA is in North America.",
    "США находятся в Северной Америке.",
  ],
]);
