import { useNavigate } from "react-router-dom";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import type { Session } from "./useProgress";
import { totals } from "./ProgressPage";
export function Review({ sessions }: { sessions: Session[] }) {
  const navigate = useNavigate();
  const count = totals(sessions).review;
  return (
    <>
      <h1>Повторение</h1>
      <b>Тем для повторения · {count}</b>
      {!count && (
        <p className="back">
          <CheckCircle2 />
          Пока нет ошибок для повторения.
        </p>
      )}
      {sessions.map(({ lesson, p, engine, change, pending }) => {
        const open = () => navigate("/lesson/" + lesson.id);
        const finished = p.page === "finish";
        async function retry(errors: boolean) {
          await change(engine.restart(p, errors));
          open();
        }
        return (
          <section key={lesson.id} className="paper">
            <h3>{lesson.intro.title}</h3>
            {pending.length > 0 && (
              <ul>
                {pending.map((s) => (
                  <li key={s.id}>{s.topic}</li>
                ))}
              </ul>
            )}
            {!finished ? (
              <>
                <p>
                  {p.review
                    ? "Продолжи разбор на дополнительных примерах."
                    : "После занятия здесь можно будет повторить трудные темы и пройти урок заново."}
                </p>
                <button className="primary" onClick={open}>
                  {p.page === "home"
                    ? "Начать урок"
                    : p.review
                      ? "Продолжить повторение"
                      : "Продолжить урок"}
                </button>
              </>
            ) : (
              <div className="row">
                {pending.length > 0 && (
                  <button className="primary" onClick={() => retry(true)}>
                    <RefreshCw />
                    Повторить ошибки
                  </button>
                )}
                <button onClick={() => retry(false)}>
                  Пройти урок ещё раз
                </button>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
