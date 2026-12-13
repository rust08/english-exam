import { usePrefs } from "./preferences";
import { useVoices, voiceId, Listen } from "./Audio";
import { intro } from "./lesson";
export function Settings() {
  const { prefs, update } = usePrefs();
  const list = useVoices();
  return (
    <>
      <h1>Настройки</h1>
      <section className="card settings">
        <h3>Озвучка</h3>
        {list.length ? (
          <>
            <label>
              Английский голос
              <select
                value={
                  list.some((v) => voiceId(v) === prefs.voice)
                    ? prefs.voice
                    : ""
                }
                onChange={(e) => update("voice", e.target.value)}
              >
                <option value="">Автоматически</option>
                {list.map((v, i) => (
                  <option key={i} value={voiceId(v)}>
                    {v.name} · {v.lang}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Скорость · {prefs.speed.toFixed(2)}×
              <input
                type="range"
                min=".5"
                max="1.3"
                step=".01"
                value={prefs.speed}
                onChange={(e) => update("speed", Number(e.target.value))}
              />
            </label>
            <small>Послушай пример</small>
            <Listen phrase={intro.phrase} />
          </>
        ) : (
          <p role="status">
            Английский голос пока недоступен. Его можно добавить в настройках
            устройства. Все фразы можно прочитать.
          </p>
        )}
        <h3>Оформление</h3>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.reduced}
            onChange={(e) => update("reduced", e.target.checked)}
          />
          Уменьшить анимации
        </label>
        <h3>Где мой прогресс?</h3>
        <p>
          Ответы, значки и настройки остаются в этом браузере на этом
          устройстве. При очистке данных сайта они удалятся. Синхронизации между
          устройствами пока нет.
        </p>
      </section>
    </>
  );
}
