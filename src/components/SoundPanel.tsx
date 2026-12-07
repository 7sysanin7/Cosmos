import { useCallback, useEffect, useState } from "react";
import {
  MELODIES,
  getAudioSettings,
  getMelodyIndex,
  nextMelody,
  setAudioSettings,
  startMusic,
  stopMusic,
  unlockAudio,
} from "../audio/sound";

/**
 * Единая панель звука. Стоит в одной и той же позиции во всех режимах:
 * правый нижний угол экрана, рядом с ней — кнопка «Назад в кабину».
 */
export default function SoundPanel() {
  const [audio, setAudio] = useState(() => getAudioSettings());
  const [melodyIdx, setMelodyIdx] = useState(() => getMelodyIndex());

  useEffect(() => {
    const sync = () => setAudio(getAudioSettings());
    window.addEventListener("kosmoskop-audio-change", sync);
    return () => window.removeEventListener("kosmoskop-audio-change", sync);
  }, []);

  const toggleMusic = useCallback(() => {
    unlockAudio();
    const next = setAudioSettings({ music: !getAudioSettings().music });
    if (next.music) startMusic();
    else stopMusic();
    setAudio(next);
  }, []);

  const toggleSound = useCallback(() => {
    unlockAudio();
    setAudio(setAudioSettings({ sound: !getAudioSettings().sound }));
  }, []);

  const changeMelody = useCallback(() => {
    unlockAudio();
    nextMelody();
    setMelodyIdx(getMelodyIndex());
    if (!getAudioSettings().music) setAudio(setAudioSettings({ music: true }));
    startMusic();
  }, []);

  return (
    <div className="atlas-panel flex items-center gap-1.5 p-1.5">
      <button
        type="button"
        onClick={toggleSound}
        className={`atlas-button px-2 py-1.5 text-[13px] ${audio.sound ? "atlas-button-primary" : ""}`}
        aria-pressed={audio.sound}
        title={audio.sound ? "Выключить звуки" : "Включить звуки"}
      >
        {audio.sound ? "🔊" : "🔈"}
      </button>
      <button
        type="button"
        onClick={toggleMusic}
        className={`atlas-button px-2 py-1.5 text-[13px] ${audio.music ? "atlas-button-primary" : ""}`}
        aria-pressed={audio.music}
        title={audio.music ? "Выключить музыку" : "Включить музыку"}
      >
        {audio.music ? "🎵" : "🎶"}
      </button>
      <button
        type="button"
        onClick={changeMelody}
        className="atlas-button gap-1.5 px-2.5 py-1.5 text-[12px]"
        title={`Сменить мелодию · ${MELODIES[melodyIdx].hint}`}
      >
        <span aria-hidden="true">🎼</span>
        <span>{MELODIES[melodyIdx].name}</span>
      </button>
    </div>
  );
}
