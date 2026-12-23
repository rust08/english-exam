import { moduleStatus, lessonStats } from "./summary";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, BookOpen } from "lucide-react";
import type { Session } from "./useProgress";
import { course } from "./catalog";
export function Course({ sessions }: { sessions: Session[] }) {
  const navigate = useNavigate();
  return (
    <>
      <h1>Карта курса</h1>
      <p>От первых фраз до перевода ситуаций по пособию КамчатГТУ.</p>
      <div className="modules">
        {course.map((m, i) => {
          const available = sessions.filter((s) =>
            m.lessonIds.includes(s.lesson.id),
          );
          const completed = available.filter(
            (s) => s.result.badge || s.restored,
          ).length;
          const active = available.some((s) => s.p.page !== "home");
          return (
            <section className="paper" key={m.id}>
              <div className="between">
                <i>{String(i + 1).padStart(2, "0")}</i>
                <b>
                  {moduleStatus(
                    m.contentComplete,
                    available.length,
                    completed,
                    active,
                  )}
                </b>
              </div>
              <h3 lang="en">{m.title}</h3>
              <p>{m.description}</p>
              <small>{m.source}</small>
              {m.id === "final" && (
                <button
                  className="primary"
                  onClick={() => navigate("/tickets")}
                >
                  Перевод ситуаций
                </button>
              )}
              {available.length > 0 && (
                <>
                  <small>
                    Завершено уроков из доступных · {completed} из{" "}
                    {available.length}.
                    {!m.contentComplete &&
                      " Это прогресс по доступным занятиям."}
                  </small>
                  {available.map((session) => {
                    const { lesson, p, result } = session;
                    const { main, total, practice } = lessonStats(session);
                    return (
                      <Link
                        key={lesson.id}
                        className="task"
                        to={"/lesson/" + lesson.id}
                      >
                        <BookOpen />
                        <div>
                          {lesson.intro.title}
                          {session.restored ? (
                            <small>Завершено · отметка восстановлена</small>
                          ) : (
                            <small>
                              {result.badge
                                ? "Завершено"
                                : p.page === "home"
                                  ? "Доступно"
                                  : "В процессе"}{" "}
                              · {main} из {total} шагов
                            </small>
                          )}
                          {practice && (
                            <small>
                              {practice.label} · {practice.done} из{" "}
                              {practice.total}
                            </small>
                          )}
                        </div>
                        <ChevronRight />
                      </Link>
                    );
                  })}
                </>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
