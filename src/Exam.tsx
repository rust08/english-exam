import { useExamDraft } from "./useExamDraft";
import { useState } from "react";
import { Link } from "react-router-dom";
import { correct } from "./progress";
import type { Session } from "./useProgress";
import type { Step } from "./types";
export function Exam({ session }: { session: Session }) {
  const {
    p,
    change,
    lesson: { steps },
  } = session;
  const step = steps[p.index],
    t = step.main;
  const { value, edit, status, isCurrent } = useExamDraft(session);
  // Another tab can edit the active draft while confirmation is open.
  const [requested, request] = useState<string | null>(null);
  const confirm = requested !== null && requested === value;
  if (requested !== null && !confirm) request(null);
  const sheet = { ...p.sheet, [step.id]: value.trim() };
  const missing = steps.filter((s) => !sheet[s.id]);
  function go(index: number) {
    void change({ sheet, index }, isCurrent);
  }
  function finish() {
    if (!confirm || missing.length === steps.length) return;
    const answers = Object.fromEntries(
      steps.map((s) => [s.id, { value: sheet[s.id] || "", help: false }]),
    );
    void change(
      {
        page: "finish",
        answers,
        sheet: undefined,
        index: steps.length - 1,
      },
      isCurrent,
    );
  }
  return (
    <>
      <b>
        Вопрос {p.index + 1} из {steps.length}
      </b>
      <h1 tabIndex={-1}>{t.prompt}</h1>
      {t.kind === "choice" ? (
        <div className="row">
          {t.options.map((o) => (
            <button
              key={o}
              disabled={confirm}
              aria-pressed={o === value}
              className={o === value ? "primary" : ""}
              onClick={() => {
                void change({ sheet: { ...sheet, [step.id]: o } });
              }}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!confirm && missing.length < steps.length)
              p.index + 1 < steps.length ? go(p.index + 1) : request(value);
          }}
        >
          <input
            aria-label="Ответ"
            lang="en"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            disabled={confirm}
            value={value}
            onChange={(e) => edit(e.target.value)}
          />
        </form>
      )}
      <small role="status" aria-live="polite">
        {status === "saved" && "Сохранено"}
        {status === "failed" &&
          "Не удалось сохранить. Можно продолжать, но при закрытии или обновлении страницы ввод может потеряться."}
        {status === "stale" &&
          "Тест изменён в другой вкладке. Обнови страницу."}
      </small>
      {confirm ? (
        <section className="block">
          <p>
            Сдать работу? Без ответа · {missing.length}. Пропуски попадут в
            повторение.
          </p>
          <div className="row">
            <button onClick={() => request(null)}>Вернуться к вопросам</button>
            <button className="primary" onClick={finish}>
              Подтвердить сдачу
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="row">
            {p.index > 0 && (
              <button onClick={() => go(p.index - 1)}>Назад</button>
            )}
            {p.index + 1 < steps.length && (
              <button className="primary" onClick={() => go(p.index + 1)}>
                {value.trim() ? "Дальше" : "Пропустить"}
              </button>
            )}
          </div>
          <p>Без ответа · {missing.length}</p>
          <div className="row exam-grid">
            {steps.map((s, i) => (
              <button
                key={s.id}
                aria-current={i === p.index ? "step" : undefined}
                aria-label={
                  "Вопрос " +
                  (i + 1) +
                  (sheet[s.id] ? ", есть ответ" : ", без ответа")
                }
                onClick={() => go(i)}
              >
                {i + 1}
                {sheet[s.id] ? " ✓" : ""}
              </button>
            ))}
          </div>
          <button
            disabled={missing.length === steps.length}
            onClick={() => request(value)}
          >
            Сдать тест
          </button>
        </>
      )}
    </>
  );
}
export function Results({ session }: { session: Session }) {
  const { p, lesson } = session;
  const groups = new Map<string, Step[]>();
  for (const s of lesson.steps) {
    const list = groups.get(s.topic) ?? [];
    list.push(s);
    groups.set(s.topic, list);
  }
  const answers = p.review ? p.original : p.answers;
  if (!answers) return null;
  return (
    <>
      <h3>{p.review ? "Разбор первой сдачи" : "Итог по навыкам"}</h3>
      {p.original && (
        <p>
          Верно при первой сдаче ·{" "}
          {
            lesson.steps.filter((s) => correct(p.original![s.id].value, s.main))
              .length
          }{" "}
          из {lesson.steps.length}
        </p>
      )}
      {[...groups].map(([topic, list]) => (
        <details key={topic}>
          <summary>
            {topic} ·{" "}
            {list.filter((s) => correct(answers[s.id].value, s.main)).length} из{" "}
            {list.length}
          </summary>
          {list.map((s) => (
            <section key={s.id}>
              <strong>{s.main.prompt}</strong>
              <p>Твой ответ — {answers[s.id].value || "Пропуск"}</p>
              <p>
                Ответ — {s.main.answer}. {s.main.why}
              </p>
              <Link
                className="back"
                to={"/notes/" + s.note}
                state={{ lessonId: lesson.id }}
              >
                Конспект · {s.topic}
              </Link>
            </section>
          ))}
        </details>
      ))}
    </>
  );
}
