import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  ArrowRight,
  ArrowLeft,
  Lightbulb,
  ShieldCheck,
  Headphones,
  PencilLine,
  Award,
  Sun,
  Star,
} from "lucide-react";
import "@fontsource-variable/nunito/index.css";
import "./style.css";
import { Listen, Exercise } from "./Exercise.tsx";
import art from "./cat.svg";
import { intro, steps } from "./lesson.ts";
import { correct, days, results, restart } from "./progress.ts";
import { useProgress } from "./useProgress.ts";
function App() {
  const { p, saved, change } = useProgress();
  const [home, show] = useState(false);
  const [left, count] = useState(() => days());
  const page = home ? "home" : p.page;
  const { points, completed, badge, missed, helped, alone } = results(p);
  const step = steps.find((s) => s.id === p.queue[p.index])!;
  const task = p.extra || p.review ? step.extra : step.main;
  const id = step.id + (p.extra ? "-extra" : "");
  const attempt = p.answers[id];
  const ok = attempt && correct(attempt.value, task.answer);
  const last = p.index === p.queue.length - 1;
  function submit(value: string) {
    change({ answers: { ...p.answers, [id]: { value, help: p.hint } } });
  }
  function next() {
    change({
      page: last
        ? "finish"
        : !p.review && p.queue[p.index + 1] === "time"
          ? "clock"
          : "practice",
      index: last ? p.index : p.index + 1,
      extra: false,
      hint: false,
    });
  }
  useEffect(() => {
    const timer = setInterval(() => count(days()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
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
      <header>
        <div className="brand">
          <i>
            <BookOpen />
          </i>
          English <small>КамчатГТУ</small>
        </div>
        {page === "home" ? (
          <span className="date">
            <CalendarDays />
            Экзамен · 20 января 2027
          </span>
        ) : (
          <button onClick={() => show(true)}>
            <ArrowLeft />
            Сегодня
          </button>
        )}
      </header>
      <main className={page === "home" ? "wide" : ""}>
        {page === "home" ? (
          <>
            <div className="between">
              <h1 tabIndex={-1}>
                Сегодня <Sun />
              </h1>
              <span className="pill">
                До экзамена {left}{" "}
                {left % 10 === 1 && left % 100 !== 11
                  ? "день"
                  : left % 10 >= 2 &&
                      left % 10 <= 4 &&
                      ![12, 13, 14].includes(left % 100)
                    ? "дня"
                    : "дней"}
              </span>
            </div>
            <section className="hero">
              <div className="meta">
                <b>Урок 01</b>
                <Clock3 />
                10 минут
              </div>
              <h2>{intro.title}</h2>
              <img src={art} alt="" />
              <div className="meter">
                <span>
                  {p.review
                    ? "Повторение"
                    : p.original
                      ? "Повторный урок"
                      : "Выполнено шагов"}
                </span>
                <strong>
                  {completed} из {p.queue.length}
                </strong>
              </div>
              <div className="bars">
                {p.queue.map((key) => (
                  <div key={key} className={p.answers[key] ? "filled" : ""} />
                ))}
              </div>
              <button
                className="primary"
                onClick={() => {
                  show(false);
                  if (p.page === "home") change({ page: "intro" });
                }}
              >
                {p.page === "home"
                  ? "Начать"
                  : p.page === "finish"
                    ? "Итоги"
                    : "Продолжить"}{" "}
                <ArrowRight />
              </button>
            </section>
            <h3>Что в уроке</h3>
            <div className="plan">
              {[Headphones, PencilLine, Award].map((Icon, i) => (
                <article key={i}>
                  <i>
                    <Icon />
                  </i>
                  <div>
                    <strong>{["Знакомство", "Практика", "Итоги"][i]}</strong>
                    <small>
                      {["Фраза на слух", "6 заданий", "Разбор ответов"][i]}
                    </small>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <section className="card">
            {page === "intro" ? (
              <>
                <b>Знакомство</b>
                <h1 tabIndex={-1}>Как представиться</h1>
                <Listen phrase={intro.phrase} />
                <p>{intro.translation}</p>
                {intro.parts.map(([part, text]) => (
                  <p className="part" key={part}>
                    <strong>{part}</strong>
                    {text}
                  </p>
                ))}
                <details>
                  <summary>Ещё проще</summary>
                  <p>{intro.grammar}</p>
                  <table>
                    <thead>
                      <tr>
                        <th>Кто</th>
                        <th>to be</th>
                        <th>Пример</th>
                      </tr>
                    </thead>
                    <tbody>
                      {intro.pronouns.map(
                        ([en, ru, verb, example, meaning]) => (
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
                        ),
                      )}
                    </tbody>
                  </table>
                  <h3>Когда нужны a и an?</h3>
                  <p>{intro.articles}</p>
                  <div className="row">
                    {intro.comparison.map((c) => (
                      <span key={c}>{c}</span>
                    ))}
                  </div>
                </details>
                <div className="row forms">
                  {intro.forms.map((f) => (
                    <strong key={f}>{f}</strong>
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() => change({ page: "practice" })}
                >
                  К заданиям <ArrowRight />
                </button>
              </>
            ) : page === "clock" ? (
              <>
                <b>Перед шагом 4</b>
                <h1 tabIndex={-1}>Половина восьмого</h1>
                <div className="clock" role="img" aria-label="Часы 7:30">
                  <div style={{ transform: "rotate(225deg)" }} />
                </div>
                {intro.clock.map((phrase) => (
                  <Listen key={phrase} phrase={phrase} />
                ))}
                <p>{intro.time}</p>
                <details>
                  <summary>Когда нужен at?</summary>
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
                {badge && (
                  <b>
                    <Star /> Значок «Первый урок»
                  </b>
                )}
                <h1 tabIndex={-1}>
                  {p.review ? "Повторение завершено!" : "Урок пройден!"}
                </h1>
                <p>
                  Завершено заданий · {completed} из {p.queue.length}
                </p>
                <strong>За активность · {points} из 6 баллов</strong>
                <small>
                  {!badge
                    ? "Первое прохождение не удалось восстановить. Ответы повторения сохранены."
                    : p.original
                      ? "Баллы и значок уже получены за первый урок."
                      : "Баллы даются за выполнение, даже с подсказкой."}
                </small>
                <p>
                  {alone.length === completed
                    ? "Все задания получились самостоятельно!"
                    : alone.length
                      ? "Часть заданий уже получается без помощи. Продолжай в своём темпе."
                      : "Ты разобрала все примеры. В следующий раз попробуй одно задание без подсказки."}
                </p>
                {p.original && (
                  <details>
                    <summary>Первое прохождение</summary>
                    {steps.map((s) => (
                      <p key={s.id}>
                        {s.topic} — {p.original![s.id].value || "Не знаю"}{" "}
                        <small>
                          {!correct(p.original![s.id].value, s.main.answer)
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
                      <details key={s.topic}>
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
                <button
                  className="again"
                  onClick={() => change(restart(p, false))}
                >
                  Пройти урок ещё раз
                </button>
                <button className="again" onClick={() => show(true)}>
                  Вернуться на главную
                </button>
              </>
            ) : (
              <>
                <b>
                  {p.extra
                    ? "Ещё один пример"
                    : (p.review ? "Повторение · " : "Шаг ") +
                      (p.index + 1) +
                      " из " +
                      p.queue.length}
                </b>
                <p>
                  {task.time
                    ? "Послушай и выбери время"
                    : task.kind === "input"
                      ? "Введи только глагол"
                      : task.kind === "order"
                        ? "Собери фразу по-английски"
                        : "Выбери пропущенное слово"}
                </p>
                <h1 tabIndex={-1}>{task.prompt}</h1>
                {task.time && (
                  <>
                    <div
                      className="clock"
                      aria-label={"Часы " + task.answer}
                      role="img"
                    >
                      <div
                        style={{
                          transform:
                            "rotate(" + (task.time + 0.5) * 30 + "deg)",
                        }}
                      />
                    </div>
                    <Listen phrase={task.audio!} />
                  </>
                )}
                {!attempt ? (
                  <>
                    <Exercise key={id} task={task} submit={submit} />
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
                    {p.hint && <p role="status">{step.hint}</p>}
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
                      {!ok && attempt.value && (
                        <p>Твой ответ — {attempt.value}</p>
                      )}
                      <p>
                        Правильный ответ —{" "}
                        <strong lang="en">
                          {task.time
                            ? task.audio
                            : task.kind === "order"
                              ? task.answer + "."
                              : task.prompt.replace("___", task.answer)}
                        </strong>
                      </p>
                      {!ok && task.kind === "choice" && attempt.value && (
                        <p>{task.errors[attempt.value]}</p>
                      )}
                      {(ok || task.kind !== "choice" || !attempt.value) &&
                        task.why}
                      {task.repeat && (
                        <>
                          <p>Повтори вслух. Можно сказать ещё короче.</p>
                          <Listen phrase={task.repeat} />
                        </>
                      )}
                      <details>
                        <summary>Подробнее</summary>
                        {!ok && task.kind === "choice" && attempt.value && (
                          <p>{task.why}</p>
                        )}
                        {step.hint}
                      </details>
                    </div>
                    {!ok && !p.extra && !p.review && (
                      <button
                        onClick={() => change({ extra: true, hint: false })}
                      >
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
        )}
        <footer>
          <ShieldCheck />
          {saved
            ? "Прогресс хранится на этом устройстве"
            : "Не удалось сохранить прогресс на устройстве"}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
