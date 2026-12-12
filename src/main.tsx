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
import { initial, correct, days, results, type Progress } from "./progress.ts";

const storage = "kamchatka.lesson1.v1";
function load(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(storage) || "null");
    if (
      p &&
      steps[p.index] &&
      p.answers &&
      ["home", "intro", "practice", "finish"].includes(p.page)
    )
      return p;
  } catch {}
  return initial;
}
function App() {
  const [p, set] = useState(load);
  const [saved, save] = useState(true);
  const [home, show] = useState(false);
  const [left, count] = useState(() => days());
  const page = home ? "home" : p.page;
  const { points, badge, missed, helped, alone } = results(p);
  const step = steps[p.index];
  const task = p.extra ? step.extra : step.main;
  const id = String(p.index) + (p.extra ? "-extra" : "");
  const attempt = p.answers[id];
  const ok = attempt && correct(attempt.value, task.answer);
  function change(update: Partial<Progress>) {
    set({ ...p, ...update });
  }
  function submit(value: string) {
    change({ answers: { ...p.answers, [id]: { value, help: p.hint } } });
  }
  function next() {
    change({
      page: badge ? "finish" : "practice",
      index: badge ? p.index : p.index + 1,
      extra: false,
      hint: false,
    });
  }
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(p));
      save(true);
    } catch {
      save(false);
    }
  }, [p]);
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
                <span>Выполнено шагов</span>
                <strong>{points} из 6</strong>
              </div>
              <div className="bars">
                {steps.map((s, i) => (
                  <div key={s.topic} className={i < points ? "filled" : ""} />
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
            ) : page === "finish" ? (
              <>
                <b>
                  <Star /> Значок «Первый урок»
                </b>
                <h1 tabIndex={-1}>Урок пройден!</h1>
                <strong>{points} из 6 очков</strong>
                {[alone, helped, missed].map((list, i) => (
                  <div key={i}>
                    <h3>
                      {["Самостоятельно", "С помощью", "Что повторить"][i]} ·{" "}
                      {list.length}
                    </h3>
                    {list.map((s) => (
                      <details key={s.topic}>
                        <summary>{s.topic}</summary>
                        {s.main.why}
                      </details>
                    ))}
                  </div>
                ))}
                <button className="primary" onClick={() => show(true)}>
                  На главную
                </button>
              </>
            ) : (
              <>
                <b>
                  {p.extra
                    ? "Ещё один пример"
                    : "Шаг " + (p.index + 1) + " из 6"}
                </b>
                <p>
                  {task.time
                    ? "Послушай и выбери время"
                    : !task.options.length
                      ? "Введи только глагол"
                      : task.answer.includes(" ")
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
                        Правильный ответ — <strong>{task.answer}</strong>
                      </p>
                      {task.why}
                      {task.repeat && (
                        <>
                          <p>Повтори вслух. Можно сказать ещё короче.</p>
                          <Listen phrase={task.repeat} />
                        </>
                      )}
                      <details>
                        <summary>Подробнее</summary>
                        {step.hint}
                      </details>
                    </div>
                    {!ok && !p.extra && (
                      <button
                        onClick={() => change({ extra: true, hint: false })}
                      >
                        Ещё один пример
                      </button>
                    )}
                    <button className="primary" onClick={next}>
                      {badge ? "К итогам" : "Дальше"} <ArrowRight />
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
