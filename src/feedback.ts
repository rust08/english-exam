import type { Task } from "./types.ts";
export function cards(options: string[]) {
  return options.map((word, i) => ({
    id: String(i),
    word,
    label:
      options.indexOf(word) === options.lastIndexOf(word)
        ? word
        : word + " " + (i + 1),
  }));
}
export function explain(task: Task, value: string) {
  const text = value
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
  const messages: string[] = [];
  if (!text) return messages;
  if (task.clockTarget) {
    const target = task.clockTarget;
    const hour = text.match(/\b(?:half past (\w+)|(\w+) thirty|(\d+):30)\b/);
    const named = hour?.slice(1).find(Boolean);
    if (named && named !== target && named !== (target === "eight" ? "8" : "6"))
      messages.push(
        "Проверь час. " + named + " здесь не подходит. Нужен " + target + ".",
      );
    const at = /\bat\b/.test(text);
    if (!task.action && at)
      messages.push("Здесь at лишнее. Мы называем само время.");
    if (task.action && !at) messages.push("Перед временем действия добавь at.");
    if (!task.action && !/\bit(?: is|'s)\b/.test(text))
      messages.push(
        "Не хватает It is или It’s." +
          (/\bnow\b/.test(text)
            ? " Слово now не заменяет подлежащее и глагол."
            : ""),
      );
    if (task.action && !/\bi get up\b/.test(text))
      messages.push("Перед временем назови действие — I get up.");
  } else if (/^yes,? (i'm|she's)\.?$/.test(text))
    messages.push("В конце краткого ответа оставь глагол полным.");
  else if (task.answer.includes(" not ") && !/\bnot\b|n't\b/.test(text))
    messages.push("В ответе потерялось отрицание.");
  else if (task.answer.endsWith("?") && /^(do|does) /.test(text))
    messages.push("Вопрос с to be начинаем без do и does.");
  return messages;
}

export function restoreCards(deck: ReturnType<typeof cards>, draft: string) {
  const tokens = draft.split(" ");
  // DEV-01 stored unique words directly in the tab draft.
  const ids = tokens.map(
    (token) => deck.find((c) => c.id === token || c.word === token)?.id ?? "",
  );
  return ids.every(Boolean) && new Set(ids).size === ids.length ? ids : [];
}
