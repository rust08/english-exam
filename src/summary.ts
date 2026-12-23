import type { Session } from "./useProgress";
import type { AwardId } from "./achievements";
type Stats = Pick<Session, "result" | "pending" | "restored">;
export function totals(sessions: Stats[]) {
  return sessions.reduce(
    (sum, { result, pending, restored }) => ({
      points: sum.points + result.points,
      completed: sum.completed + Number(result.badge || !!restored),
      review: sum.review + pending.length,
    }),
    { points: 0, completed: 0, review: 0 },
  );
}
export function moduleStatus(
  complete: boolean,
  count: number,
  completed: number,
  started: boolean,
) {
  if (!count) return "В подготовке";
  if (completed === count)
    return complete ? "Завершено" : "Доступные уроки пройдены";
  return started || completed ? "В процессе" : "Доступно";
}
export function lessonStats({ lesson, result, p }: Session) {
  return {
    main: lesson.exam
      ? result.points
      : result.badge
        ? lesson.steps.length
        : p.review
          ? 0
          : result.completed,
    total: lesson.steps.length,
    practice:
      p.review || p.original
        ? {
            done: result.completed,
            total: p.queue.length,
            label: p.review
              ? p.page === "finish"
                ? "Последнее повторение"
                : "Повторение"
              : "Повторное прохождение",
          }
        : null,
  };
}
export function lessonAwards(sessions: Session[]) {
  const won = new Set<AwardId>();
  for (const { p, result, engine } of sessions) {
    if (result.badge) won.add("first");
    for (const id of engine.earned(p)) won.add(id);
  }
  return won;
}

export function maximum(lessons: { steps: unknown[] }[]) {
  return lessons.reduce((n, l) => n + l.steps.length, 0);
}
