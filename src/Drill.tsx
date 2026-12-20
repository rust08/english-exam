import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Listen } from "./Audio";
import { Room } from "./Room";
import { room, phrases, accepts, diagnose } from "./drills";
import { schedule, useCloud } from "./cloud";
import { validDrill } from "./ticketSchema.mjs";

type Entry = [string, "draft" | "matched" | "repeat" | "self"];
const empty: Entry = ["", "draft"];
function read(key: string): Entry {
  const raw = localStorage.getItem(key);
  return raw && validDrill(raw) ? JSON.parse(raw) : empty;
}
export function Drill({ kind }: { kind: "room" | "phrases" }) {
  const scene = kind === "room",
    rows = scene ? room : phrases;
  const key = (i: number) => "drill." + kind + "." + i;
  const [items, set] = useState<Entry[]>(() => {
    try {
      return rows.map((_, i) => read(key(i)));
    } catch {
      return rows.map(() => empty);
    }
  });
  const [i, move] = useState(() =>
    Math.max(
      0,
      items.findIndex(([, s]) => s === "draft"),
    ),
  );
  const [notice, warn] = useState("");
  const [hint, help] = useState(false);
  const [review, show] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const cloud = useCloud();
  const row = rows[i],
    [value, status] = items[i];
  const completed = items.filter(
    ([, s]) => s === "self" || s === "matched",
  ).length;
  const hard = items
    .map(([, s], n) => (s === "repeat" ? n : -1))
    .filter((n) => n >= 0);
  function go(n: number) {
    move(n);
    help(false);
    show(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function receive(e: StorageEvent) {
      const n = rows.findIndex((_, j) => key(j) === e.key);
      if (n < 0) return;
      try {
        const next = read(key(n));
        set((old) => old.map((v, j) => (j === n ? next : v)));
        if (n === i) {
          show(false);
          help(false);
          warn("Ответ обновлён на другом устройстве.");
        }
      } catch {
        warn("Не удалось загрузить ответ.");
      }
    }
    window.addEventListener("storage", receive);
    return () => window.removeEventListener("storage", receive);
  }, [i, kind]);
  function record(next: Entry) {
    try {
      if (
        JSON.stringify(read(key(i))) !== JSON.stringify(items[i]) &&
        !notice.includes("памяти")
      ) {
        const fresh = read(key(i));
        set(items.map((v, n) => (n === i ? fresh : v)));
        warn("Ответ изменился в другой вкладке. Проверь его.");
        show(false);
        return false;
      }
      localStorage.setItem(key(i), JSON.stringify(next));
      schedule();
      warn("");
    } catch {
      warn("Ответ только в памяти. При закрытии вкладки он потеряется.");
    }
    set(items.map((v, n) => (n === i ? next : v)));
    return true;
  }
  function check() {
    if (!record([value, accepts(row, value) ? "matched" : "repeat"])) return;
    show(true);
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <div className="tickets drills">
      <Link className="back" to="/tickets">
        <ChevronLeft size={18} />К ситуациям
      </Link>
      <h1>{scene ? "Где что находится" : "Устойчивые выражения"}</h1>
      <details className="guide">
        <summary>
          {scene
            ? "Как описать положение предмета"
            : "Как запоминать выражения"}
        </summary>
        {scene ? (
          <>
            <p>
              Сначала найди предмет, о котором говоришь. Потом найди ориентир.
              Для знакомого предмета скажи{" "}
              <b>The cat is to the left of the box.</b> Кот слева от коробки.
            </p>
            <p>
              Когда впервые называешь предмет, начни с{" "}
              <b>There is a cat to the left of the box.</b> Слева от коробки
              кот. Если котов два, скажи There are two cats.
            </p>
            <p>
              On the left — слева. To the left of the box — слева от коробки.
              Направо будет right. Чтобы проверить себя, поменяй предметы
              местами. Теперь коробка справа от кота.
            </p>
          </>
        ) : (
          <p>
            Запоминай целиком связку слов. Например, listen to music — слушать
            музыку. Меняй время у глагола, сохраняя предлог. I listened to music
            yesterday. — Вчера я слушала музыку.
          </p>
        )}
      </details>
      <section className="paper">
        <div className="between">
          <b>
            {i + 1} из {rows.length}
          </b>
          <small>Готово · {completed}</small>
        </div>
        {scene && i < 8 ? (
          <Room index={i} />
        ) : (
          <p className="stage">
            {scene
              ? i < 10
                ? "Вчера · до перестановки"
                : "Завтра · после перестановки"
              : i < 4
                ? "Каждый день"
                : i < 9
                  ? "Учёба и экзамены"
                  : "Возможности и обязанности"}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) check();
          }}
        >
          <label htmlFor="sentence">{row[0]}</label>
          <textarea
            id="sentence"
            aria-label="Перевод"
            rows={2}
            maxLength={300}
            value={value}
            lang="en"
            spellCheck={false}
            autoCapitalize="sentences"
            autoCorrect="off"
            placeholder="Переведи на английский"
            enterKeyHint="done"
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                if (value.trim()) {
                  e.currentTarget.blur();
                  check();
                }
              }
            }}
            onChange={(e) => {
              show(false);
              record([e.target.value, "draft"]);
            }}
          />
          <small role="status">
            {notice ||
              (cloud.code
                ? cloud.message
                : value
                  ? "Сохранено на устройстве"
                  : "")}
          </small>
          {cloud.conflict && (
            <Link to="/settings">Выбрать попытку в настройках</Link>
          )}
          <div className="row">
            <button className="primary" disabled={!value.trim()}>
              Проверить
            </button>
            <button type="button" onClick={() => help(!hint)}>
              Подсказка
            </button>
          </div>
        </form>
        {hint && !review && (
          <div className="guide">
            <Listen phrase={row[2]} />
            <p>{row[3]}</p>
            <button onClick={check}>Разобрать пример</button>
          </div>
        )}
        {review && (
          <div ref={panel} className="breakdown" role="status">
            <b>
              {status === "matched"
                ? "Совпало"
                : status === "self"
                  ? "По смыслу верно"
                  : !value.trim()
                    ? "Пример"
                    : diagnose(row, value) || "Сверь с примером"}
            </b>
            <Listen phrase={row[1]} />
            <p>
              {row[2]} — {row[3]}
            </p>
            <p>{row[4]}</p>
            {status === "repeat" && value.trim() && !diagnose(row, value) && (
              <button onClick={() => record([value, "self"])}>
                По смыслу верно
              </button>
            )}
            {status === "repeat" && (
              <button
                onClick={() => {
                  record(["", "repeat"]);
                  show(false);
                  help(false);
                  document.getElementById("sentence")?.focus();
                }}
              >
                Ещё раз
              </button>
            )}
          </div>
        )}
        <div className="between">
          <button disabled={i === 0} onClick={() => go(i - 1)}>
            <ChevronLeft size={16} />
            Назад
          </button>
          <button onClick={() => go((i + 1) % rows.length)}>
            {i === rows.length - 1 ? "С начала" : "Дальше"}
            <ChevronRight size={16} />
          </button>
        </div>
      </section>
      {hard.length > 0 && (
        <button onClick={() => go(hard.find((n) => n > i) ?? hard[0])}>
          Повторить трудные · {hard.length}
        </button>
      )}
      <details className="guide">
        <summary>Все фразы для повторения</summary>
        {rows.map((r, n) => (
          <button key={r[0]} className="line6" onClick={() => go(n)}>
            <span>{n + 1}</span>
            {r[2]} — {r[3]}
            {items[n][1] === "repeat" ? " · повторить" : ""}
          </button>
        ))}
      </details>
      <Link className="back" to={scene ? "/tickets/phrases" : "/tickets/room"}>
        {scene ? "Устойчивые выражения" : "Где что находится"}
        <ChevronRight />
      </Link>
    </div>
  );
}
