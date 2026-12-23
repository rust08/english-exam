import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Sun,
  Clock3,
  ArrowRight,
  Headphones,
  PencilLine,
  Award,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { notes } from "./notes";
import art from "./cat.svg";
import { days } from "./progress";
import { totals } from "./summary";
import { Badges } from "./ProgressPage";
import { usePrefs } from "./preferences";
import type { Session } from "./useProgress";
export function Today({ sessions }: { sessions: Session[] }) {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      timeZone: "Asia/Kamchatka",
    }).format(now),
  );
  const greeting =
    hour < 5
      ? "Доброй ночи"
      : hour < 12
        ? "Доброе утро"
        : hour < 18
          ? "Добрый день"
          : "Добрый вечер";
  const left = days(now);
  const unit = {
    one: "день",
    few: "дня",
    many: "дней",
    other: "дней",
    zero: "дней",
    two: "дня",
  }[new Intl.PluralRules("ru").select(left)];
  const current =
    sessions.find(
      (s) => !s.restored && s.p.page !== "home" && s.p.page !== "finish",
    ) ??
    sessions.find((s) => !s.restored && s.p.page === "home") ??
    sessions[sessions.length - 1];
  const { lesson, p, result } = current;
  const marked =
    lesson.exam && !p.review
      ? Object.values(p.sheet ?? {}).filter(Boolean).length
      : result.completed;
  const done = p.page === "finish";
  const { prefs } = usePrefs();
  const t = totals(sessions);
  const path = "/lesson/" + lesson.id;
  const note = "/notes/" + lesson.note;
  const go = useNavigate();
  const copied = prefs[`copied.${lesson.note}`];
  return (
    <>
      <div className="between welcome">
        <div>
          <h1>
            {greeting}! <Sun />
          </h1>
          <span className="date">
            <CalendarDays />
            Экзамен · 20 января 2027
          </span>
        </div>
        <span className="pill">
          До экзамена {left} {unit}
        </span>
      </div>
      <Link className="paper task ticket-entry" to="/tickets">
        <PencilLine />
        <strong>Перевод ситуаций</strong>
        <span>К экзамену · 3–4 ситуации</span>
        <ChevronRight />
      </Link>
      <section className="hero">
        <div className="meta">
          <b>
            {done
              ? "Занятие завершено"
              : p.review
                ? "Повторение"
                : "Урок " +
                  String(sessions.indexOf(current) + 1).padStart(2, "0")}
          </b>
          {!done && !p.review && (
            <>
              <Clock3 />
              {lesson.minutes} минут
            </>
          )}
        </div>
        <h2>{lesson.intro.title}</h2>
        <img src={art} alt="" />
        {done ? (
          <p>
            Все доступные уроки пройдены.{" "}
            {t.review
              ? "Можно разобрать ошибки."
              : "Можно вернуться к конспекту."}
          </p>
        ) : (
          <>
            <div className="meter">
              <span>
                {p.review
                  ? "Повторение"
                  : p.original
                    ? "Новая попытка"
                    : "Выполнено шагов"}
              </span>
              <strong>
                {marked} из {p.queue.length}
              </strong>
            </div>
            <div className="bars">
              {p.queue.map((k) => (
                <div
                  key={k}
                  className={p.answers[k] || p.sheet?.[k] ? "filled" : ""}
                />
              ))}
            </div>
          </>
        )}
        <button className="primary" onClick={() => go(path)}>
          {done ? "Итоги" : p.page === "home" ? "Начать" : "Продолжить"}{" "}
          <ArrowRight />
        </button>
      </section>
      <div className="dashboard">
        <section>
          <h3>План на сегодня</h3>
          <Link className="task" to={done ? "/review" : path}>
            <i>{done ? <RefreshCw /> : <Headphones />}</i>
            <div>
              {done
                ? t.review
                  ? "Разобрать ошибки"
                  : "Повторить урок"
                : p.review
                  ? "Продолжить повторение"
                  : p.page === "home"
                    ? "Послушать и потренироваться"
                    : "Продолжить занятие"}
              <small>{done ? "Практика" : lesson.intro.title}</small>
            </div>
            <ChevronRight />
          </Link>
          <Link className="task" to={note}>
            <i>
              <PencilLine />
            </i>
            <div>
              {copied ? "Открыть конспект" : "Переписать конспект"}
              <small>
                {copied ? "Переписано · " : ""}
                {notes.find((n) => n.id === lesson.note)?.title}
              </small>
            </div>
            <ChevronRight />
          </Link>
        </section>
        <section>
          <h3>Мои результаты</h3>
          <Link className="task" to="/progress">
            <i>
              <Award />
            </i>
            <div>
              Баллы за активность · {t.points}
              <small>Завершено уроков · {t.completed}</small>
            </div>
            <ChevronRight />
          </Link>
          <Link className="task" to="/review">
            <i>
              <RefreshCw />
            </i>
            <div>
              <strong>К повторению · {t.review}</strong>
              <small>{t.review ? "Темы с ошибками" : "Пока нет заданий"}</small>
            </div>
            <ChevronRight />
          </Link>
        </section>
      </div>
      <Badges compact sessions={sessions} />
    </>
  );
}
