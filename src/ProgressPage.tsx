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
  const won = new Set<AwardId>();
  for (const { p, result, engine } of sessions) {
    if (result.badge) won.add("first");
    for (const award of engine.earned(p)) won.add(award);
  }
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
export function totals(sessions: Session[]) {
  return sessions.reduce(
    (sum, { result, pending }) => ({
      points: sum.points + result.points,
      completed: sum.completed + Number(result.badge),
      review: sum.review + pending.length,
    }),
    { points: 0, completed: 0, review: 0 },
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
        Баллы учитывают выполненные задания. Оценка на экзамене от них не
        зависит.
      </small>
      {sessions.map(({ lesson, p, result, engine }) => (
        <section className="paper" key={lesson.id}>
          <h3>{lesson.intro.title}</h3>
          <small>
            {p.review
              ? "Повторение ошибок"
              : p.original
                ? "Повторное прохождение"
                : "Первое прохождение"}
          </small>
          <Breakdown r={result} />
          {p.original && (
            <details>
              <summary>Первое прохождение</summary>
              <Breakdown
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
function Breakdown({ r }: { r: Session["result"] }) {
  return (
    <dl>
      {[
        ["Выполнено заданий", r.completed],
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
