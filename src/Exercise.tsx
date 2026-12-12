import { useRef, useLayoutEffect, useState } from "react";

import type { Task } from "./lesson.ts";
export function Exercise({
  draftId,
  task,
  submit,
}: {
  draftId: string;
  task: Task;
  submit: (value: string) => void;
}) {
  // A draft belongs only to this tab and revision. It never counts as an answer.
  const [draft] = useState(() => {
    try {
      const raw = JSON.parse(
        sessionStorage.getItem("kamchatka.draft") || "null",
      );
      if (raw?.id === draftId && typeof raw.value === "string")
        return raw.value as string;
    } catch {}
    return "";
  });
  const [words, set] = useState<string[]>(() => {
    if (task.kind !== "order" || !draft) return [];
    const tokens = draft.split(" ");
    return tokens.every((w) => task.options.includes(w)) &&
      new Set(tokens).size === tokens.length
      ? tokens
      : [];
  });
  const [value, write] = useState(task.kind === "input" ? draft : "");
  useLayoutEffect(() => {
    if (task.kind === "choice") return;
    try {
      sessionStorage.setItem(
        "kamchatka.draft",
        JSON.stringify({
          id: draftId,
          value: task.kind === "order" ? words.join(" ") : value,
        }),
      );
    } catch {}
  }, [draftId, task.kind, words, value]);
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
          aria-label="Глагол"
          placeholder="Глагол"
          autoComplete="off"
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
                  aria-label={"Убрать " + w}
                  onClick={() => {
                    target.current = w;
                    set(words.filter((v) => v !== w));
                  }}
                >
                  {w} ×
                </button>
              ))
            : "Нажимай на слова по порядку"}
        </div>
        <div className="row">
          {task.options.map((w) => (
            <button
              key={w}
              disabled={words.includes(w)}
              ref={(el) => {
                if (el) buttons.current.set(w, el);
                else buttons.current.delete(w);
              }}
              aria-label={"Добавить " + w}
              onClick={() => {
                const selected = [...words, w];
                const pos = task.options.indexOf(w) + 1;
                target.current =
                  [
                    ...task.options.slice(pos),
                    ...task.options.slice(0, pos),
                  ].find((word) => !selected.includes(word)) ?? "";
                set(selected);
              }}
            >
              {w}
            </button>
          ))}
        </div>
        <p>Чтобы убрать слово, нажми на него ещё раз в верхней строке.</p>
        <button
          className="primary"
          ref={check}
          disabled={words.length !== task.options.length}
          onClick={() => submit(words.join(" "))}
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
