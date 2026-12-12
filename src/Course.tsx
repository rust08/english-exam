import { Link } from "react-router-dom";
import { ChevronRight, BookOpen } from "lucide-react";
import type { Session } from "./useProgress";
import { course } from "./catalog";
export function Course({ sessions }: { sessions: Session[] }) {
  return (
    <>
      <h1>Карта курса</h1>
      <p>От первых фраз до итогового теста по пособию КамчатГТУ.</p>
      <div className="modules">
        {course.map((m, i) => {
          const available = sessions.filter((s) =>
            m.lessonIds.includes(s.lesson.id),
          );
          const completed = available.filter((s) => s.result.badge).length;
          const active = available.some((s) => s.p.page !== "home");
          return (
            <section className="paper" key={m.id}>
              <div className="between">
                <i>{String(i + 1).padStart(2, "0")}</i>
                <b>
                  {!available.length
                    ? "В подготовке"
                    : active
                      ? "В процессе"
                      : "Доступно"}
                </b>
              </div>
              <h3 lang="en">{m.title}</h3>
              <p>{m.description}</p>
              <small>{m.source}</small>
              {available.length > 0 && (
                <>
                  <small>
                    Завершено уроков из доступных · {completed} из{" "}
                    {available.length}. Модуль будет дополнен.
                  </small>
                  {available.map(({ lesson, p, result }) => (
                    <Link
                      key={lesson.id}
                      className="task"
                      to={"/lesson/" + lesson.id}
                    >
                      <BookOpen />
                      <div>
                        {lesson.intro.title}
                        <small>
                          {p.page === "finish"
                            ? "Завершено"
                            : p.page === "home"
                              ? "Доступно"
                              : "В процессе"}{" "}
                          · {result.completed} из {p.queue.length} шагов
                        </small>
                      </div>
                      <ChevronRight />
                    </Link>
                  ))}
                </>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
