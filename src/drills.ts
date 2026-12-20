import { normalize } from "./ticket.ts";
export const room = [
  [
    "Картина находится слева от стола.",
    "The picture is to the left of the desk.",
    "to the left of",
    "слева от",
    "Сначала картина, потом is, затем направление и ориентир. On the left значит просто «слева». Чтобы сказать, слева от чего, добавь to the left of и предмет.",
    "The picture is on the left of the desk.|There is a picture to the left of the desk.|The painting is to the left of the desk.",
  ],
  [
    "Справа от парты находится окно.",
    "There is a window to the right of the desk.",
    "to the right of",
    "справа от",
    "Впервые называем окно — there is a window. Если оба уже знают, про какое окно речь, начни с The window is.",
    "The window is to the right of the desk.|To the right of the desk there is a window.|There is a window on the right of the desk.|The window is on the right of the desk.",
  ],
  [
    "Стол стоит между картиной и окном.",
    "The desk is between the picture and the window.",
    "between … and …",
    "между … и …",
    "После between нужны два ориентира. Соедини их словом and. Русское «стоит» здесь можно передать через is.",
    "The desk is between the window and the picture.|There is a desk between the picture and the window.",
  ],
  [
    "Над столом висят часы.",
    "There is a clock above the desk.",
    "above",
    "над",
    "Часы на стене — один предмет, a clock. Above означает выше, без соприкосновения. На поверхности стола было бы on the desk.",
    "The clock is above the desk.|A clock hangs above the desk.|There is a clock over the desk.|The clock is hanging above the desk.",
  ],
  [
    "Под столом лежит сумка.",
    "There is a bag under the desk.",
    "under",
    "под",
    "Сумка ниже стола. Предлог under ставим перед ориентиром. Форму is выбираем по слову bag.",
    "The bag is under the desk.|A bag is under the desk.|Under the desk there is a bag.",
  ],
  [
    "Стул стоит перед столом.",
    "The chair is in front of the desk.",
    "in front of",
    "перед",
    "Смотри со стороны зрителя. Стул ближе к тебе. Запомни все три слова in front of вместе.",
    "There is a chair in front of the desk.|A chair is in front of the desk.",
  ],
  [
    "Стол стоит позади стула.",
    "The desk is behind the chair.",
    "behind",
    "позади",
    "Поменяли предметы местами в предложении. Стул перед столом, значит стол позади стула. После behind сразу называй предмет.",
    "There is a desk behind the chair.",
  ],
  [
    "Рядом с окном стоит растение.",
    "There is a plant next to the window.",
    "next to",
    "рядом с",
    "В next to слово to уже есть. Не добавляй with. By the window тоже подходит в значении «у окна».",
    "The plant is next to the window.|There is a plant by the window.|The plant is by the window.|There is a plant beside the window.|The plant is beside the window.",
  ],
  [
    "Вчера на столе было две книги.",
    "There were two books on the desk yesterday.",
    "there were",
    "было несколько",
    "Представь комнату вчера. Две книги — множественное число, в прошлом выбирай were. On означает на поверхности.",
    "Yesterday there were two books on the desk.|Two books were on the desk yesterday.|Yesterday two books were on the desk.",
  ],
  [
    "Вчера стул был слева от стола.",
    "Yesterday the chair was to the left of the desk.",
    "was to the left of",
    "был слева от",
    "Говорим о знакомом стуле. Для одного предмета в прошлом ставим was. Направление остаётся тем же.",
    "The chair was to the left of the desk yesterday.|Yesterday the chair was on the left of the desk.",
  ],
  [
    "Завтра напротив стола будет диван.",
    "There will be a sofa opposite the desk tomorrow.",
    "opposite",
    "напротив",
    "Предметы будут друг напротив друга. Новый предмет в будущем вводим через there will be. После opposite сразу ставим the desk.",
    "Tomorrow there will be a sofa opposite the desk.|There will be a couch opposite the desk tomorrow.|Tomorrow there will be a sofa across from the desk.|The sofa will be opposite the desk tomorrow.",
  ],
  [
    "Завтра сумка будет справа от стула.",
    "The bag will be to the right of the chair tomorrow.",
    "will be to the right of",
    "будет справа от",
    "Для уже известной сумки начни с The bag. После will обязательно нужно be, потом место.",
    "Tomorrow the bag will be to the right of the chair.|Tomorrow the bag will be on the right of the chair.",
  ],
];
export const phrases = [
  [
    "По воскресеньям мы катаемся на лыжах.",
    "We go skiing on Sundays.",
    "go skiing",
    "кататься на лыжах",
    "После go в этом выражении ставь skiing. Воскресенья повторяются, поэтому on Sundays.",
    "On Sundays we go skiing.|We ski on Sundays.|We go skiing every Sunday.|Every Sunday we go skiing.",
  ],
  [
    "Мой брат ещё в постели.",
    "My brother is still in bed.",
    "be in bed",
    "быть в постели",
    "Брат — he, поэтому be превращается в is. Still ставим после is. Когда говорим об отдыхе в постели, артикль не нужен.",
    "My brother's still in bed.",
  ],
  [
    "Вчера я пошла домой в семь.",
    "I went home at seven yesterday.",
    "go home",
    "идти домой",
    "Вчера — go превращается в went. Направление уже выражено словом home, поэтому to не нужно.",
    "Yesterday I went home at seven.|I went home at 7 yesterday.|Yesterday I went home at 7.|I went home at seven o'clock yesterday.",
  ],
  [
    "Обычно я встаю в половине восьмого.",
    "I usually get up at half past seven.",
    "get up",
    "вставать",
    "Wake up — проснуться, get up — встать с постели. Перед временем действия нужно at.",
    "I usually get up at seven thirty.|I usually get up at 7:30.|I usually get up at 07:30.|Usually I get up at half past seven.",
  ],
  [
    "Мне нужно подготовиться к экзамену.",
    "I need to prepare for the exam.",
    "prepare for",
    "готовиться к",
    "После need идёт to prepare. Перед тем, к чему готовишься, нужен for.",
    "I have to prepare for the exam.|I need to get ready for the exam.|I need to prepare for an exam.|I must prepare for the exam.",
  ],
  [
    "Я буду сдавать экзамен в понедельник.",
    "I will take an exam on Monday.",
    "take an exam",
    "сдавать экзамен",
    "Здесь известна только дата. Take означает участвовать в экзамене. Pass уже говорит об успешном результате.",
    "I will take the exam on Monday.|I am taking an exam on Monday.|I will sit an exam on Monday.|On Monday I will take an exam.|I am going to take the exam on Monday.",
  ],
  [
    "Я успешно сдала экзамен.",
    "I passed the exam.",
    "pass an exam",
    "успешно сдать экзамен",
    "Pass уже означает успех. В прошлом добавь -ed. I took the exam сообщает лишь о том, что ты его сдавала.",
    "I passed my exam.|I passed an exam.|I successfully passed the exam.|I passed the exam successfully.",
  ],
  [
    "В прошлом году я хорошо сдала экзамены.",
    "I did well in my exams last year.",
    "do well in exams",
    "хорошо сдавать экзамены",
    "Do в прошлом становится did. Well описывает результат. В американском английском часто говорят on exams.",
    "Last year I did well in my exams.|I did well on my exams last year.|Last year I did well on my exams.|I passed my exams with good marks last year.",
  ],
  [
    "Сегодня вечером я просмотрю свои конспекты.",
    "I'll go over my notes this evening.",
    "go over my notes",
    "просмотреть свои конспекты",
    "Go over здесь означает ещё раз изучить материал. Перед this evening предлог не нужен.",
    "I will review my notes tonight.|I will go over my notes tonight.|I will review my notes this evening.|This evening I will go over my notes.|I will look through my notes this evening.",
  ],
  [
    "Мне придётся повторить все правила.",
    "I'll have to revise all the rules.",
    "will have to",
    "придётся",
    "Два модальных глагола will и must рядом не ставим. Для будущей необходимости используй will have to и действие.",
    "I will have to review all the rules.|I will have to go over all the rules.|I will have to revise all the rules again.",
  ],
  [
    "Можно мне воспользоваться словарём?",
    "May I use a dictionary?",
    "use a dictionary",
    "пользоваться словарём",
    "May I — вежливая просьба о разрешении. После may или can ставь use без to.",
    "Can I use a dictionary?|Could I use a dictionary?|May I use the dictionary?|Can I use the dictionary?",
  ],
  [
    "Я смогу ответить на этот вопрос.",
    "I'll be able to answer this question.",
    "be able to",
    "быть в состоянии, мочь",
    "Будущая возможность — will be able to. После answer сразу ставим this question, без on.",
    "I will be able to answer that question.",
  ],
];
export function accepts(row: string[], input: string) {
  const answer = normalize(input);
  return [row[1], ...row[5].split("|")].some(
    (k) =>
      normalize(k) === answer ||
      (k.includes("desk") &&
        !row[0].includes("парт") &&
        normalize(k.replace("desk", "table")) === answer),
  );
}
export function diagnose(row: string[], input: string) {
  const x = normalize(input);
  if (row[2].includes("left") && /\bright\b/.test(x))
    return "Проверь направление. Right — справа, а здесь предмет слева.";
  if (row[2].includes("right") && /\bleft\b/.test(x))
    return "Проверь направление. Left — слева, а здесь предмет справа.";
  if (/\b(went|go) to home\b/.test(x)) return "В выражении go home лишнее to.";
  if (/\bwill (must|can)\b/.test(x))
    return "После will нельзя ставить must или can.";
  return "";
}
