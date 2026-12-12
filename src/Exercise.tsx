import { useRef, useLayoutEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Task } from "./lesson.ts";
export function Listen({ phrase }: { phrase: string }) {
  const [failed, set] = useState(false);
  function speak() {
    try {
      const voice = window.speechSynthesis
        .getVoices()
        .find((v) => /^en[-_]/i.test(v.lang));
      if (!voice) return set(true);
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(phrase);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.83;
      u.onerror = (e) => {
        if (!["interrupted", "canceled"].includes(e.error)) set(true);
      };
      set(false);
      speechSynthesis.speak(u);
    } catch {
      set(true);
    }
  }
  return (
    <div>
      <button
        className="audio"
        onClick={speak}
        aria-label={"Послушать " + phrase}
      >
        <Volume2 />
        <span lang="en">{phrase}</span>
      </button>
      {failed && (
        <p role="status">
          Озвучка недоступна. Можно прочитать фразу и идти дальше.
        </p>
      )}
    </div>
  );
}
export function Exercise({
  task,
  submit,
}: {
  task: Task;
  submit: (value: string) => void;
}) {
  const [words, set] = useState<string[]>([]);
  const [value, write] = useState("");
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
