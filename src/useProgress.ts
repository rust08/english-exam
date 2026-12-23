import { schedule } from "./cloud";
import { useState, useEffect } from "react";
import { lessons, engines, type Lesson } from "./catalog.ts";
import { confirmAwards, type Progress } from "./progress.ts";
function read(l: Lesson) {
  return engines[l.id].restore(
    localStorage.getItem(l.storage) ??
      (l.legacy ? localStorage.getItem(l.legacy) : null),
  );
}
function load(l: Lesson) {
  try {
    return { p: read(l), saved: true };
  } catch {
    return { p: engines[l.id].initial, saved: false };
  }
}
export function useProgress(marked = false) {
  const [state, set] = useState(() =>
    Object.fromEntries(lessons.map((l) => [l.id, load(l)])),
  );
  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event?.key?.endsWith(".draft")) return;
      for (const l of lessons) {
        const current = load(l);
        if (current.saved)
          set((prev) =>
            current.p.revision > prev[l.id].p.revision ||
            (event?.key === l.storage &&
              !!localStorage.getItem("kamchatka.cloud.v1") &&
              JSON.stringify(current.p) !== JSON.stringify(prev[l.id].p))
              ? { ...prev, [l.id]: current }
              : prev,
          );
      }
    }
    window.addEventListener("storage", sync);
    sync();
    return () => window.removeEventListener("storage", sync);
  }, []);
  return lessons.map((lesson) => {
    const { id, storage } = lesson;
    const engine = engines[id];
    const { p, saved } = state[id];
    async function change(
      update: Partial<Progress>,
      isCurrent?: () => boolean,
    ) {
      const attempt = { ...p, ...update, revision: p.revision + 1 };
      const next = confirmAwards({
        ...attempt,
        earned: engine.earned(attempt),
      });
      function publish(value: Progress, ok: boolean) {
        set((prev) => ({ ...prev, [id]: { p: value, saved: ok } }));
      }
      function commit() {
        const current = read(lesson);
        if (current.revision > p.revision) {
          publish(current, true);
          return;
        }
        if (isCurrent && !isCurrent()) return;
        localStorage.setItem(storage, JSON.stringify(next));
        schedule();
        publish(next, true);
      }
      try {
        if (navigator.locks) await navigator.locks.request(storage, commit);
        else commit();
      } catch {
        publish(next, false);
      }
    }
    const result = engine.results(p);
    return {
      ...(marked && !result.badge && (id === "lesson-02" || id === "lesson-03")
        ? { restored: true }
        : {}),
      lesson,
      p,
      saved,
      change,
      engine,
      result,
      pending: engine.pending(p),
    };
  });
}
export type Session = ReturnType<typeof useProgress>[number];
