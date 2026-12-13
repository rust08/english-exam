import { Listen } from "./Audio";
import { useState } from "react";
import type { Lesson, Reading } from "./types";

export function Passage({
  reading,
  answered,
}: {
  reading: Reading;
  answered: boolean;
}) {
  return (
    <section className="passage">
      <small>Прочитай или послушай</small>
      {reading.text.split(/(?<=\.) /).map((line) => (
        <Listen key={line} phrase={line} />
      ))}
      <details>
        <summary>Словарь</summary>
        {reading.vocabulary}
      </details>
      {answered && (
        <details>
          <summary>Сверить перевод</summary>
          {reading.meaning}
        </details>
      )}
    </section>
  );
}
export function Story({ oral }: { oral: NonNullable<Lesson["oral"]> }) {
  const [ready, setReady] = useState(false);
  return (
    <section className="passage">
      <h3>Твой рассказ</h3>
      <small>Устно · самопроверка без баллов</small>
      <p>{oral.plan}</p>
      {ready ? (
        <>
          <b>Один из вариантов</b>
          {oral.sample.map((line) => (
            <Listen key={line} phrase={line} />
          ))}
          <p>{oral.check}</p>
          <button onClick={() => setReady(false)}>Попробовать ещё раз</button>
        </>
      ) : (
        <button onClick={() => setReady(true)}>
          Я попробовала · показать образец
        </button>
      )}
    </section>
  );
}
