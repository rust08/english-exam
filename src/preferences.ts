import { schedule } from "./cloud";
import { createContext, useContext, useEffect, useState } from "react";
const defaults = { voice: "", speed: 0.83, reduced: false };
type Prefs = typeof defaults &
  Record<`star.${string}` | `copied.${string}` | `read.${string}`, boolean>;
const prefix = "kamchatka.diary.v1.";
function read() {
  const prefs: Prefs = { ...defaults };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(prefix)) continue;
      const name = k.slice(prefix.length);
      const v = localStorage.getItem(k);
      if (name === "speed" && Number(v) >= 0.5 && Number(v) <= 1.3)
        prefs.speed = Number(v);
      if (name === "voice" && v) prefs.voice = v;
      if (name === "reduced" || /^(star|copied|read)\.[\w-]+$/.test(name))
        Object.assign(prefs, { [name]: v === "true" });
    }
    return { prefs, saved: true };
  } catch {
    return { prefs, saved: false };
  }
}
export function usePreferences() {
  const [state, set] = useState(read);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key?.startsWith(prefix)) set(read());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    let saved = true;
    try {
      localStorage.setItem(prefix + key, String(value));
      if (key.includes(".")) schedule();
    } catch {
      saved = false;
    }
    set((prev) => ({
      prefs: { ...prev.prefs, [key]: value },
      saved: prev.saved && saved,
    }));
  }
  return { ...state, update };
}
export const Preferences = createContext<ReturnType<
  typeof usePreferences
> | null>(null);
export const usePrefs = () => useContext(Preferences)!;
