import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Bookmark,
  NotebookPen,
  Printer,
  ArrowLeft,
  ChevronRight,
  PenLine,
  Check,
} from "lucide-react";
import { notes } from "./notes";
import { usePrefs } from "./preferences";
import { lessons } from "./catalog";
export function Notes() {
  const { prefs } = usePrefs();
  return (
    <>
      <h1>Конспекты</h1>
      <p>Правила и примеры, которые удобно переписать в тетрадь.</p>
      {notes.map((n) => (
        <Link
          state={{ fromList: true }}
          className="paper task"
          key={n.id}
          to={"/notes/" + n.id}
        >
          <i>
            <NotebookPen />
          </i>
          <div>
            <strong>{n.title}</strong>
            <small>{n.subtitle}</small>
            {prefs[`copied.${n.id}`] && <small>Переписано</small>}
          </div>
          {prefs[`star.${n.id}`] && <Bookmark fill="currentColor" />}
          <ChevronRight />
        </Link>
      ))}
    </>
  );
}
export function Note() {
  const { noteId } = useParams();
  const note = notes.find((n) => n.id === noteId);
  const { prefs, update } = usePrefs();
  const [copy, set] = useState(false);
  const { state } = useLocation();
  const navigate = useNavigate();
  if (!note) return <Link to="/notes">К доступным конспектам</Link>;
  const source = lessons.find(
    (l) =>
      l.id === state?.lessonId &&
      (l.note === note.id || l.steps.some((s) => s.note === note.id)),
  );
  const star = `star.${note.id}` as const,
    copied = `copied.${note.id}` as const;
  return (
    <div className={copy ? "copy" : ""}>
      <div className="tools">
        <Link
          className="back"
          to={source ? "/lesson/" + source.id : "/notes"}
          replace
          onClick={(e) => {
            if (
              (source || state?.fromList === true) &&
              window.history.state?.idx > 0 &&
              !e.metaKey &&
              !e.ctrlKey &&
              !e.shiftKey &&
              !e.altKey &&
              e.button === 0
            ) {
              e.preventDefault();
              navigate(-1);
            }
          }}
        >
          <ArrowLeft />
          {source ? "Вернуться к уроку" : "Все конспекты"}
        </Link>
        <button onClick={() => set(!copy)} aria-pressed={copy}>
          <PenLine />
          {copy ? "Обычный режим" : "Для переписывания"}
        </button>
        {!copy && (
          <>
            <button
              aria-pressed={!!prefs[star]}
              onClick={() => update(star, !prefs[star])}
            >
              <Bookmark fill={prefs[star] ? "currentColor" : "none"} />
              {prefs[star] ? "В закладках" : "В закладки"}
            </button>
            <button onClick={() => window.print()}>
              <Printer />
              Печать
            </button>
          </>
        )}
      </div>
      <div className="card sheet">
        <h1>{note.title}</h1>
        {note.blocks.map((s, i) => (
          <section key={s.title}>
            <h2>
              {i + 1}. {s.title}
            </h2>
            <p>{s.rule}</p>
            {s.table && (
              <table>
                <thead>
                  <tr>
                    {s.table[0].map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.slice(1).map((row) => (
                    <tr key={row[0]}>
                      {row.map((c) => (
                        <td key={c}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {s.examples && (
              <div className="examples">
                {s.examples.map(([en, ru]) => (
                  <div key={en}>
                    <strong lang="en">{en}</strong>
                    <span>{ru}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
        {!copy && (
          <>
            <small>{note.sources.join(" · ")}</small>
            <button
              className="primary"
              aria-pressed={!!prefs[copied]}
              onClick={() => {
                update(copied, !prefs[copied]);
                if (!prefs[copied]) update(`read.${note.id}`, true);
              }}
            >
              <Check />
              {prefs[copied]
                ? "Переписано · убрать отметку"
                : "Я переписала конспект"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
