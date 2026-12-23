import { titles } from "./ticket";
import { useSyncExternalStore } from "react";
import { lessons, engines } from "./catalog";
import {
  ticketKey,
  validTickets,
  isDrill,
  validDrill,
} from "./ticketSchema.mjs";
type Data = Record<string, string>;
const link = "kamchatka.cloud.v1",
  prefix = "kamchatka.diary.v1.";
type Account = { code: string; base: Data };
function account(): Account | null {
  try {
    return JSON.parse(localStorage.getItem(link) || "null");
  } catch {
    return null;
  }
}
export function snapshot() {
  const data: Data = {};
  for (const l of lessons) {
    const raw =
      localStorage.getItem(l.storage) ??
      (l.legacy ? localStorage.getItem(l.legacy) : null);
    if (!raw) continue;
    const p = engines[l.id].restore(raw);
    if (!p.revision && p.page === "home" && !Object.keys(p.answers).length)
      continue;
    let draft;
    if (l.exam && p.page === "practice" && !p.review) {
      try {
        const d = JSON.parse(
          localStorage.getItem(l.storage + ".draft") || "null",
        );
        if (
          d?.id === l.steps[p.index].id + "." + p.revision &&
          typeof d.value === "string"
        )
          draft = d;
      } catch {}
    }
    data[l.id] = JSON.stringify({ raw, draft });
  }
  for (const k of Object.keys(localStorage)) {
    if (isDrill(k)) {
      const item = localStorage.getItem(k);
      if (item && validDrill(item)) data[k] = item;
    }
    if (
      k.startsWith(prefix) &&
      /^(star|read|copied)\.[\w-]+$/.test(k.slice(prefix.length))
    )
      data[k.slice(prefix.length)] =
        localStorage.getItem(k) === "true" ? "true" : "false";
  }
  const tickets = localStorage.getItem(ticketKey);
  if (tickets && validTickets(tickets)) data[ticketKey] = tickets;
  return data;
}
export function unpack(id: string, value: string) {
  const { raw, draft } = JSON.parse(value);
  if (typeof raw !== "string") throw Error();
  const p = engines[id].restore(raw);
  if (!p.revision && p.page === "home" && !Object.keys(p.answers).length)
    throw Error();
  return { raw, draft, p };
}
export function detail(id: string, value: string) {
  if (isDrill(id)) {
    const [answer, status] = JSON.parse(value);
    return (
      (answer || "Без ответа") +
      " · " +
      (
        {
          draft: "черновик",
          self: "самопроверка",
          matched: "совпало",
          repeat: "повторить",
        } as Record<string, string>
      )[status]
    );
  }
  if (id === ticketKey) {
    const t = JSON.parse(value).current;
    return t
      ? t.stories.map((id: string) => titles[id]).join(" · ") +
          " · " +
          Object.values(t.answers).filter((v) => String(v).trim()).length +
          " фраз" +
          (t.done ? " · сдан" : "")
      : "Тренировка";
  }
  const { p, draft } = unpack(id, value);
  return (
    engines[id].results(p).points +
    " б. · " +
    (p.page === "finish" ? "завершено" : "шаг " + (p.index + 1)) +
    (draft ? " · черновик" : "")
  );
}
export function apply(key: string, value: string) {
  const l = lessons.find((l) => l.id === key);
  if (isDrill(key)) {
    if (validDrill(value)) {
      localStorage.setItem(key, value);
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }
  } else if (key === ticketKey) {
    if (validTickets(value)) {
      localStorage.setItem(key, value);
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }
  } else if (l) {
    const { raw, draft } = unpack(key, value);
    if (l.exam) {
      if (draft)
        localStorage.setItem(l.storage + ".draft", JSON.stringify(draft));
      else localStorage.removeItem(l.storage + ".draft");
      sessionStorage.removeItem(l.storage + ".draft");
    }
    localStorage.setItem(l.storage, raw);
    window.dispatchEvent(new StorageEvent("storage", { key: l.storage }));
    if (l.exam)
      window.dispatchEvent(
        new StorageEvent("storage", { key: l.storage + ".draft" }),
      );
  } else if (/^(star|read|copied)\.[\w-]+$/.test(key)) {
    localStorage.setItem(prefix + key, value);
    window.dispatchEvent(new StorageEvent("storage", { key: prefix + key }));
  }
}
async function api(action: string, code: string, data?: Data, tag?: string) {
  const r = await fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Course-Key": code },
    body: JSON.stringify({ action, data, tag }),
    cache: "no-store",
    signal: AbortSignal.timeout(16000),
  });
  if (!r.ok) throw Error(String(r.status));
  const out = await r.json();
  if (!out.tag || (action === "read" && !out.data)) throw Error();
  return out;
}
type Conflict = { key: string; here: string; there: string };
const listeners = new Set<() => void>();
let state = {
  code: account()?.code || "",
  message: "",
  conflict: null as Conflict | null,
  busy: false,
  migrate: false,
};
function show(p: Partial<typeof state>) {
  state = { ...state, ...p };
  listeners.forEach((fn) => fn());
}
export function useCloud() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => state,
  );
}
// All local saves are immediate. The first unsent change sets one shared
// deadline across tabs and reloads. Later keystrokes never postpone it.
const interval = 10 * 60_000;
const dueKey = link + ".due";
const waiting = "На устройстве · ожидает отправки";
let timer = 0,
  pending = false;
function deadline() {
  try {
    const at = Number(localStorage.getItem(dueKey));
    return Number.isFinite(at) && at > 0
      ? Math.min(at, Date.now() + interval)
      : 0;
  } catch {
    return 0;
  }
}
function arm(at: number) {
  clearTimeout(timer);
  if (!state.busy && !state.conflict) show({ message: waiting });
  timer = window.setTimeout(
    () => {
      if (!document.hidden) refresh();
    },
    Math.max(0, at - Date.now()),
  );
}
function clearQueue() {
  clearTimeout(timer);
  try {
    localStorage.removeItem(dueKey);
  } catch {}
}
export function schedule() {
  if (!account()) return;
  const at = deadline() || Date.now() + interval;
  try {
    localStorage.setItem(dueKey, String(at));
  } catch {}
  arm(at);
}
export async function sync(join = "", choice?: "here" | "there" | "migrate") {
  if (state.busy) {
    pending = true;
    return;
  }
  const old = state.conflict;
  if (old && !choice && !join && state.code === account()?.code) {
    show({ message: "Выбери попытку в настройках" });
    return;
  }
  clearTimeout(timer);
  show({ busy: true, message: "Синхронизация…" });
  async function run() {
    let a = account();
    if (join && !a) {
      const local = snapshot();
      localStorage.setItem(link + ".backup", JSON.stringify(local));
      if (join === "create") {
        const { code } = await api("create", "", local);
        if (!/^[a-f0-9]{24}$/.test(code)) throw Error();
        a = { code, base: local };
        localStorage.setItem(link, JSON.stringify(a));
        clearQueue();
        show({ code, message: "Синхронизировано", conflict: null });
        if (JSON.stringify(snapshot()) !== JSON.stringify(local))
          pending = true;
        return;
      }
      a = { code: join, base: {} };
    }
    if (!a) return;
    const { code, base } = a;
    if (choice === "migrate" && state.migrate && state.code === code && !join) {
      const current = snapshot();
      if (!Object.keys(current).length) throw Error("empty");
      localStorage.setItem(link + ".beforeMove", JSON.stringify(current));
      await api("migrate", code, current);
      if (account()?.code !== code) return;
      localStorage.setItem(link, JSON.stringify({ code, base: current }));
      clearQueue();
      show({ migrate: false, message: "Синхронизировано", conflict: null });
      if (JSON.stringify(snapshot()) !== JSON.stringify(current))
        pending = true;
      return;
    }
    const { data, tag }: { data: Data; tag: string } = await api("read", code);
    if (!join && account()?.code !== code) return;
    show({ migrate: false });
    const local = snapshot(),
      merged = { ...data };
    for (const key of Object.keys(data))
      if (key.startsWith("lesson-")) unpack(key, data[key]);
    for (const [key, here] of Object.entries(local)) {
      const there = data[key];
      if (here === there) continue;
      if (there && base[key] === here) {
        // A device with an older cloud baseline may be the only remaining
        // copy of a completed lesson. Never downgrade it silently.
        if (!key.startsWith("lesson-")) continue;
        const engine = engines[key];
        const saved = engine.results(unpack(key, here).p);
        const incoming = engine.results(unpack(key, there).p);
        if (saved.points <= incoming.points && (!saved.badge || incoming.badge))
          continue;
      }
      if (
        there &&
        (key.startsWith("lesson-") ||
          (isDrill(key) && validDrill(there)) ||
          (key === ticketKey && validTickets(there))) &&
        base[key] !== there
      ) {
        if (
          old?.key !== key ||
          old.here !== here ||
          old.there !== there ||
          !choice
        ) {
          localStorage.setItem(link, JSON.stringify(a));
          // Recheck the unresolved conflict immediately after a page reload.
          localStorage.setItem(dueKey, "1");
          show({
            code,
            conflict: { key, here, there },
            message: "Выбери попытку в настройках",
          });
          return;
        }
        localStorage.setItem(
          link + ".backup." + key,
          JSON.stringify({ here, there }),
        );
        if (choice === "there") {
          base[key] = here;
          continue;
        }
        base[key] = there;
      }
      merged[key] = here;
    }
    if (Object.keys(merged).some((k) => data[k] !== merged[k]))
      await api("write", code, merged, tag);
    if (!join && account()?.code !== code) return;
    const now = snapshot();
    if (join) localStorage.setItem(link, JSON.stringify(a));
    for (const [key, value] of Object.entries(merged)) {
      if (now[key] === local[key] && value !== local[key]) apply(key, value);
    }
    localStorage.setItem(link, JSON.stringify({ code, base: merged }));
    clearQueue();
    if (JSON.stringify(now) !== JSON.stringify(local)) pending = true;
    show({
      code,
      message: pending ? "Сохраняю…" : "Синхронизировано",
      conflict: null,
    });
  }
  try {
    if (navigator.locks) await navigator.locks.request(link, run);
    else await run();
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === "409") {
      window.setTimeout(() => {
        if (account() && !state.busy && !state.conflict) void sync();
      }, 1500);
    }
    show({
      migrate: msg === "410" && !!account() && !join,
      message:
        msg === "empty"
          ? "На этом устройстве пока нет результатов."
          : msg === "410" && !join
            ? "Нужно перенести прогресс. Открой настройки на устройстве с последними результатами."
            : msg === "404" || msg === "410"
              ? "Код не найден. Проверь его."
              : msg === "409"
                ? "Обновляю…"
                : "Нет связи с облаком. Сохрани копию в настройках и повтори позже.",
    });
  } finally {
    show({ busy: false });
    if (pending) {
      pending = false;
      schedule();
    }
  }
}
export function disconnect() {
  if (state.busy) return;
  localStorage.removeItem(link);
  clearQueue();
  show({
    code: "",
    migrate: false,
    message: "Устройство отключено. Прогресс остался здесь.",
    conflict: null,
  });
}
function refresh() {
  const code = account()?.code || "";
  if (code !== state.code) show({ code, conflict: null, message: "" });
  if (!code || state.busy || state.conflict) return;
  const at = deadline();
  if (at > Date.now()) arm(at);
  else void sync();
}
window.addEventListener("storage", (e) => {
  if (e.key === link && account()?.code !== state.code) refresh();
  if (e.key === dueKey && account()) {
    if (deadline()) arm(deadline());
    else {
      clearTimeout(timer);
      if (!state.busy && !state.conflict && state.message === waiting)
        show({ message: "Синхронизировано" });
    }
  }
});
window.addEventListener("online", () => {
  if (account() && !state.busy && !state.conflict) void sync();
});
window.addEventListener("focus", refresh);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
setInterval(() => {
  if (!document.hidden) refresh();
}, interval);
refresh();
