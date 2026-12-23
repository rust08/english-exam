import { useRef, useState } from "react";
import { snapshot, unpack, apply, schedule, useCloud, detail } from "./cloud";
import { lessons, engines } from "./catalog";
import {
  validTickets,
  ticketKey,
  isDrill,
  validDrill,
} from "./ticketSchema.mjs";

type Data = ReturnType<typeof snapshot>;
function stats(data: Data) {
  let points = 0,
    done = 0,
    copied = 0;
  for (const [k, v] of Object.entries(data)) {
    if (typeof v !== "string") throw Error();
    const l = lessons.find((l) => l.id === k);
    if (l) {
      const { p, draft } = unpack(k, v);
      if (
        draft !== undefined &&
        (!l.exam ||
          draft?.id !== l.steps[p.index].id + "." + p.revision ||
          typeof draft.value !== "string")
      )
        throw Error();
      const r = engines[k].results(p);
      points += r.points;
      if (r.badge) done++;
    } else if (
      k === ticketKey
        ? !validTickets(v)
        : isDrill(k)
          ? !validDrill(v)
          : !/^(star|read|copied)\.[\w-]{1,60}$/.test(k) ||
            !["true", "false"].includes(v)
    )
      throw Error();
    if (k.startsWith("copied.") && v === "true") copied++;
  }
  return (
    "Уроков с ответами пройдено — " +
    done +
    " · Баллы — " +
    points +
    " · Переписано — " +
    copied
  );
}
async function digest(data: Data) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(data)),
  );
  return Array.from(new Uint8Array(bytes))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
async function save(data: Data) {
  stats(data);
  const date = new Date().toISOString();
  const blob = new Blob(
    [
      JSON.stringify({
        format: "english-exam-v1",
        date,
        data,
        checksum: await digest(data),
      }),
    ],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "english-" + date.slice(0, 19).replaceAll(":", "-") + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
type Preview = { here: Data; file: Data; summary: string; conflicts: string[] };
export function Backup() {
  const input = useRef<HTMLInputElement>(null);
  const [message, say] = useState("");
  const [preview, set] = useState<Preview>();
  const [replace, choose] = useState<string[]>([]);
  const { busy, conflict } = useCloud();
  async function open(f: File) {
    set(undefined);
    choose([]);
    say("");
    try {
      if (f.size > 1000000) throw Error();
      const { format, date, data, checksum } = JSON.parse(await f.text());
      if (
        format !== "english-exam-v1" ||
        !data ||
        Array.isArray(data) ||
        typeof data !== "object" ||
        !Object.keys(data).length ||
        checksum !== (await digest(data))
      )
        throw Error();
      const here = snapshot();
      set({
        here,
        file: data,
        summary: new Date(date).toLocaleString("ru") + " · " + stats(data),
        conflicts: Object.keys(data).filter(
          (k) =>
            here[k] !== undefined &&
            here[k] !== data[k] &&
            (k.startsWith("lesson-") || isDrill(k) || k === ticketKey),
        ),
      });
    } catch {
      say("Файл пуст, повреждён или не подходит. Ничего не изменилось.");
    }
  }
  async function restore(p: Preview) {
    function run() {
      if (JSON.stringify(snapshot()) !== JSON.stringify(p.here)) throw Error();
      const writes = Object.entries(p.file).filter(
        ([k, v]) =>
          p.here[k] === undefined ||
          replace.includes(k) ||
          (/^(read|star|copied)\./.test(k) &&
            v === "true" &&
            p.here[k] !== "true"),
      );
      if (!writes.length) {
        say("Все выбранные записи уже здесь.");
        set(undefined);
        return;
      }
      const keys = writes.flatMap(([k]) => {
        const l = lessons.find((l) => l.id === k);
        return l
          ? [l.storage, ...(l.exam ? [l.storage + ".draft"] : [])]
          : [isDrill(k) || k === ticketKey ? k : "kamchatka.diary.v1." + k];
      });
      const prior = keys.map((k) => [k, localStorage.getItem(k)] as const);
      localStorage.setItem("kamchatka.beforeImport", JSON.stringify(p.here));
      try {
        for (const [k, v] of writes) apply(k, v);
      } catch (e) {
        for (const [k, v] of prior) {
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
          window.dispatchEvent(new StorageEvent("storage", { key: k }));
        }
        throw e;
      }
      schedule();
      set(undefined);
      say("Загружено на устройство. " + stats(snapshot()));
    }
    try {
      if (navigator.locks)
        await navigator.locks.request("kamchatka.cloud.v1", run);
      else run();
    } catch {
      set(undefined);
      say(
        "Проверь свободное место и текущий прогресс, затем выбери файл заново.",
      );
    }
  }
  return (
    <section className="card settings sync-panel">
      <h3>Резервная копия</h3>
      <p>
        Сохрани файл в «Файлы» или «Загрузки». В нём есть ответы и отметки,
        личный код остаётся на устройстве. В обычном уроке сначала проверь
        ответ.
      </p>
      <button
        className="primary"
        onClick={async () => {
          try {
            const data = snapshot();
            if (!Object.keys(data).length) {
              say("Здесь ещё нет сохранений.");
              return;
            }
            await save(data);
            say("Проверь загрузку файла. " + stats(data));
          } catch {
            say("Не удалось создать файл. Не очищай данные сайта.");
          }
        }}
      >
        Скачать копию
      </button>
      <input
        hidden
        style={{ display: "none" }}
        type="file"
        ref={input}
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void open(f);
        }}
      />
      <button onClick={() => input.current?.click()}>Выбрать файл</button>
      {preview && (
        <div className="sync-choice">
          <strong>В файле</strong>
          <p>{preview.summary}</p>
          <p>
            Добавятся недостающие записи и отметки. Если результаты отличаются,
            по умолчанию останется вариант с этого устройства.
          </p>
          {preview.conflicts.map((k) => (
            <label key={k} className="check">
              <input
                type="checkbox"
                checked={replace.includes(k)}
                onChange={(e) =>
                  choose(
                    e.target.checked
                      ? [...replace, k]
                      : replace.filter((x) => x !== k),
                  )
                }
              />
              <span>
                Заменить{" "}
                {k.startsWith("lesson-")
                  ? "урок " + k.slice(-2)
                  : k === ticketKey
                    ? "билеты"
                    : "ответ тренажёра " + (Number(k.split(".")[2]) + 1)}
                <br />
                Здесь · {detail(k, preview.here[k])}
                <br />В файле · {detail(k, preview.file[k])}
              </span>
            </label>
          ))}
          {conflict && <p>Сначала выбери общую попытку выше.</p>}
          <button
            disabled={busy || !!conflict}
            onClick={() => void restore(preview)}
          >
            Загрузить на устройство
          </button>
          <button onClick={() => set(undefined)}>Отмена</button>
        </div>
      )}
      <strong role="status">{message}</strong>
    </section>
  );
}
