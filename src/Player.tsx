import { Exam, Results } from "./Exam";
import { Story, Passage } from "./Study";
import { explain } from "./feedback";
import { lessonAwards } from "./summary";
import { awards, type AwardId } from "./achievements";
import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Lightbulb, Star, NotebookPen } from "lucide-react";
import { correct } from "./progress";
import { Exercise } from "./Exercise";
import { Listen } from "./Audio";
import type { Session } from "./useProgress";
export function Player({
  session,
  sessions,
}: {
  session: Session;
  sessions: Session[];
}) {
  const [fresh, setFresh] = useState<AwardId[]>([]);
  const other = lessonAwards(sessions.filter((s) => s !== session));
  const own = lessonAwards([session]);

  const navigate = useNavigate();
  const {
    p,
    change,
    lesson: { steps, intro, note, id: lessonId },
    engine: { results, restart },
  } = session;
  const page = p.page === "home" ? "intro" : p.page;
  useEffect(() => {
    if (p.page === "home") void change({ page: "intro" });
  }, [p.page]);
  const { points, completed, badge, missed, helped, alone } = results(p);
  const step = steps.find((s) => s.id === p.queue[p.index])!;
  const task = p.extra || p.review ? step.extra : step.main;
  const otherAnswers = (task.alternatives ?? []).filter(
    (a) => !task.alternatives?.includes(a + "?") && a + "?" !== task.answer,
  );
  const id = step.id + (p.extra ? "-extra" : "");
  const attempt = p.answers[id];
  const ok = attempt && correct(attempt.value, task);
  const last = p.index === p.queue.length - 1;
  function submit(value: string) {
    change({ answers: { ...p.answers, [id]: { value, help: p.hint } } });
  }
  function next() {
    if (last) {
      const previous = new Set([...other, ...(p.priorAwards ?? [])]);
      if (p.original) previous.add("first");
      const nextAwards = session.engine.earned({ ...p, page: "finish" });
      setFresh(
        [...new Set([...own, ...nextAwards])].filter((k) => !previous.has(k)),
      );
    }

    change({
      page: last
        ? "finish"
        : !p.review &&
            steps.find((s) => s.id === p.queue[p.index + 1])?.main.time &&
            intro.clock
          ? "clock"
          : "practice",
      index: last ? p.index : p.index + 1,
      extra: false,
      hint: false,
    });
  }
  // Focus before the new input becomes interactive, never during typing.
  useLayoutEffect(() => {
    document.querySelector<HTMLElement>("h1")?.focus();
    window.scrollTo(0, 0);
    return () => window.speechSynthesis?.cancel();
  }, [page, id]);
  useEffect(() => {
    if (attempt && page === "practice")
      document.querySelector<HTMLElement>(".feedback")?.focus();
  }, [attempt, page]);
  return (
    <>
      {" "}
      <section className="card">
        {page === "intro" ? (
          <>
            <b>Знакомство</b>
            <h1 tabIndex={-1}>{intro.heading}</h1>
            <Listen phrase={intro.phrase} />
            <p>{intro.translation}</p>
            {intro.parts.map(([part, text]) => (
              <p className={intro.ruleLabel ? "rule-line" : "part"} key={part}>
                <strong>{part}</strong>
                {text}
              </p>
            ))}
            <details>
              <summary>{intro.ruleLabel ?? "Ещё проще"}</summary>
              <p>{intro.grammar}</p>
              {intro.pronouns && (
                <table>
                  <thead>
                    <tr>
                      <th>Кто</th>
                      <th>to be</th>
                      <th>Пример</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intro.pronouns.map(([en, ru, verb, example, meaning]) => (
                      <tr key={en}>
                        <th scope="row">
                          {en}
                          <small>{ru}</small>
                        </th>
                        <td>{verb}</td>
                        <td>
                          <span lang="en">{example}</span>
                          <small>{meaning}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {intro.articleHeading && <h3>{intro.articleHeading}</h3>}
              <p>{intro.articles}</p>
              <div className="row">
                {intro.comparison?.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </details>
            {intro.forms && (
              <div className="row forms">
                {intro.forms.map((f) => (
                  <strong key={f}>{f}</strong>
                ))}
              </div>
            )}
            <button
              className="primary"
              onClick={() => change({ page: "practice" })}
            >
              К заданиям <ArrowRight />
            </button>
          </>
        ) : page === "practice" && session.lesson.exam && !p.review ? (
          <Exam key={lessonId + p.revision} session={session} />
        ) : page === "clock" ? (
          <>
            <b>Перед шагом {p.index + 1}</b>
            <h1 tabIndex={-1}>{intro.timeHeading}</h1>
            <div
              className="clock"
              role="img"
              aria-label={"Часы " + task.time + ":30"}
            >
              <div
                style={{
                  transform: "rotate(" + ((task.time ?? 0) + 0.5) * 30 + "deg)",
                }}
              />
            </div>
            {intro.clock?.map((phrase) => (
              <Listen key={phrase} phrase={phrase} />
            ))}
            <p>{intro.time}</p>
            <details>
              <summary>{intro.timeDetails}</summary>
              {intro.compareTime}
            </details>
            <button
              className="primary"
              onClick={() => change({ page: "practice" })}
            >
              К заданию <ArrowRight />
            </button>
          </>
        ) : page === "finish" ? (
          <>
            {badge &&
              [...own]
                .filter((k) => !other.has(k))
                .map((k) => (
                  <b key={k}>
                    <Star />
                    {fresh.includes(k) ? "Новый значок" : "Значок"} «
                    {awards[k][0]}»
                  </b>
                ))}
            <h1 tabIndex={-1}>
              {p.review
                ? "Повторение завершено!"
                : session.lesson.exam
                  ? "Тест сдан"
                  : "Урок пройден!"}
            </h1>
            <p>
              {session.lesson.exam ? (
                <>
                  Отвечено · {completed} из {p.queue.length}
                  <br />
                  Верно · {alone.length}
                  <br />
                  Пропущено · {session.result.skipped}
                </>
              ) : (
                <>
                  Завершено заданий · {completed} из {p.queue.length}
                </>
              )}
            </p>
            <strong>
              За активность · {points} из {steps.length} баллов
            </strong>
            <small>
              {session.lesson.exam
                ? "Каждый номер с ответом даёт один балл за все сдачи. Пропуски и повторение баллов не дают."
                : !badge
                  ? "Первое прохождение не удалось восстановить. Ответы повторения сохранены."
                  : p.original
                    ? "Баллы за этот урок уже учтены."
                    : "Баллы даются за выполнение, даже с подсказкой."}
            </small>
            {!session.lesson.exam && (
              <p>
                {alone.length === completed
                  ? "Все задания получились самостоятельно!"
                  : alone.length
                    ? "Часть заданий уже получается без помощи. Продолжай в своём темпе."
                    : "Ты разобрала все примеры. В следующий раз попробуй одно задание без подсказки."}
              </p>
            )}
            {session.lesson.exam && <Results session={session} />}
            {session.lesson.second && <Story oral={session.lesson.second} />}
            {session.lesson.oral && (
              <Story key={lessonId} oral={session.lesson.oral} />
            )}
            {p.original && (
              <details>
                <summary>Первое прохождение</summary>
                {steps.map((s) => (
                  <p key={s.id}>
                    {s.topic} — {p.original![s.id].value || "Не знаю"}{" "}
                    <small>
                      {!correct(p.original![s.id].value, s.main)
                        ? "На повторение"
                        : p.original![s.id].help
                          ? "С подсказкой"
                          : "Самостоятельно"}
                    </small>
                  </p>
                ))}
              </details>
            )}
            {[alone, helped, missed].map((list, i) => (
              <div key={i}>
                <h3>
                  {["Самостоятельно", "С помощью", "Что повторить"][i]} ·{" "}
                  {list.length}
                </h3>
                {list.map((s) => (
                  <details key={s.id}>
                    <summary>{s.topic}</summary>
                    {(p.review ? s.extra : s.main).why}
                  </details>
                ))}
              </div>
            ))}
            {missed.length > 0 && (
              <button
                className="primary"
                onClick={() => change(restart(p, true))}
              >
                Повторить ошибки
              </button>
            )}
            <button className="again" onClick={() => change(restart(p, false))}>
              Пройти урок ещё раз
            </button>
            <button className="again" onClick={() => navigate("/")}>
              Вернуться на главную
            </button>
          </>
        ) : (
          <>
            {step.level && session.lesson.blocks && (
              <div className="block">
                <small>
                  Блок {step.level} из {session.lesson.blocks.length}
                </small>
                {session.lesson.blocks[step.level - 1]}
              </div>
            )}
            <b>
              {p.extra
                ? "Ещё один пример"
                : (p.review ? "Повторение · " : "Шаг ") +
                  (p.index + 1) +
                  " из " +
                  p.queue.length}
            </b>
            <p>
              {task.instruction ??
                (task.time
                  ? "Послушай и выбери время"
                  : task.kind === "input"
                    ? "Введи ответ"
                    : task.kind === "order"
                      ? "Собери фразу по-английски"
                      : "Выбери пропущенное слово")}
            </p>
            {task.reading && <Passage key={task.id} reading={task.reading} />}
            <h1 tabIndex={-1}>{task.prompt}</h1>
            {task.time && (
              <>
                <div
                  className="clock"
                  aria-label={"Часы " + task.time + ":30"}
                  role="img"
                >
                  <div
                    style={{
                      transform: "rotate(" + (task.time + 0.5) * 30 + "deg)",
                    }}
                  />
                </div>
                {task.audio && <Listen phrase={task.audio} />}
              </>
            )}
            {!attempt ? (
              <>
                <Exercise
                  key={lessonId + task.id}
                  lessonId={lessonId}
                  mode={p.review ? "review" : p.original ? "repeat" : "first"}
                  draftId={lessonId + "." + task.id + "." + p.revision}
                  task={task}
                  submit={submit}
                />
                <div className="row">
                  <button className="link" onClick={() => submit("")}>
                    Не знаю
                  </button>
                  {!p.hint && (
                    <button
                      className="link"
                      onClick={() => change({ hint: true })}
                    >
                      <Lightbulb />
                      Подсказка
                    </button>
                  )}
                </div>
                {p.hint && <p role="status">{task.hint ?? step.hint}</p>}
              </>
            ) : (
              <>
                <div tabIndex={-1} className="feedback">
                  <strong>
                    {ok
                      ? "Верно!"
                      : attempt.value
                        ? "Пока не совсем. Разберём вместе."
                        : "Давай разберём вместе."}
                  </strong>
                  {task.reading && (
                    <details key={task.id}>
                      <summary>Сверить перевод</summary>
                      {task.reading.meaning}
                    </details>
                  )}
                  {!ok && attempt.value && <p>Твой ответ — {attempt.value}</p>}
                  <p>
                    Правильный ответ —{" "}
                    <strong lang="en">
                      {task.time && task.audio
                        ? task.audio
                        : task.kind === "order"
                          ? task.answer + (task.answer.endsWith("?") ? "" : ".")
                          : task.prompt.includes("___")
                            ? task.prompt
                                .replace(
                                  "___",
                                  task.answer === "—" ? "" : task.answer,
                                )
                                .replace(/ +/g, " ")
                            : task.answer}
                    </strong>
                  </p>
                  {!ok &&
                    task.kind === "choice" &&
                    attempt.value &&
                    task.errors[attempt.value] && (
                      <p>{task.errors[attempt.value]}</p>
                    )}
                  {!ok &&
                    explain(task, attempt.value).map((m) => <p key={m}>{m}</p>)}
                  {(ok ||
                    task.kind !== "choice" ||
                    !attempt.value ||
                    step.level ||
                    !task.errors[attempt.value]) &&
                    task.why}
                  {task.translation && <p>{task.translation}</p>}
                  {task.clockTarget && <Listen phrase={task.answer} />}
                  {task.repeat && (
                    <>
                      <p>Повтори вслух. Можно сказать ещё короче.</p>
                      <Listen phrase={task.repeat} />
                    </>
                  )}
                  <details>
                    <summary>Подробнее</summary>
                    {otherAnswers.length ? (
                      <p>Также можно сказать — {otherAnswers.join(" / ")}</p>
                    ) : null}
                    {!ok &&
                      task.kind === "choice" &&
                      attempt.value &&
                      task.errors[attempt.value] && <p>{task.why}</p>}
                    {task.hint ?? step.hint}
                  </details>
                </div>
                {!ok && !p.extra && !p.review && (
                  <button onClick={() => change({ extra: true, hint: false })}>
                    Ещё один пример
                  </button>
                )}
                <button className="primary" onClick={next}>
                  {last ? "К итогам" : "Дальше"} <ArrowRight />
                </button>
              </>
            )}
          </>
        )}
      </section>
      {(!session.lesson.exam || p.review || page === "finish") && (
        <Link
          className="back"
          state={{ lessonId }}
          to={"/notes/" + (p.review && step.note ? step.note : note)}
        >
          <NotebookPen />
          Открыть конспект
        </Link>
      )}
    </>
  );
}
