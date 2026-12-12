import { useState, useEffect } from "react";
import { initial, restore, type Progress } from "./progress.ts";
const key = "kamchatka.lesson1.v2";
function read() {
  return restore(
    localStorage.getItem(key) ?? localStorage.getItem("kamchatka.lesson1.v1"),
  );
}
function load() {
  try {
    return { p: read(), saved: true };
  } catch {
    return { p: initial, saved: false };
  }
}
export function useProgress() {
  const [{ p, saved }, set] = useState(load);
  useEffect(() => {
    function sync() {
      const current = load();
      if (current.saved)
        set((prev) => (current.p.revision > prev.p.revision ? current : prev));
    }
    window.addEventListener("storage", sync);
    sync();
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function change(update: Partial<Progress>) {
    const next = { ...p, ...update, revision: p.revision + 1 };
    function commit() {
      // Re-read inside the lock even if the storage event hasn't arrived yet.
      const current = read();
      if (current.revision > p.revision) {
        set({ p: current, saved: true });
        return;
      }
      localStorage.setItem(key, JSON.stringify(next));
      set({ p: next, saved: true });
    }
    try {
      if (navigator.locks) await navigator.locks.request(key, commit);
      else commit();
    } catch {
      set({ p: next, saved: false });
    }
  }
  return { p, saved, change };
}
