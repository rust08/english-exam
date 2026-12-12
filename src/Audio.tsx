import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { usePrefs } from "./preferences";
export function voices() {
  try {
    return window.speechSynthesis
      .getVoices()
      .filter((v) => /^en($|[-_])/i.test(v.lang));
  } catch {
    return [];
  }
}
export function voiceId(v: SpeechSynthesisVoice) {
  return v.voiceURI || v.name || v.lang;
}
export function useVoices() {
  const [list, set] = useState(voices);
  useEffect(() => {
    const synth = window.speechSynthesis;
    const refresh = () => set(voices());
    synth?.addEventListener?.("voiceschanged", refresh);
    refresh();
    return () => {
      synth?.removeEventListener?.("voiceschanged", refresh);
      synth?.cancel?.();
    };
  }, []);
  return list;
}
export function Listen({ phrase }: { phrase: string }) {
  const { prefs } = usePrefs();
  const [failed, set] = useState(false);
  function speak() {
    try {
      const list = voices();
      const voice = list.find((v) => voiceId(v) === prefs.voice) ?? list[0];
      if (!voice) return set(true);
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(phrase);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = prefs.speed;
      u.onerror = (e) => {
        if (!["interrupted", "canceled"].includes(e.error)) set(true);
      };
      set(false);
      speechSynthesis.speak(u);
    } catch {
      set(true);
    }
  }
  return (
    <div>
      <button
        className="audio"
        onClick={speak}
        aria-label={"Послушать " + phrase}
      >
        <Volume2 />
        <span lang="en">{phrase}</span>
      </button>
      {failed && (
        <p role="status">
          Озвучка недоступна. Можно прочитать фразу и идти дальше.
        </p>
      )}
    </div>
  );
}
