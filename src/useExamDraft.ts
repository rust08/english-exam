import { schedule } from "./cloud";
import { useEffect, useRef, useState } from "react";
import type { Session } from "./useProgress";

function decode(raw: string | null, id: string): string | undefined {
  try {
    const draft = JSON.parse(raw || "null");
    if (draft?.id === id && typeof draft.value === "string") return draft.value;
  } catch {
    // Ignore a damaged draft without touching the submitted answers.
  }
}

// Exam remounts on every committed revision. Typing never changes the revision,
// awards, activity or answer sheet. An empty string is an intentional edit.
export function useExamDraft({ lesson, p, saved, engine }: Session) {
  const step = lesson.steps[p.index];
  const key = lesson.storage + ".draft";
  const id = step.id + "." + p.revision;
  const text = step.main.kind === "input";
  const committed = p.sheet?.[step.id];
  const [initial] = useState(() => {
    let durable, legacy;
    if (text && saved) {
      try {
        durable = decode(localStorage.getItem(key), id);
      } catch {}
      try {
        legacy = decode(sessionStorage.getItem(key), id);
      } catch {}
    }
    return { durable, legacy };
  });
  const last = useRef(initial.durable);
  const [value, setValue] = useState(
    initial.durable ?? initial.legacy ?? committed ?? "",
  );
  const [status, setStatus] = useState(
    !saved
      ? "failed"
      : initial.durable !== undefined || committed
        ? "saved"
        : "idle",
  );

  function receive(next: string) {
    last.current = next;
    setValue(next);
    setStatus("saved");
    try {
      sessionStorage.setItem(key, JSON.stringify({ id, value: next }));
    } catch {}
  }

  function edit(next: string) {
    setValue(next);
    if (!saved) return;
    try {
      const current = engine.restore(localStorage.getItem(lesson.storage));
      if (
        current.revision !== p.revision ||
        current.page !== "practice" ||
        current.index !== p.index ||
        current.review
      ) {
        setStatus("stale");
        return;
      }
      const other = decode(localStorage.getItem(key), id);
      if (other !== undefined && other !== last.current) {
        receive(other);
        return;
      }
      localStorage.setItem(key, JSON.stringify({ id, value: next }));
      schedule();
      receive(next);
    } catch {
      setStatus("failed");
    }
  }

  useEffect(() => {
    if (!text || !saved) return;
    function sync() {
      try {
        const other = decode(localStorage.getItem(key), id);
        if (other !== undefined && other !== last.current) receive(other);
      } catch {
        setStatus("failed");
      }
    }
    window.addEventListener("storage", sync);
    if (initial.durable === undefined && initial.legacy !== undefined)
      edit(initial.legacy);
    else sync();
    return () => window.removeEventListener("storage", sync);
  }, [id]);

  // Recheck inside the progress lock. A storage event may still be queued
  // when another tab moves on or confirms a submission.
  function isCurrent() {
    if (!text || !saved) return true;
    const other = decode(localStorage.getItem(key), id);
    if (
      other === undefined ||
      other === value ||
      (status === "failed" && other === last.current)
    )
      return true;
    receive(other);
    return false;
  }
  return { value, edit, status, isCurrent };
}
