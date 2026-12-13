import { cards, restoreCards } from "./feedback";
import { useRef, useLayoutEffect, useState } from "react";

import { inputProps, type Task } from "./lesson.ts";
export function Exercise({
  lessonId,
  mode,
  draftId,
  task,
  submit,
}: {
  lessonId: string;
  mode: string;
  draftId: string;
  task: Task;
  submit: (value: string) => void;
}) {
  const draftKey = "kamchatka.draft." + lessonId;
  // A draft belongs only to this tab and revision. It never counts as an answer.
  const [draft] = useState(() => {
    try {
      const raw = JSON.parse(
        sessionStorage.getItem(draftKey) ??
          sessionStorage.getItem("kamchatka.draft") ??
          "null",
      );
      if (
        raw?.id === draftId &&
        (raw.mode === undefined || raw.mode === mode) &&
        typeof raw.value === "string"
      )
        return raw.value as string;
    } catch {}
    return "";
  });
  const deck = cards(task.kind === "order" ? task.options : []);
  const [words, set] = useState<string[]>(() => {
    if (task.kind !== "order" || !draft) return [];
    return restoreCards(deck, draft);
  });
  const [value, write] = useState(task.kind === "input" ? draft : "");
  useLayoutEffect(() => {
    if (task.kind === "choice") return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          id: draftId,
          mode,
          value: task.kind === "order" ? words.join(" ") : value,
        }),
      );
    } catch {}
  }, [draftKey, mode, draftId, task.kind, words, value]);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const check = useRef<HTMLButtonElement>(null);
  const target = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (target.current === null) return;
    const button = buttons.current.get(target.current) ?? check.current;
    button?.focus();
    target.current = null;
  }, [words]);
  if (task.kind === "input")
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) submit(value);
        }}
      >
        <input
          {...inputProps(task)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoCorrect="off"
          lang="en"
          value={value}
          onChange={(e) => write(e.target.value)}
        />
        <button className="primary" disabled={!value.trim()}>
          Проверить
        </button>
      </form>
    );
  if (task.kind === "order")
    return (
      <>
        <div className="row tray">
          {words.length
            ? words.map((w) => (
                <button
                  key={w}
                  aria-label={"Убрать " + deck[Number(w)].label}
                  onClick={() => {
                    target.current = w;
                    set(words.filter((v) => v !== w));
                  }}
                >
                  {deck[Number(w)].word} ×
                </button>
              ))
            : "Нажимай на слова по порядку"}
        </div>
        <div className="row">
          {deck.map(({ id: w, word, label }) => (
            <button
              key={w}
              disabled={words.includes(w)}
              ref={(el) => {
                if (el) buttons.current.set(w, el);
                else buttons.current.delete(w);
              }}
              aria-label={"Добавить " + label}
              onClick={() => {
                const selected = [...words, w];
                const pos = Number(w) + 1;
                const ids = deck.map((c) => c.id);
                target.current =
                  [...ids.slice(pos), ...ids.slice(0, pos)].find(
                    (word) => !selected.includes(word),
                  ) ?? "";
                set(selected);
              }}
            >
              {word}
            </button>
          ))}
        </div>
        <p>Чтобы убрать слово, нажми на него ещё раз в верхней строке.</p>
        <button
          className="primary"
          ref={check}
          disabled={words.length !== task.options.length}
          onClick={() =>
            submit(words.map((id) => deck[Number(id)].word).join(" "))
          }
        >
          Проверить
        </button>
      </>
    );
  return (
    <div className="row">
      {task.options.map((o) => (
        <button key={o} onClick={() => submit(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}
