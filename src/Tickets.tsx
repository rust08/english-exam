import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronRight } from "lucide-react";
import raw from "../docs/dev06/tickets.tsv?raw";
import {
  titles,
  parseBank,
  makeTicket,
  matches,
  reason,
  type Attempt,
  type Diary,
  type Sentence,
} from "./ticket";
import { idsFor, validTickets, ticketKey } from "./ticketSchema.mjs";
import { schedule, useCloud } from "./cloud";
import { Listen } from "./Audio";
import { rules, verbs } from "./revision6";
import "./tickets.css";

const bank = parseBank(raw);
const find = (id: string) => bank.find((t) => t.id === id)!;
const group = (story: string) => bank.filter((t) => t.story === story);
const blank: Diary = { version: 1, repeat: {}, drafts: {}, verbs: {} };
function read() {
  const raw = localStorage.getItem(ticketKey);
  if (!raw) return blank;
  if (validTickets(raw)) return JSON.parse(raw) as Diary;
  // Keep intact attempts and fields when a single local answer is malformed.
  const parsed = JSON.parse(raw);
  if (parsed?.version !== 1) throw Error();
  for (const record of [
    parsed.drafts,
    parsed.current?.answers,
    parsed.first?.answers,
    parsed.last?.answers,
  ]) {
    if (record && typeof record === "object")
      for (const [key, v] of Object.entries(record))
        if (typeof v !== "string" || v.length > 300) delete record[key];
  }
  if (!validTickets(JSON.stringify(parsed))) throw Error();
  return parsed as Diary;
}
function load() {
  try {
    return { data: read(), saved: true };
  } catch {
    return { data: blank, saved: false };
  }
}
function Rule({ tag, start }: { tag: string; start: (ids: string[]) => void }) {
  const [name, when, form, example, error] = rules[tag];
  return (
    <details className="paper">
      <summary>{name}</summary>
      <p>{when}</p>
      <b>{form}</b>
      <p>{example}</p>
      <p>{error}</p>
      <button
        onClick={() =>
          start(bank.filter((t) => t.tags.includes(tag)).map((t) => t.id))
        }
      >
        Потренироваться · {name}
      </button>
    </details>
  );
}
function sample(t: Sentence, answers: Record<string, string>) {
  const prev = [answers["room-01"], answers["room-02"]].find((x) =>
    /\b(table|desk)\b/i.test(x || ""),
  );
  return t.story === "room" &&
    t.id !== "room-01" &&
    /\btable\b/i.test(prev || "")
    ? t.en.replace("desk", "table")
    : t.en;
}
function Review({
  t,
  answers,
  mark,
  onMark,
  start,
}: {
  t: Sentence;
  answers: Record<string, string>;
  mark?: string;
  onMark?: (yes: boolean) => void;
  start: (ids: string[]) => void;
}) {
  const value = answers[t.id] || "",
    ok = matches(t, value, answers),
    en = sample(t, answers);
  return (
    <section className="paper breakdown">
      <b>
        {!value.trim() ? "Пропущено" : ok ? "Совпало" : "Сверь с примером"}
        {mark === "self" ? " · По смыслу верно" : mark ? " · В повторении" : ""}
      </b>
      <h3>{t.ru}</h3>
      <p>Твой ответ · {value.trim() || "—"}</p>
      {!ok && reason(t, value) && <p>{reason(t, value)}</p>}
      <small>Образец перевода</small>
      <Listen phrase={en} />
      <p>{t.why}</p>
      {t.id === "exams-05" && (
        <p>Для закрепления · I think I’ll be able to do well in my exams.</p>
      )}
      {(t.id === "room-02" || t.id === "room-03") && (
        <p>Сохраняй выбор desk или table до конца истории.</p>
      )}
      {onMark && (
        <div className="row">
          {!ok && value.trim() && (
            <button onClick={() => onMark(true)}>По смыслу верно</button>
          )}
          <button onClick={() => onMark(false)}>Повторить</button>
        </div>
      )}
      {t.tags.map((tag) => (
        <Rule key={tag} tag={tag} start={start} />
      ))}
    </section>
  );
}
const modes = ["Тренировка", "Билет", "Правила", "Глаголы"];
export function Tickets() {
  const [store, set] = useState(load);

  const { data: d, saved } = store;
  const cloud = useCloud();
  const [mode, show] = useState(d.current ? 1 : 0),
    [list, choose] = useState(group("winter").map((t) => t.id)),
    [pos, move] = useState(0);
  const [manual, markManual] = useState<string>();
  const [feedback, check] = useState(false),
    [hint, help] = useState(false),
    [warning, warn] = useState("");
  const [confirming, ask] = useState<Attempt>(),
    [history, past] = useState<"first" | "last">();
  const field = useRef<HTMLInputElement>(null);
  const [batch, batchSet] = useState([0, 1, 2, 3, 4]),
    [verb, verbSet] = useState("");
  const a = d.current;
  const exam = mode === 1;
  const ids: string[] = exam && a ? idsFor(a.stories) : list;
  const t = find(exam && a ? a.at : list[pos] || list[0]);
  const answers = exam && a ? a.answers : d.drafts;
  const value = answers[t.id] ?? "";
  const filled = (id: string) => !!answers[id]?.trim();
  const empty = ids.filter((id) => !filled(id));
  const hard = Object.keys(d.repeat);
  const result = exam
    ? history
      ? d[history]
      : a?.done
        ? a
        : undefined
    : undefined;
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key !== ticketKey) return;
      const next = load();
      if (next.saved) {
        set(next);
        ask(undefined);
        check(false);
        markManual(undefined);
        past(undefined);
        warn("Данные обновлены. Проверь ответы перед сдачей.");
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function save(next: Diary) {
    if (!saved) {
      set({ data: next, saved: false });
      return;
    }
    try {
      const current = read();
      if (JSON.stringify(current) !== JSON.stringify(d)) {
        set({ data: current, saved: true });
        warn("Ответы изменились в другой вкладке. Проверь их ещё раз.");
        ask(undefined);
        return;
      }
      const raw = JSON.stringify(next);
      if (!validTickets(raw)) throw Error();
      localStorage.setItem(ticketKey, raw);
      set({ data: next, saved: true });
      warn("");
      schedule();
    } catch {
      set({ data: next, saved: false });
    }
  }
  function reset() {
    markManual(undefined);
    check(false);
    help(false);
    ask(undefined);
    past(undefined);
    verbSet("");
    window.scrollTo(0, 0);
  }
  function start(items: string[]) {
    reset();
    choose(items);
    move(0);
    show(0);
  }
  function go(id: string) {
    reset();
    if (exam && a) save({ ...d, current: { ...a, at: id } });
    else {
      if (!list.includes(id)) {
        const items = group(find(id).story).map((s) => s.id);
        choose(items);
        move(items.indexOf(id));
      } else move(list.indexOf(id));
    }
    requestAnimationFrame(() =>
      field.current?.scrollIntoView({ block: "center" }),
    );
  }
  function fresh(retry = false) {
    if (
      a &&
      !a.done &&
      Object.values(a.answers).some((v) => v.trim()) &&
      !window.confirm(
        "В билете есть ответы. Начать новый билет и удалить незавершённый ввод?",
      )
    )
      return;
    const next = makeTicket(a);
    if (retry && a) {
      next.stories = a.stories;
      next.at = idsFor(a.stories)[0];
    }
    save({ ...d, current: next });
    reset();
    show(1);
  }
  function finish() {
    if (
      a !== confirming ||
      !a ||
      a.done ||
      empty.length === ids.length ||
      cloud.conflict?.key === ticketKey
    )
      return;
    const done = { ...a, done: true };
    const repeat = { ...d.repeat };
    for (const id of ids) {
      if (!matches(find(id), answers[id] || "", answers)) repeat[id] = true;
      else delete repeat[id];
    }
    save({ ...d, current: done, first: d.first ?? done, last: done, repeat });
    reset();
  }
  function practice(ok: boolean, id = t.id) {
    let updatedDiary = d;
    const repeat = { ...d.repeat };
    if (ok) delete repeat[id];
    else repeat[id] = true;
    const drafts = { ...d.drafts };
    if (!ok && result) delete drafts[id];
    if (result) {
      const updated: Attempt = {
        ...result,
        marks: { ...result.marks, [id]: ok ? "self" : "repeat" },
      };
      for (const key of ["current", "first", "last"] as const)
        if (d[key]?.id === result.id)
          updatedDiary = { ...updatedDiary, [key]: updated };
    }
    save({ ...updatedDiary, repeat, drafts });
  }
  function reveal() {
    requestAnimationFrame(() =>
      document.querySelector(".breakdown")?.scrollIntoView({ block: "start" }),
    );
  }
  function next() {
    const index = ids.indexOf(t.id);
    go(ids[(index + 1) % ids.length]);
  }
  const v = batch[pos] ?? batch[0],
    [base, meaning, answer, example] = verbs[v];
  function verbsStart(items: number[]) {
    batchSet(items.slice(0, 5));
    move(0);
    reset();
    show(3);
  }
  return (
    <div className="tickets">
      <h1>Перевод ситуаций</h1>
      <p>
        20 января · 3–4 ситуации. Переведи все предложения на английский.
        Словарём пользоваться можно.
      </p>
      <div className="row tabs6">
        {modes.map((name, i) => (
          <button
            key={i}
            aria-pressed={mode === i}
            onClick={() => {
              if (i === 1 && !a) return fresh();
              if (i === 3) return verbsStart(batch);
              if (mode === 3) move(0);
              reset();
              show(i);
            }}
          >
            {i === 1 && a && !a.done ? "Продолжить билет" : name}
          </button>
        ))}
      </div>
      <div className="drill-links">
        <Link to="/tickets/room">Где что находится</Link>
        <Link to="/tickets/phrases">Устойчивые выражения</Link>
      </div>
      {!saved && (
        <p role="alert">
          Хранилище недоступно. Сохрани ответы отдельно перед выходом.
        </p>
      )}
      {warning && <p role="alert">{warning}</p>}
      {cloud.conflict && (
        <Link className="back" to="/settings">
          Выбери попытку в настройках
        </Link>
      )}
      {mode === 2 ? (
        <>
          <h2>Короткое повторение</h2>
          {Object.keys(rules).map((tag) => (
            <Rule key={tag} tag={tag} start={start} />
          ))}
        </>
      ) : mode === 3 ? (
        <section className="paper">
          <h2>Неправильные глаголы</h2>
          <p>Пять слов за раз. Напиши только вторую форму.</p>
          <div className="row">
            {[0, 5, 10].map((n) => (
              <button
                key={n}
                onClick={() => verbsStart([n, n + 1, n + 2, n + 3, n + 4])}
              >
                {n + 1}–{n + 5}
              </button>
            ))}
          </div>
          <small>
            {pos + 1} из {batch.length}
          </small>
          <h3>
            {base} · {meaning}
            {v === 0 ? " · для I" : ""}
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (feedback || !verb.trim()) return;
              const errors = { ...d.verbs };
              if (verb.trim().toLowerCase() === answer) delete errors[v];
              else errors[v] = true;
              save({ ...d, verbs: errors });
              check(true);
            }}
          >
            <input
              aria-label="Past Simple"
              value={verb}
              disabled={feedback}
              onChange={(e) => verbSet(e.target.value)}
            />
            {!feedback && (
              <button className="primary" disabled={!verb.trim()}>
                Проверить
              </button>
            )}
          </form>
          {feedback && (
            <>
              <b>
                {verb.trim().toLowerCase() === answer ? "Верно" : "Сверь форму"}{" "}
                · {base} → {answer}
              </b>
              <p>{example}</p>
              <button
                onClick={() => {
                  reset();
                  move((pos + 1) % batch.length);
                }}
              >
                {pos === batch.length - 1 ? "Ещё раз" : "Дальше"}
              </button>
            </>
          )}
          {!!Object.keys(d.verbs).length && (
            <button
              onClick={() => verbsStart(Object.keys(d.verbs).map(Number))}
            >
              Повторить ошибки · {Object.keys(d.verbs).length}
            </button>
          )}
        </section>
      ) : exam && result ? (
        <>
          <section className="paper">
            <h2>{history === "first" ? "Первый результат" : "Билет сдан"}</h2>
            <p>
              Совпало ·{" "}
              {
                idsFor(result.stories).filter((id: string) =>
                  matches(find(id), result.answers[id] || "", result.answers),
                ).length
              }{" "}
              · Пропущено ·{" "}
              {
                idsFor(result.stories).filter(
                  (id: string) => !result.answers[id]?.trim(),
                ).length
              }{" "}
              · Самопроверка ·{" "}
              {Object.values(result.marks).filter((m) => m === "self").length}
            </p>
            <div className="row">
              {history ? (
                <button onClick={() => past(undefined)}>
                  Вернуться к билету
                </button>
              ) : (
                <>
                  <button className="primary" onClick={() => fresh()}>
                    Новый билет
                  </button>
                  <button onClick={() => fresh(true)}>Пересдать</button>
                  <button
                    onClick={() => {
                      past("first");
                      window.scrollTo(0, 0);
                    }}
                  >
                    Первый результат
                  </button>
                </>
              )}
              {hard.length > 0 && (
                <button onClick={() => start(hard)}>
                  Повторить трудные · {hard.length}
                </button>
              )}
            </div>
          </section>
          {result.stories.map((story) => (
            <div key={story}>
              <h2>{titles[story]}</h2>
              {group(story).map((s, i) => (
                <div key={s.id}>
                  <small>Предложение {i + 1}</small>
                  <Review
                    t={s}
                    answers={result.answers}
                    mark={result.marks[s.id]}
                    start={start}
                    onMark={(ok) => practice(ok, s.id)}
                  />
                </div>
              ))}
            </div>
          ))}
        </>
      ) : (
        <>
          <section className="paper">
            {exam && a ? (
              <>
                <div className="between">
                  <b>
                    Заполнено · {ids.length - empty.length} из {ids.length}
                  </b>
                </div>
                <div className="row">
                  {a.stories.map((story) => (
                    <button
                      key={story}
                      aria-pressed={t.story === story}
                      onClick={() => go(group(story)[0].id)}
                    >
                      {titles[story]} ·{" "}
                      {group(story).filter((s) => filled(s.id)).length}/
                      {group(story).length}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <label>
                  Ситуация
                  <select
                    value={t.story}
                    onChange={(e) =>
                      start(group(e.target.value).map((s) => s.id))
                    }
                  >
                    {Object.entries(titles).map(([k, name]) => (
                      <option key={k} value={k}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                {!!hard.length && (
                  <button onClick={() => start(hard)}>
                    Повторить трудные · {hard.length}
                  </button>
                )}
              </>
            )}
            <h2>{titles[t.story]}</h2>
            {group(t.story).map((s, i) => (
              <button
                key={s.id}
                className="line6"
                aria-current={t.id === s.id ? "step" : undefined}
                onClick={() => go(s.id)}
              >
                <span>{i + 1}</span>
                {s.ru}
                {exam && filled(s.id) ? " ✓" : ""}
              </button>
            ))}
            <div className="writing6">
              <b>
                {ids.indexOf(t.id) + 1} из {ids.length} · {t.ru}
              </b>
              <details key={t.id}>
                <summary>
                  <BookOpen size={18} /> Словарик
                </summary>
                <p>{t.words}</p>
              </details>
              {!exam && (
                <>
                  <button onClick={() => help(!hint)}>Подсказка</button>
                  {hint && (
                    <p>
                      {t.hint} {t.id === "winter-01" && t.en + " " + t.why}
                    </p>
                  )}
                </>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (exam) next();
                  else if (value.trim()) {
                    markManual(undefined);
                    practice(matches(t, value, answers));
                    check(true);
                    reveal();
                  }
                }}
              >
                <input
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView({ block: "center" })
                  }
                  ref={field}
                  maxLength={300}
                  lang="en"
                  autoCorrect="off"
                  enterKeyHint={exam ? "next" : "done"}
                  spellCheck={false}
                  autoComplete="off"
                  aria-label="Перевод"
                  placeholder="Напиши по-английски"
                  value={value}
                  onChange={(e) => {
                    ask(undefined);
                    markManual(undefined);
                    check(false);
                    const updated = { ...answers, [t.id]: e.target.value };
                    save(
                      exam && a
                        ? { ...d, current: { ...a, answers: updated } }
                        : { ...d, drafts: updated },
                    );
                  }}
                />
                <small role="status">
                  {!saved
                    ? "Запись недоступна. При обновлении ввод потеряется."
                    : localStatus()}{" "}
                  {cloud.code && " · Облако — " + cloud.message}
                </small>
                <div className="row">
                  {exam ? (
                    <>
                      <button className="primary">
                        {filled(t.id) ? "Дальше" : "Пропустить"}
                      </button>
                      {!!empty.length && (
                        <button
                          type="button"
                          onClick={() =>
                            go(empty.find((id) => id !== t.id) || t.id)
                          }
                        >
                          К пустому
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button className="primary" disabled={!value.trim()}>
                        Проверить
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          practice(false);
                          check(true);
                          reveal();
                        }}
                      >
                        Показать пример
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>
          </section>
          {!exam && feedback && (
            <>
              <Review
                t={t}
                answers={answers}
                start={start}
                mark={manual}
                onMark={(ok) => {
                  markManual(ok ? "self" : "repeat");
                  practice(ok);
                }}
              />
              <button className="primary" onClick={next}>
                {pos === ids.length - 1 ? "С начала" : "Дальше"}{" "}
                <ChevronRight />
              </button>
            </>
          )}
          {exam && a && (
            <section className="paper">
              {confirming ? (
                <>
                  <h3 className="confirm6">Сдать билет?</h3>
                  <p>Пропущено · {empty.length}</p>
                  <div className="row">
                    <button onClick={() => ask(undefined)}>Вернуться</button>
                    <button
                      disabled={!!cloud.conflict}
                      onClick={finish}
                      className="primary"
                    >
                      Подтвердить сдачу
                    </button>
                  </div>
                </>
              ) : (
                <div className="row">
                  <button
                    className="primary"
                    disabled={empty.length === ids.length}
                    onClick={() => {
                      ask(a);
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".confirm6")
                          ?.scrollIntoView({ block: "center" }),
                      );
                    }}
                  >
                    Сдать билет
                  </button>
                  <button onClick={() => fresh()}>Новый билет</button>
                  {d.last && (
                    <button
                      onClick={() => {
                        past("last");
                        window.scrollTo(0, 0);
                      }}
                    >
                      Последний результат
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
  function localStatus() {
    return store.data === blank
      ? "Сохранение при вводе"
      : "Сохранено на устройстве";
  }
}
