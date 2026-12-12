import { useState } from "react";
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
  if (!task.options.length)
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
  if (task.answer.includes(" "))
    return (
      <>
        <div className="row tray">
          {words.length
            ? words.map((w) => (
                <button
                  key={w}
                  onClick={() => set(words.filter((v) => v !== w))}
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
              onClick={() => set([...words, w])}
            >
              {w}
            </button>
          ))}
        </div>
        <p>Чтобы убрать слово, нажми на него ещё раз в верхней строке.</p>
        <button
          className="primary"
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
