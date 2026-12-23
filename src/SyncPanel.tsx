import { useState } from "react";
import { useCloud, sync, detail, disconnect } from "./cloud";
export function SyncPanel() {
  const { code, message, conflict, busy, migrate } = useCloud();
  const [input, setInput] = useState("");
  const [visible, reveal] = useState(false);
  const clean = input.toLowerCase().replace(/[\s-]/g, "");
  const valid = /^[a-f0-9]{24}$/.test(clean);
  return (
    <section className="card settings sync-panel">
      <h3>Один прогресс на двух устройствах</h3>
      {!code ? (
        <>
          <p>
            На устройстве, где уже занимаешься, создай код. На втором введи его
            ниже. Ответы, баллы, значки и закладки будут храниться в закрытом
            облаке и на устройстве.
          </p>
          <button
            className="primary"
            disabled={busy || !!input}
            onClick={() => {
              reveal(true);
              void sync("create");
            }}
          >
            Создать код
          </button>
          <label>
            Уже есть код?
            <input
              placeholder="Вставь личный код"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <button
            disabled={busy || !valid}
            onClick={() => {
              reveal(false);
              void sync(clean);
            }}
          >
            Подключить
          </button>
        </>
      ) : (
        <>
          {migrate && (
            <div className="sync-choice">
              <strong>Первый перенос в новое облако</strong>
              <p>
                Проверь баллы и скачай копию ниже. Нажми эту кнопку только на
                устройстве с самым свежим прогрессом. На втором устройстве потом
                нажми «Синхронизировать сейчас».
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void sync("", "migrate")}
              >
                Перенести с этого устройства
              </button>
            </div>
          )}
          {conflict && (
            <div className="sync-choice">
              <strong>
                {conflict.key.startsWith("drill.")
                  ? (conflict.key.includes("room") ? "Комната" : "Выражения") +
                    " · " +
                    (Number(conflict.key.split(".")[2]) + 1)
                  : conflict.key === "tickets.v1"
                    ? "Перевод ситуаций"
                    : "Занятие " + conflict.key.slice(-2)}{" "}
                проходили на обоих устройствах
              </strong>
              <p>
                Какую попытку оставить общей? Вторая сохранится в резервной
                копии здесь.
              </p>
              <button disabled={busy} onClick={() => void sync("", "here")}>
                На этом устройстве · {detail(conflict.key, conflict.here)}
              </button>
              <button disabled={busy} onClick={() => void sync("", "there")}>
                В облаке · {detail(conflict.key, conflict.there)}
              </button>
            </div>
          )}
          <p>
            Изменения сохраняются на устройстве сразу после ввода в билет и
            тренажёры. Облако обновляется примерно раз в 10 минут, пока сайт
            открыт. Перед сменой устройства нажми «Синхронизировать сейчас» и
            дождись отметки «Синхронизировано». В обычном уроке сначала проверь
            ответ. Черновики билета и теста по грамматике сохраняются
            автоматически.
          </p>
          <button onClick={() => reveal(!visible)}>
            {visible ? "Скрыть код" : "Показать код"}
          </button>
          {visible && (
            <>
              <p>
                Сохрани код для второго устройства. Любой, кто его знает, может
                смотреть и менять прогресс.
              </p>
              <input
                aria-label="Личный код"
                readOnly
                value={code.match(/.{4}/g)?.join("-")}
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={async (e) => {
                  const el = e.currentTarget;
                  try {
                    await navigator.clipboard.writeText(code);
                    el.textContent = "Скопировано";
                  } catch {
                    el.textContent = "Выдели код выше и скопируй";
                  }
                }}
              >
                Скопировать код
              </button>
            </>
          )}
          <div className="row">
            <button disabled={busy || !!conflict} onClick={() => void sync()}>
              Синхронизировать сейчас
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    "Отключить это устройство? Сохрани код, чтобы подключиться снова. Прогресс останется на устройстве.",
                  )
                ) {
                  disconnect();
                  setInput("");
                  reveal(false);
                }
              }}
            >
              Отключить
            </button>
          </div>
        </>
      )}
      <strong role="status">{message}</strong>
    </section>
  );
}
