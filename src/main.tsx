import { Restore, completionKey } from "./Restore";
import { Drill } from "./Drill";
import { useCloud, sync } from "./cloud";
import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
} from "react-router-dom";
import {
  BookOpen,
  House,
  Map,
  NotebookPen,
  RefreshCw,
  Award,
  Settings2,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import "@fontsource-variable/nunito/index.css";
import "./style.css";
import "./shell.css";
import { Preferences, usePreferences } from "./preferences";
import { useProgress } from "./useProgress";
import { Player } from "./Player";
import { Tickets } from "./Tickets";
import { Today } from "./Today";
import { Course } from "./Course";
import { Notes, Note } from "./NotesPage";
import { Review } from "./Review";
import { Progress } from "./ProgressPage";
import { Settings } from "./Settings";
const nav = [
  ["/", "Сегодня", House],
  ["/course", "Курс", Map],
  ["/notes", "Конспекты", NotebookPen],
  ["/review", "Повторение", RefreshCw],
  ["/progress", "Прогресс", Award],
] as const;
function App() {
  const cloud = useCloud();
  const prefs = usePreferences();
  const sessions = useProgress(!!prefs.prefs[completionKey]);
  const { pathname } = useLocation();
  const player = pathname.startsWith("/lesson/");
  const saved = prefs.saved && sessions.every((s) => s.saved);
  useEffect(() => {
    document.title =
      (player
        ? "Урок"
        : (nav.find(([path]) => path === pathname)?.[1] ??
          (pathname.startsWith("/tickets")
            ? "Перевод ситуаций"
            : pathname === "/restore"
              ? "Восстановление"
              : pathname === "/settings"
                ? "Настройки"
                : "Конспект"))) + " · English КамчатГТУ";
    window.scrollTo(0, 0);
    if (!player)
      document
        .querySelector<HTMLElement>("main")
        ?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <Preferences.Provider value={prefs}>
      <div
        className={
          (player ? "player" : "diary") +
          (prefs.prefs.reduced ? " reduced" : "")
        }
      >
        <header>
          <Link className="brand" to="/">
            <i>
              <BookOpen />
            </i>
            English <small>КамчатГТУ</small>
          </Link>
          {player ? (
            <Link className="back" to="/">
              <ArrowLeft />
              Сегодня
            </Link>
          ) : (
            <>
              <nav aria-label="Разделы">
                {nav.map(([path, title, Icon]) => (
                  <NavLink key={path} to={path}>
                    <Icon />
                    {title}
                  </NavLink>
                ))}
              </nav>
              <NavLink className="gear" aria-label="Настройки" to="/settings">
                <Settings2 />
              </NavLink>
            </>
          )}
        </header>
        <main
          className={player || pathname === "/settings" ? "" : "wide"}
          tabIndex={-1}
        >
          <Routes>
            <Route path="/tickets" element={<Tickets />} />
            <Route
              path="/tickets/room"
              element={<Drill key="room" kind="room" />}
            />
            <Route
              path="/tickets/phrases"
              element={<Drill key="phrases" kind="phrases" />}
            />
            <Route path="/" element={<Today sessions={sessions} />} />
            <Route path="/restore" element={<Restore sessions={sessions} />} />
            <Route path="/course" element={<Course sessions={sessions} />} />
            {sessions.map((s) => (
              <Route
                key={s.lesson.id}
                path={"/lesson/" + s.lesson.id}
                element={
                  <Player sessions={sessions} key={s.lesson.id} session={s} />
                }
              />
            ))}
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/:noteId" element={<Note />} />
            <Route path="/review" element={<Review sessions={sessions} />} />
            <Route
              path="/progress"
              element={<Progress sessions={sessions} />}
            />
            <Route path="/settings" element={<Settings />} />
            <Route
              path="*"
              element={
                <>
                  <h1>Страница не найдена</h1>
                  <Link className="back" to="/">
                    Вернуться на главную
                  </Link>
                </>
              }
            />
          </Routes>
          <footer className={cloud.code ? "linked-footer" : ""}>
            <ShieldCheck />
            {saved ? (
              <Link to="/settings">
                {cloud.code
                  ? cloud.message || "Обновляю…"
                  : "Прогресс на этом устройстве · Подключить второе"}
              </Link>
            ) : (
              "Не удалось сохранить прогресс на устройстве"
            )}
            {cloud.code && pathname !== "/settings" && !cloud.conflict && (
              <button
                type="button"
                disabled={cloud.busy}
                onClick={() => void sync()}
              >
                Синхронизировать сейчас
              </button>
            )}
          </footer>
        </main>
      </div>
    </Preferences.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
