import { Link } from "react-router-dom";
import { sync, useCloud } from "./cloud";
import { usePrefs } from "./preferences";
import type { Session } from "./useProgress";

// A self-reported completion flag travels with reading preferences, separately
// from all answers. It cannot grant points or trigger lesson/note awards.
export const completionKey = "read.lessons-02-03";
export function Restore({ sessions }: { sessions: Session[] }) {
  const { prefs, update, saved } = usePrefs();
  const cloud = useCloud();
  const marked = !!prefs[completionKey];
  const first = sessions[0].result.badge;
  const complete = sessions.slice(1, 3).every((s) => s.result.badge);
  const ready = first && (marked || complete);
  return (
    <section className="paper settings">
      <h1>Уроки 1–3</h1>
      {sessions.slice(0, 3).map((s, i) => (
        <p key={s.lesson.id}>
          <strong>
            {i + 1}. {s.lesson.intro.title}
          </strong>
          <br />
          {s.result.badge
            ? "Пройден · ответы сохранены"
            : s.restored
              ? "Пройден · отметка восстановлена"
              : "Нет полного результата"}
        </p>
      ))}
      {!saved || sessions.slice(0, 3).some((s) => !s.saved) ? (
        <p role="alert">
          Нет доступа к сохранениям. Открой ссылку в обычной вкладке того
          браузера, где ты занималась.
        </p>
      ) : (
        <>
          {!first ? (
            <p>
              Сначала открой эту ссылку в браузере, где виден пройденный первый
              урок. Если он хранится в облаке, подключись в настройках по
              прежнему коду и вернись сюда.
            </p>
          ) : ready ? (
            <div role="status">
              <p>
                Все три урока отмечены пройденными. Баллы и значки зависят от
                сохранённых ответов. Если на ноутбуке остались ответы, они
                смогут загрузиться при синхронизации.
              </p>
              <Link className="task" to="/lesson/lesson-04">
                Перейти к уроку 4 →
              </Link>
            </div>
          ) : (
            <>
              <p>
                Если ты уже прошла уроки 2 и 3, подтверди это. Сохраним отметки
                в этом профиле. Ответы, баллы и значки останутся как были.
              </p>
              <button
                className="primary"
                disabled={cloud.busy || !!cloud.conflict}
                onClick={() => {
                  update(completionKey, true);
                  if (cloud.code) void sync();
                }}
              >
                Я прошла уроки 2 и 3
              </button>
            </>
          )}
          {!cloud.code ? (
            <p>
              Синхронизация не подключена. Если у тебя уже есть код, используй
              его. Иначе подключи устройства, когда ноутбук будет под рукой.
            </p>
          ) : (
            <p role="status">
              {cloud.conflict
                ? "Выбери нужную попытку в настройках."
                : cloud.message || "Проверяю облако…"}
            </p>
          )}
          <Link className="back" to="/settings">
            Настройки синхронизации
          </Link>
          {first && marked && !complete && (
            <p>
              <button
                disabled={cloud.busy || !!cloud.conflict}
                onClick={() => {
                  if (
                    confirm(
                      "Снять только восстановленные отметки? Все ответы сохранятся.",
                    )
                  ) {
                    update(completionKey, false);
                    if (cloud.code) void sync();
                  }
                }}
              >
                Отменить восстановление
              </button>
            </p>
          )}
        </>
      )}
    </section>
  );
}
