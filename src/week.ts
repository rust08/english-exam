import type { Lesson, Step, Task, Reading } from "./types.ts";

function read(text: string, meaning: string, vocabulary: string): Reading {
  return { text, meaning, vocabulary };
}
function choose(
  prompt: string,
  answer: string,
  options: string,
  why: string,
  reading?: Reading,
): Task {
  return {
    kind: "choice",
    prompt,
    answer,
    options: options.split("|"),
    why,
    errors: {},
    instruction: reading
      ? "Выбери ответ по тексту"
      : options.includes("—")
        ? "Говорим обо всех. Если артикль не нужен, выбери прочерк"
        : prompt.includes("___")
          ? "Выбери подходящее слово"
          : "Выбери перевод",
    reading,
  };
}
function write(
  prompt: string,
  variants: string,
  why: string,
  instruction = "Введи пропущенную часть",
  reading?: Reading,
): Task {
  const [answer, ...alternatives] = variants.split("|");
  return {
    kind: "input",
    prompt,
    answer,
    alternatives,
    why,
    instruction,
    reading,
  };
}
function pair(
  id: string,
  topic: string,
  pages: string,
  hint: string,
  main: Task,
  extra: Task,
): Step {
  const source = "Авторская адаптация · " + pages;
  return {
    id,
    topic,
    hint,
    main: { ...main, id, source },
    extra: { ...extra, id: id + "-extra", source },
  };
}
function lesson(
  number: string,
  note: string,
  minutes: number,
  title: string,
  source: string,
  phrase: string,
  translation: string,
  parts: string[][],
  grammar: string,
  steps: Step[],
  oral?: Lesson["oral"],
): Lesson {
  return {
    id: "lesson-" + number,
    storage: "kamchatka.lesson" + Number(number) + ".v2",
    minutes,
    note,
    steps,
    oral,
    intro: {
      title,
      heading: title,
      ruleLabel: "Почему так?",
      phrase,
      translation,
      source,
      parts,
      grammar,
    },
  };
}
const articles = "с. 5–7 · дополнение по артиклям";
const clock = "с. 7, 45–46 · дополнение по времени";
const self = lesson(
  "03",
  "to-be",
  14,
  "О себе · знакомимся",
  "с. 1–7",
  "I am a student. We are students.",
  "Я студентка. Мы студенты.",
  [
    [
      "I am a student.",
      "Один человек. Перед названием профессии или роли ставим a или an.",
    ],
    [
      "We are students.",
      "Нас несколько. Когда просто называем группу, a и an не нужны.",
    ],
    ["What’s your name?", "Как тебя зовут? Можно ответить My name is Anna."],
  ],
  "Один из многих — a или an. Слушай первый звук. В a university слышится «й», а в an hour буква h молчит. Если собеседнику уже ясно, о каком предмете речь, ставь the.",
  [
    pair(
      "self-role",
      "Знакомство",
      articles,
      "Найди первый звук названия роли.",
      choose(
        "I am ___ student. (Представляюсь впервые)",
        "a",
        "a|an|the",
        "Представляемся впервые. Student начинается с согласного звука.",
      ),
      choose(
        "I am ___ engineer. (Называю профессию)",
        "an",
        "a|an|the",
        "Это профессия. В начале engineer слышен гласный.",
      ),
    ),
    pair(
      "self-plural",
      "Группа в целом",
      articles,
      "In general — в целом. Говорим обо всех сразу.",
      choose(
        "In general, ___ students need rest.",
        "—",
        "a|the|—",
        "Говорим о студентах вообще, поэтому оставляем students без артикля.",
      ),
      choose(
        "In general, ___ teachers need time.",
        "—",
        "a|the|—",
        "Teachers во множественном числе. Нет конкретной группы.",
      ),
    ),
    pair(
      "self-known",
      "Знакомый предмет",
      articles,
      "Предмет уже назвали. Теперь понятно, какой именно.",
      choose(
        "I have a cat. ___ cat is grey.",
        "The",
        "A|An|The",
        "Во второй фразе это тот же кот. Он серый.",
      ),
      choose(
        "I have a bag. ___ bag is blue.",
        "The",
        "A|The|An",
        "Речь о той же сумке. Она синяя.",
      ),
    ),
    pair(
      "self-sound",
      "Артикль по звуку",
      articles,
      "Произнеси первое слово вслух. Смотри на звук после артикля.",
      write(
        "I study at ___ university. (В одном из университетов)",
        "a",
        "University начинается со звука «й», поэтому a university.",
        "Введи a или an",
      ),
      write(
        "I need ___ hour. (Один час)",
        "an",
        "В hour буква h не звучит. Слышен гласный, поэтому an hour.",
        "Введи a или an",
      ),
    ),
    pair(
      "self-name",
      "Как представиться",
      "с. 7, вопрос 1",
      "Name — одно имя. Подбери форму to be.",
      write(
        "What’s your name? — My name ___ Vera.",
        "is",
        "My name is Vera — меня зовут Вера.",
      ),
      write(
        "What’s her name? — Her name ___ Tina.",
        "is",
        "Her name is Tina — её зовут Тина.",
      ),
    ),
    pair(
      "self-from",
      "Откуда ты?",
      "с. 7, вопрос 2",
      "После Where в вопросе идёт форма to be, а from остаётся в конце.",
      write(
        "Откуда ты?",
        "Where are you from?|Where are you from",
        "С you выбираем are. From значит «из».",
        "Напиши вопрос с Where и from",
      ),
      write(
        "Откуда он?",
        "Where is he from?|Where is he from|Where's he from?|Where's he from",
        "С he нужна форма is.",
        "Напиши вопрос с Where и from",
      ),
    ),
    pair(
      "self-age",
      "Возраст",
      "с. 7, вопрос 4",
      "В английском возрасте нужен to be. Назови число словами или цифрами.",
      write(
        "Мне двадцать лет.",
        "I am twenty|I'm twenty|I am 20|I'm 20|I am twenty years old|I'm twenty years old|I am 20 years old|I'm 20 years old",
        "С I ставим am. Years old можно опустить.",
        "Начни с I. Используй to be",
      ),
      write(
        "Ей девятнадцать лет.",
        "She is nineteen|She's nineteen|She is 19|She's 19|She is nineteen years old|She's nineteen years old|She is 19 years old|She's 19 years old",
        "She is nineteen — ей девятнадцать.",
        "Начни с She. Используй to be",
      ),
    ),
    pair(
      "self-answer",
      "Короткий ответ",
      "с. 5–7",
      "Отвечай от себя. После Yes в конце фразы нужна полная форма глагола.",
      {
        shortAnswer: true,
        ...write(
          "Are you a student?",
          "Yes, I am|Yes I am",
          "На вопрос о тебе отвечай I am. Сокращение I’m требует продолжения.",
          "Ответь кратко «да»",
        ),
      },
      {
        shortAnswer: true,
        ...write(
          "Are you from Kamchatka?",
          "Yes, I am|Yes I am",
          "Ты с Камчатки? Да. В кратком ответе остаётся am.",
          "Ответь кратко «да»",
        ),
      },
    ),
    pair(
      "self-clock",
      "Часы без действия",
      clock,
      "It is или It’s называет время. Half past отсчитывает полчаса после целого часа.",
      {
        time: 9,
        clockTarget: "nine",
        ...write(
          "На часах 9:30.",
          "It is half past nine|It's half past nine|It is half past nine now|It's half past nine now|It is now half past nine|It's now half past nine",
          "Прошло полчаса после девяти. Предлог at не нужен.",
          "Напиши фразу с It и half past",
        ),
      },
      {
        time: 5,
        clockTarget: "five",
        ...write(
          "На часах 5:30.",
          "It is half past five|It's half past five|It is half past five now|It's half past five now|It is now half past five|It's now half past five",
          "Half past five — половина шестого.",
          "Напиши фразу с It и half past",
        ),
      },
    ),
    pair(
      "self-start",
      "Время действия",
      clock,
      "Если отвечаем на вопрос «во сколько?», перед временем нужен предлог.",
      write(
        "I start work ___ 9:30. (Ровно в 9:30)",
        "at",
        "Я начинаю работу в половине десятого. Точное время действия требует at.",
      ),
      write(
        "I finish work ___ 5:30. (Ровно в 5:30)",
        "at",
        "Я заканчиваю работу в половине шестого. Ставим at.",
      ),
    ),
  ],
  {
    plan: "Назови имя, откуда ты и чем занимаешься. Можно придумать героиню.",
    sample: ["My name is Anna.", "I am from Kamchatka.", "I am a student."],
    check: "Есть ли am после I и артикль перед student?",
  },
);

const there = "с. 8–9, 12–18";
const busy = "с. 19, упр. 8 · A Busy Day";
const hall = read(
  "There is a green sofa in the hall. There are pictures on the walls.",
  "В холле зелёный диван. На стенах картины.",
  "hall — холл · sofa — диван · walls — стены",
);
const office = read(
  "There is a computer on the table. There are letters on the table too.",
  "На столе компьютер. Там же лежат письма.",
  "table — стол · letters — письма · too — тоже",
);
const room = lesson(
  "04",
  "there",
  16,
  "There is / There are · комната",
  "с. 8–9, 12–19",
  "There is a desk in my room.",
  "В моей комнате есть письменный стол.",
  [
    ["There is a desk.", "Один стол. Сначала сообщаем, что он есть."],
    [
      "There are two chairs.",
      "Два стула. Для нескольких предметов выбираем are.",
    ],
    ["Is there a desk?", "Есть ли стол? Перенеси is в начало."],
  ],
  "В русском часто начинаем с места. В английском при первом описании начинаем с There is или There are, потом называем предмет и место. Для отрицания поставь not сразу после глагола.",
  [
    pair(
      "room-one",
      "Один предмет",
      there,
      "После пропуска найди один предмет.",
      choose(
        "There ___ a bed in my room.",
        "is",
        "is|are",
        "Одна кровать — there is.",
      ),
      choose(
        "There ___ a lamp on the desk.",
        "is",
        "are|is",
        "На столе одна лампа — there is.",
      ),
    ),
    pair(
      "room-many",
      "Несколько предметов",
      there,
      "Посмотри на число перед существительным.",
      choose(
        "There ___ two windows.",
        "are",
        "is|are",
        "Два окна. Во множественном числе нужен are.",
      ),
      choose(
        "There ___ three chairs.",
        "are",
        "are|is",
        "Три стула — there are.",
      ),
    ),
    pair(
      "room-inside",
      "Внутри или на поверхности",
      there,
      "Внутри пространства — in. На поверхности — on.",
      choose(
        "The bed is ___ the room.",
        "in",
        "at|on|in",
        "Внутри комнаты — in the room.",
      ),
      choose(
        "The pen is ___ the box. (Сверху на коробке)",
        "on",
        "in|on|at",
        "На поверхности коробки — on the box.",
      ),
    ),
    pair(
      "room-question",
      "Вопрос о комнате",
      there,
      "Вынеси is или are перед there. Оставь остальные слова на месте.",
      write(
        "There is a TV.",
        "Is there a TV?|Is there a TV",
        "Есть телевизор? Один телевизор, поэтому начинаем с Is.",
        "Преврати утверждение в вопрос",
      ),
      write(
        "There are two beds.",
        "Are there two beds?|Are there two beds",
        "Есть две кровати? С двумя предметами начинаем с Are.",
        "Преврати утверждение в вопрос",
      ),
    ),
    pair(
      "room-not",
      "Отрицание",
      there,
      "Добавь not после формы to be. Сокращение тоже подходит.",
      write(
        "There ___ a sofa. (Дивана нет)",
        "is not|isn't",
        "Один диван — is not или isn’t.",
        "Введи отрицательную форму to be",
      ),
      write(
        "There ___ any books. (Книг нет)",
        "are not|aren't",
        "Books — много книг. Any часто встречается в отрицании.",
        "Введи отрицательную форму to be",
      ),
    ),
    pair(
      "room-describe",
      "Описание места",
      there,
      "Начни с There. Для нескольких вещей используй are.",
      write(
        "В комнате два стола.",
        "There are two desks in the room|There are 2 desks in the room",
        "Сначала количество и предметы, потом место.",
        "Начни с There. Используй desks и in the room",
      ),
      write(
        "В комнате три лампы.",
        "There are three lamps in the room|There are 3 lamps in the room",
        "Ламп несколько, поэтому are.",
        "Начни с There. Используй lamps и in the room",
      ),
    ),
    pair(
      "room-hall",
      "A Busy Day · холл",
      busy,
      "Найди sofa. Перед ним указан цвет, после него — место.",
      choose(
        "What colour is the sofa?",
        "Green",
        "Blue|Green|Red",
        "What colour — какого цвета? Green значит «зелёный».",
        hall,
      ),
      choose(
        "Where is the sofa?",
        "In the hall",
        "In the office|In the hall",
        "Where спрашивает о месте. Диван в холле.",
        hall,
      ),
    ),
    pair(
      "room-letters",
      "A Busy Day · офис",
      busy,
      "Найди предмет на столе. Проверь, в каком он числе.",
      write(
        "What is on the table besides the letters?",
        "computer|a computer|the computer",
        "Besides — кроме. Помимо писем там компьютер.",
        "Назови предмет по-английски",
        office,
      ),
      write(
        "What is on the table besides the computer?",
        "letters|the letters|some letters",
        "На столе ещё письма. Сохрани множественное число.",
        "Назови предметы по-английски",
        office,
      ),
    ),
    pair(
      "room-surface",
      "Повторение · знакомый предмет",
      there,
      "Сначала предмет назвали, потом уточнили, где он лежит.",
      write(
        "I have a book. ___ book is on the desk.",
        "The",
        "Та же книга. On the desk — на поверхности стола.",
        "Введи артикль",
      ),
      write(
        "I have a photo. ___ photo is on the wall.",
        "The",
        "Та же фотография. On the wall — на стене.",
        "Введи артикль",
      ),
    ),
    pair(
      "room-meet",
      "Повторение · at",
      clock,
      "At отмечает точку встречи и точное время.",
      write(
        "We meet at the door ___ six. (Ровно в шесть)",
        "at",
        "Встречаемся у двери в шесть. Оба раза нужен at.",
      ),
      {
        hint: "Можно указать точку встречи с at или сказать «рядом» с by или near.",
        ...write(
          "We meet ___ the gate at noon. (У ворот, одним предлогом)",
          "at|by|near",
          "At the gate обозначает точку встречи. By the gate и near the gate означают «рядом с воротами».",
        ),
      },
    ),
  ],
);

const friendText = "с. 22–23 · My Friend";
const words = "с. 23–29 · словарь My Friend";
const walks = read(
  "Michael and I often listen to music. Sometimes we visit museums together.",
  "Мы с Майклом часто слушаем музыку. Иногда мы вместе ходим в музеи.",
  "often — часто · sometimes — иногда · together — вместе",
);
const help = read(
  "Michael is always ready to help. I respect him for his fairness.",
  "Майкл всегда готов помочь. Я уважаю его за справедливость.",
  "ready — готов · respect — уважать · fairness — справедливость",
);
const miss = read(
  "I miss Michael when we are apart. Our friendship makes me feel strong.",
  "Я скучаю по Майклу, когда мы врозь. Наша дружба придаёт мне сил.",
  "miss — скучать по · apart — врозь · friendship — дружба",
);
const friend = lesson(
  "05",
  "friend",
  17,
  "My Friend · рассказ о друге",
  "с. 22–29",
  "My friend is kind and honest.",
  "Мой друг добрый и честный.",
  [
    [
      "What is he like?",
      "Какой он по характеру? Назови одно или два качества.",
    ],
    ["He is kind.", "Он добрый. Перед качеством нужен is."],
    ["We listen to music.", "Мы слушаем музыку. Здесь уже есть глагол listen."],
  ],
  "Построй рассказ из трёх частей. Представь человека, опиши характер и приведи пример из жизни. Для имени используй his name или her name. После my перед friend артикль не нужен.",
  [
    pair(
      "friend-kind",
      "Доброта",
      words,
      "Подумай о доброте или дружелюбии. Оба слова описывают отношение к другим людям.",
      choose(
        "Как сказать «добрый»?",
        "kind",
        "shy|kind|quiet",
        "Kind — добрый. Shy — застенчивый, quiet — тихий.",
      ),
      choose(
        "Как сказать «дружелюбный»?",
        "friendly",
        "friendly|shy|sad",
        "Friendly — дружелюбный. Friend — друг.",
      ),
    ),
    pair(
      "friend-trust",
      "Доверие",
      words,
      "Какое качество помогает доверять другу? Подумай о честности и ответственности.",
      choose(
        "Он говорит правду. He is ___.",
        "honest",
        "tall|honest|busy",
        "Honest — честный. Первая h не произносится.",
      ),
      choose(
        "Она отвечает за свои поступки. She is ___.",
        "responsible",
        "busy|responsible|tall",
        "Responsible — ответственный.",
      ),
    ),
    pair(
      "friend-hobby",
      "Чтение · увлечения",
      friendText,
      "What спрашивает о предмете. Найди действие в вопросе и в отрывке.",
      choose(
        "What do they listen to?",
        "Music",
        "Music|News|Stories",
        "Listen to music — слушать музыку.",
        walks,
      ),
      choose(
        "What do they visit?",
        "Museums",
        "Shops|Museums|Schools",
        "Visit museums — посещать музеи.",
        walks,
      ),
    ),
    pair(
      "friend-frequency",
      "Чтение · как часто",
      friendText,
      "Слово перед действием показывает частоту.",
      write(
        "How often do they visit museums?",
        "Sometimes",
        "В музеи друзья ходят иногда.",
        "Ответь одним словом из отрывка",
        walks,
      ),
      write(
        "How often do they listen to music?",
        "Often",
        "Музыку они слушают часто.",
        "Ответь одним словом из отрывка",
        walks,
      ),
    ),
    pair(
      "friend-help",
      "Чтение · поддержка",
      friendText,
      "Найди вторую половину нужной фразы в тексте.",
      write(
        "Michael is ready to ___.",
        "help",
        "Ready to help — готов помочь.",
        "Вставь слово из отрывка",
        help,
      ),
      write(
        "I respect him for his ___.",
        "fairness",
        "For his fairness — за его справедливость.",
        "Вставь слово из отрывка",
        help,
      ),
    ),
    pair(
      "friend-miss",
      "Чтение · чувства",
      friendText,
      "Смотри, что чувствует рассказчик, когда друзья врозь, и что даёт дружба.",
      write(
        "I ___ Michael when we are apart.",
        "miss",
        "I miss Michael — я скучаю по Майклу. Перед именем предлог не нужен.",
        "Вставь слово из отрывка",
        miss,
      ),
      write(
        "Our friendship makes me feel ___.",
        "strong",
        "Feel strong — чувствовать себя сильным или сильной.",
        "Вставь слово из отрывка",
        miss,
      ),
    ),
    pair(
      "friend-name",
      "Представляем друга",
      friendText,
      "His — его, her — её. После name нужна форма is.",
      write(
        "Его зовут Макс.",
        "His name is Max|His name's Max",
        "Дословно «Его имя — Макс».",
        "Напиши фразу с His name",
      ),
      write(
        "Её зовут Ева.",
        "Her name is Eva|Her name's Eva",
        "Her name — её имя.",
        "Напиши фразу с Her name и Eva",
      ),
    ),
    pair(
      "friend-trait",
      "Вопрос о характере",
      friendText,
      "В ответе на What … like? назови качество после to be.",
      write(
        "Она скромная.",
        "She is modest|She's modest",
        "Modest описывает характер. Артикль перед ним не нужен.",
        "Начни с She, используй modest",
      ),
      write(
        "Он добрый.",
        "He is kind|He's kind",
        "Kind после is — добрый.",
        "Начни с He, используй kind",
      ),
    ),
    pair(
      "friend-article",
      "Повторение · первый звук",
      words + " и с. 5–7",
      "Произнеси прилагательное перед friend. Учитывай его первый звук.",
      write(
        "He is ___ honest friend.",
        "an",
        "В honest буква h молчит. Начинаем с гласного звука.",
        "Введи a или an",
      ),
      write(
        "She is ___ kind friend.",
        "a",
        "В начале kind слышен согласный.",
        "Введи a или an",
      ),
    ),
    pair(
      "friend-place",
      "Повторение · место",
      there,
      "Проверь число существительного после пропуска.",
      write(
        "There ___ two photos of my friend on the wall. (be, сейчас)",
        "are",
        "На стене две фотографии друга. Two photos требуют are.",
      ),
      write(
        "There ___ a photo of us on the shelf. (be, сейчас)",
        "is",
        "На полке одна наша фотография. A photo требует is.",
      ),
    ),
  ],
  {
    plan: "Представь друга или подругу. Назови два качества, общее занятие и причину, по которой ценишь дружбу.",
    sample: [
      "My friend’s name is Eva.",
      "She is kind and honest.",
      "We often listen to music together.",
      "I like her because she is always ready to help.",
    ],
    check:
      "Упомянула имя и характер? После she есть is, а после we перед listen его нет?",
  },
);

const simple = "с. 30–34, 35–44 · Present Simple";
const present = lesson(
  "06",
  "present",
  18,
  "Present Simple · привычки",
  "с. 30–44",
  "Does she work? Is she busy?",
  "Она работает? Она занята?",
  [
    [
      "She works.",
      "Она работает. В утверждении после she у work появляется -s.",
    ],
    ["Does she work?", "Она работает? Окончание уже в does, поэтому work."],
    ["Is she busy?", "Она занята? Busy — признак. Переносим is вперёд."],
  ],
  "Для обычного действия в вопросе ставь do с I, we, you, they или does с he, she, it. В отрицании используй do not или does not. После них глагол остаётся в начальной форме. Если в предложении уже есть am, is или are, обойдись без do.",
  [
    pair(
      "ps-base",
      "Обычное действие",
      simple,
      "Найди подлежащее. С I и we оставь начальную форму.",
      choose(
        "I ___ every day.",
        "read",
        "reads|read|reading",
        "Я читаю каждый день. С I окончание не требуется.",
      ),
      choose(
        "We ___ on Mondays.",
        "work",
        "works|working|work",
        "По понедельникам мы работаем. После we ставим work.",
      ),
    ),
    pair(
      "ps-third",
      "Окончание -s",
      simple,
      "В утверждении с he, she, it добавь окончание к глаголу.",
      choose(
        "She ___ English every day.",
        "speaks",
        "speak|speaks",
        "Она говорит по-английски каждый день. She требует speaks.",
      ),
      choose(
        "He ___ in a bank.",
        "works",
        "works|work",
        "Он работает в банке. После he добавляем -s.",
      ),
    ),
    pair(
      "ps-es",
      "Окончание -es",
      simple,
      "После ch и sh к глаголу прибавляем -es.",
      choose(
        "He ___ TV at night.",
        "watches",
        "watchs|watches|watch",
        "Watch заканчивается на ch. Получается watches.",
      ),
      choose(
        "She ___ the dishes.",
        "washes",
        "wash|washs|washes",
        "Wash заканчивается на sh. Получается washes.",
      ),
    ),
    pair(
      "ps-y",
      "Согласная перед y",
      simple,
      "Если перед y согласная, замени y на i и добавь es.",
      write(
        "Eva ___ English. (study) (Present Simple)",
        "studies",
        "Перед y стоит d. Study превращается в studies.",
      ),
      write(
        "My brother ___ to cook. (try) (Present Simple)",
        "tries",
        "Перед y стоит r. Try превращается в tries.",
      ),
    ),
    pair(
      "ps-do",
      "Do или does",
      simple,
      "Сначала определи, один ли человек и каким местоимением он назван.",
      write(
        "___ they live here?",
        "Do",
        "Они живут здесь? С they выбираем do.",
        "Введи do или does",
      ),
      write(
        "___ he play tennis?",
        "Does",
        "Он играет в теннис? С he выбираем does.",
        "Введи do или does",
      ),
    ),
    pair(
      "ps-question",
      "Вопрос о действии",
      simple,
      "Перенеси признак третьего лица на does. У самого действия убери -s.",
      write(
        "She works.",
        "Does she work?|Does she work",
        "Does she work? — Она работает? После does нельзя оставлять works.",
        "Сделай общий вопрос",
      ),
      write(
        "He reads.",
        "Does he read?|Does he read",
        "Does he read? — Он читает? У read нет окончания после does.",
        "Сделай общий вопрос",
      ),
    ),
    pair(
      "ps-not",
      "Отрицание",
      simple,
      "Do not сокращается до don’t, does not — до doesn’t. Затем начальная форма.",
      write(
        "She plays chess.",
        "She does not play chess|She doesn't play chess",
        "Она не играет в шахматы. После doesn’t нужно play.",
        "Напиши отрицание целиком",
      ),
      write(
        "They like tea.",
        "They do not like tea|They don't like tea",
        "Они не любят чай. They сочетается с don’t.",
        "Напиши отрицание целиком",
      ),
    ),
    pair(
      "ps-it",
      "It и действие",
      simple,
      "It, как he и she, требует окончания в утверждении.",
      write(
        "It ___ a lot here. (rain) (Present Simple)",
        "rains",
        "Здесь часто идут дожди. It rains — идёт дождь.",
      ),
      write(
        "It ___ here in winter. (snow) (Present Simple)",
        "snows",
        "Здесь зимой идёт снег. С it получается snows.",
      ),
    ),
    pair(
      "ps-be",
      "Повторение · признак",
      simple + " и с. 5–6",
      "Busy и ready описывают состояние. Вынеси имеющийся глагол вперёд.",
      write(
        "She is busy.",
        "Is she busy?|Is she busy",
        "Она занята? В отличие от Does she work? здесь уже есть is.",
        "Сделай общий вопрос",
      ),
      write(
        "They are ready.",
        "Are they ready?|Are they ready",
        "Они готовы? Ready — признак. Нужен только are.",
        "Сделай общий вопрос",
      ),
    ),
    pair(
      "ps-time",
      "Повторение · привычка и время",
      clock + " и с. 30–34",
      "Проверь окончание у глагола и предлог перед временем.",
      write(
        "Она встаёт в семь.",
        "She gets up at seven|She gets up at seven o'clock",
        "К get добавь -s. Перед seven ставим at.",
        "Начни с She. Используй get up, время словами",
      ),
      write(
        "Он работает в восемь.",
        "He works at eight|He works at eight o'clock",
        "He требует works. At eight — в восемь.",
        "Начни с He. Используй work, время словами",
      ),
    ),
  ],
);

const routine = "с. 45–46 · My Working Day";
const morning = read(
  "I get up at seven. I have breakfast at a quarter to eight.",
  "Я встаю в семь. Завтракаю без четверти восемь.",
  "get up — вставать · have breakfast — завтракать",
);
const travel = read(
  "I leave home at a quarter past eight. I go to the institute by bus or by metro.",
  "Я выхожу из дома в четверть девятого. Еду в институт на автобусе или метро.",
  "leave home — выходить из дома · by bus — на автобусе",
);
const evening = read(
  "I usually walk home after classes. I study English for half an hour every day.",
  "После занятий я обычно иду домой пешком. Каждый день я занимаюсь английским полчаса.",
  "walk — идти пешком · after — после · for — в течение",
);
const day = lesson(
  "07",
  "day",
  16,
  "My Working Day · мой день",
  routine,
  "I go to the institute at eight.",
  "Я отправляюсь в институт в восемь.",
  [
    ["at eight", "В восемь. At показывает, когда я отправляюсь."],
    ["to the institute", "В институт. To показывает направление."],
    ["a quarter to eight", "Без четверти восемь. До восьми осталось 15 минут."],
  ],
  "Одно слово to может связывать разные вещи. Перед местом оно указывает направление, а в выражении времени — сколько осталось до следующего часа. A quarter past eight означает, что после восьми уже прошло 15 минут.",
  [
    pair(
      "day-at",
      "Во сколько?",
      routine,
      "Перед точным временем действия нужен at.",
      choose(
        "I have breakfast ___ seven.",
        "at",
        "on|at|to",
        "Я завтракаю в семь. Перед часом ставим at.",
      ),
      choose(
        "I go to bed ___ eleven.",
        "at",
        "at|in|to",
        "Я ложусь спать в одиннадцать. Это время действия.",
      ),
    ),
    pair(
      "day-to",
      "Куда?",
      routine,
      "После go перед местом назначения обычно нужен to.",
      choose(
        "I go ___ the institute.",
        "to",
        "at|to|on",
        "В институт — to the institute. Здесь речь о направлении.",
      ),
      choose(
        "We go ___ the library.",
        "to",
        "in|at|to",
        "Мы идём в библиотеку. Go to — идти куда-то.",
      ),
    ),
    pair(
      "day-read",
      "Чтение · утро",
      routine,
      "Найди нужное действие и время сразу за ним.",
      choose(
        "When does the narrator have breakfast?",
        "7:45",
        "7:15|7:45|8:15",
        "До восьми осталось 15 минут. Завтрак в 7:45.",
        morning,
      ),
      choose(
        "When does the narrator get up?",
        "7:00",
        "7:00|7:45|8:00",
        "Get up at seven — вставать в семь.",
        morning,
      ),
    ),
    pair(
      "day-road",
      "Чтение · дорога",
      routine,
      "Past отсчитывает минуты от прошедшего часа. Четверть часа — 15 минут.",
      write(
        "Во сколько рассказчик выходит из дома?",
        "8:15|08:15",
        "К восьми прибавляем 15 минут.",
        "Запиши время цифрами через двоеточие",
        travel,
      ),
      {
        hint: "To показывает, сколько минут осталось до следующего часа. Отними четверть часа от названного часа.",
        ...write(
          "Во сколько рассказчик завтракает?",
          "7:45|07:45",
          "От восьми отнимаем четверть часа.",
          "Запиши время цифрами через двоеточие",
          morning,
        ),
      },
    ),
    pair(
      "day-ride",
      "Чтение · транспорт",
      routine,
      "Средство передвижения названо после by.",
      write(
        "I go by ___ or by metro.",
        "bus",
        "By bus — на автобусе.",
        "Вставь одно слово из текста",
        travel,
      ),
      write(
        "I go by bus or by ___.",
        "metro",
        "By metro — на метро.",
        "Вставь одно слово из текста",
        travel,
      ),
    ),
    pair(
      "day-home",
      "Чтение · после занятий",
      routine,
      "Посмотри, что делает рассказчик после занятий и как часто учит язык.",
      write(
        "How often does the narrator study English?",
        "every day|daily",
        "Every day — каждый день.",
        "Ответь коротко, укажи только частоту",
        evening,
      ),
      write(
        "I usually ___ home after classes.",
        "walk",
        "Walk home означает идти пешком. On foot — пешком.",
        "Вставь глагол из текста",
        evening,
      ),
    ),
    pair(
      "day-length",
      "Чтение · длительность",
      routine,
      "Half — половина. В часе 60 минут.",
      write(
        "Сколько минут в день занимает английский?",
        "30",
        "Half an hour — полчаса, то есть 30 минут.",
        "Введи число цифрами",
        evening,
      ),
      {
        hint: "Найди время подъёма и время завтрака. Вычти первое из второго и запиши разницу в минутах.",
        ...write(
          "Сколько минут между подъёмом и завтраком?",
          "45",
          "От 7:00 до 7:45 проходят 45 минут.",
          "Введи число цифрами",
          morning,
        ),
      },
    ),
    pair(
      "day-sentence",
      "Мой маршрут",
      routine,
      "Сначала I go, затем куда и во сколько.",
      write(
        "Я иду в школу в восемь.",
        "I go to school at eight|I go to school at eight o'clock",
        "To school — в школу. At eight — в восемь.",
        "Начни с I go to school. Время словами в конце",
      ),
      write(
        "Я иду на работу в девять.",
        "I go to work at nine|I go to work at nine o'clock",
        "To work — на работу. At nine — в девять.",
        "Начни с I go to work. Время словами в конце",
      ),
    ),
    pair(
      "day-recall",
      "Повторение · вопрос о привычке",
      simple + " и с. 45",
      "После does нужна начальная форма глагола.",
      write(
        "She gets up early.",
        "Does she get up early?|Does she get up early",
        "Она рано встаёт? Gets после does превращается в get.",
        "Сделай общий вопрос",
      ),
      write(
        "He walks home.",
        "Does he walk home?|Does he walk home",
        "Он идёт домой пешком? После does остаётся walk.",
        "Сделай общий вопрос",
      ),
    ),
    pair(
      "day-there",
      "Повторение · расписание",
      there + " и с. 45",
      "Найди число занятий. Подбери is или are.",
      write(
        "There ___ three lectures today. (be, Present Simple)",
        "are",
        "Сегодня три лекции. Three lectures — множественное число.",
      ),
      write(
        "There ___ a long break at noon. (be, Present Simple)",
        "is",
        "В полдень один длинный перерыв. A break требует is.",
      ),
    ),
  ],
  {
    plan: "Расскажи, когда встаёшь, куда идёшь, как добираешься и что делаешь вечером.",
    sample: [
      "I get up at seven.",
      "I go to the institute at eight.",
      "I go there by bus.",
      "In the evening I study English.",
    ],
    check: "Есть время с at, направление с to и хотя бы одно занятие вечером?",
  },
);
export const week = [self, room, friend, present, day];
