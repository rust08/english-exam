import { maximum, totals, lessonAwards } from "./summary";
import { Star, NotebookPen, Medal, RefreshCw } from "lucide-react";
import { awards, type AwardId } from "./achievements";
import { usePrefs } from "./preferences";
import { notes } from "./notes";
import type { Session } from "./useProgress";
export function Badges({
  sessions,
  compact = false,
}: {
  sessions: Session[];
  compact?: boolean;
}) {
  const { prefs } = usePrefs();
  const won = lessonAwards(sessions);
  if (notes.some((n) => prefs[`read.${n.id}`])) won.add("notes");
  const icons = {
    first: Star,
    solo: Medal,
    notes: NotebookPen,
    retry: RefreshCw,
  };
  const keys = Object.keys(awards) as AwardId[];
  if (compact && !won.size) return null;
  return (
    <>
      <h3>Мои значки · {won.size}</h3>
      <div className="tiles">
        {keys
          .filter((k) => !compact || won.has(k))
          .map((k) => {
            const Icon = icons[k];
            return (
              <article key={k} className={won.has(k) ? "won" : "goal"}>
                <i>
                  <Icon />
                </i>
                <div>
                  <strong>{awards[k][0]}</strong>
                  <small>{won.has(k) ? "Получено" : awards[k][1]}</small>
                </div>
              </article>
            );
          })}
      </div>
    </>
  );
}
export function Progress({ sessions }: { sessions: Session[] }) {
  const t = totals(sessions);
  return (
    <>
      <h1>Мой прогресс</h1>
      <div className="stats">
        {[
          ["Завершено уроков", t.completed],
          ["Баллы за активность", t.points],
          ["Темы для повторения", t.review],
        ].map(([label, n]) => (
          <div key={label}>
            <strong>{n}</strong>
            {label}
          </div>
        ))}
      </div>
      <small>
        Максимум за доступные уроки · {maximum(sessions.map((s) => s.lesson))}.
        Баллы учитывают выполненные задания. Оценка на экзамене от них не
        зависит.
      </small>
      {sessions.map(({ lesson, p, result, engine, restored }) => (
        <section className="paper" key={lesson.id}>
          <h3>{lesson.intro.title}</h3>
          <small>
            {restored
              ? "Завершено · отметка восстановлена"
              : p.review
                ? "Повторение ошибок"
                : p.original
                  ? "Повторное прохождение"
                  : "Первое прохождение"}
          </small>
          {lesson.exam && (
            <small>
              Активность за все сдачи · {result.points} из {lesson.steps.length}
              {p.page === "finish" && !p.review && " · Тест сдан"}
            </small>
          )}
          {restored && !result.completed ? (
            <p>Подробные ответы пока не загружены.</p>
          ) : (
            <Breakdown r={result} exam={lesson.exam} />
          )}
          {p.original && (
            <details>
              <summary>Первое прохождение</summary>
              <Breakdown
                exam={lesson.exam}
                r={engine.results({ ...p, review: false, answers: p.original })}
              />
            </details>
          )}
        </section>
      ))}
      <Badges sessions={sessions} />
    </>
  );
}
function Breakdown({ r, exam }: { exam?: boolean; r: Session["result"] }) {
  return (
    <dl>
      {[
        [exam ? "Отвечено" : "Выполнено заданий", r.completed],
        ...(exam
          ? [
              ["Верно", r.alone.length],
              ["Пропущено", r.skipped],
              ["Что повторить", r.missed.length],
            ]
          : []),
        ["Самостоятельно", r.alone.length],
        ["С помощью", r.helped.length],
      ].map(([name, count]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{count}</dd>
        </div>
      ))}
    </dl>
  );
}
