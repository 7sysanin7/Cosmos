import { useCallback, useEffect, useRef, useState } from "react";
import { PlanetData } from "../data/planets";
import { createSolarScene, PlanetLabel, SceneHandle } from "../scene/createSolarScene";
import SolarSystemCanvas from "./SolarSystemCanvas";
import {
  MELODIES,
  getAudioSettings,
  getMelodyIndex,
  nextMelody,
  setAudioSettings,
  setMelodyIndex,
  startMusic,
  stopMusic,
  unlockAudio,
} from "../audio/sound";

interface SolarSystem3DProps {
  isPlaying: boolean;
  speed: number;
  selectedPlanet: PlanetData | null;
  onSelectPlanet: (planet: PlanetData | null) => void;
  hoveredPlanet: PlanetData | null;
  onHoverPlanet: (planet: PlanetData | null) => void;
  useRealPositions: boolean;
  currentDate: Date;
  seekDate?: Date | null;
}

type CameraView = "top" | "perspective" | "window";

const VIEWS: { id: CameraView; label: string; icon: string }[] = [
  { id: "perspective", label: "Перспектива", icon: "◧" },
  { id: "top", label: "Сверху", icon: "▣" },
  { id: "window", label: "Из окна", icon: "◨" },
];

export default function SolarSystem3D(props: SolarSystem3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<CameraView>("perspective");
  const [ready, setReady] = useState(false);
  const [labels, setLabels] = useState<PlanetLabel[]>([]);
  const [audio, setAudioState] = useState(() => getAudioSettings());
  const [melodyIdx, setMelodyIdx] = useState(() => getMelodyIndex());

  const { isPlaying, selectedPlanet, onSelectPlanet, onHoverPlanet, currentDate, seekDate } = props;

  const onLabels = useCallback((next: PlanetLabel[]) => {
    setLabels(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let handle: SceneHandle | null = null;
    try {
      handle = createSolarScene(canvas, { onSelectPlanet, onHoverPlanet, onLabels });
      sceneRef.current = handle;
      setReady(true);
    } catch (err) {
      console.error("WebGL недоступен, включён 2D-режим", err);
      setFailed(true);
    }

    return () => {
      handle?.dispose();
      sceneRef.current = null;
    };
  }, [onSelectPlanet, onHoverPlanet, onLabels]);

  useEffect(() => {
    sceneRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    sceneRef.current?.setDate(seekDate ?? currentDate);
  }, [currentDate, seekDate]);

  useEffect(() => {
    sceneRef.current?.setCamera(view);
  }, [view]);

  useEffect(() => {
    sceneRef.current?.selectPlanet(selectedPlanet?.name ?? null);
  }, [selectedPlanet]);

  if (failed) {
    return <SolarSystemCanvas {...props} />;
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, #16202b 0%, #0c131a 48%, #070b11 100%)",
        }}
      />

      <canvas ref={canvasRef} className="relative h-full w-full touch-none" aria-label="3D-модель Солнечной системы" />

      {/* Подписи планет в стиле мультика: крупная обводка, яркий текст */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {labels
          .filter((l) => l.visible && l.x > 210 && l.x < window.innerWidth - 210)
          .map((l) => (
            <div
              key={l.name}
              className="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap select-none"
              style={{
                left: l.x,
                top: Math.max(76, l.y - 6),
                opacity: l.hovered || l.selected ? 1 : 0.9,
                transition: "opacity 120ms linear",
                zIndex: l.selected ? 3 : l.hovered ? 2 : 1,
              }}
            >
              <span
                className={`inline-block rounded-full px-2 py-[2px] font-bold tracking-wide ${
                  l.selected ? "bg-[#e8a33d]/25 text-[#ffe6a8]" : "text-[#fdf7ea]"
                }`}
                style={{
                  fontSize: l.selected ? 14 : 12,
                  textShadow:
                    "0 0 2px #070b11, 0 0 3px #070b11, 1px 1px 0 #070b11, -1px -1px 0 #070b11, 1px -1px 0 #070b11, -1px 1px 0 #070b11",
                }}
              >
                {l.nameRu}
              </span>
            </div>
          ))}
      </div>

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-[#b8afa2]">
          Загружаю 3D-сцену…
        </div>
      )}

      <div className="absolute bottom-24 right-4 z-20 hidden md:bottom-4 md:block">
        <div className="atlas-panel p-2">
          <p className="mb-1.5 px-1 text-[9px] uppercase tracking-[0.2em] text-[#8a8378]">Звук</p>
          <div className="mb-2 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                const next = setAudioSettings({ music: !audio.music });
                if (next.music) startMusic();
                else stopMusic();
                setAudioState(next);
              }}
              className={`atlas-button justify-start ${audio.music ? "atlas-button-primary" : ""}`}
              aria-pressed={audio.music}
            >
              <span aria-hidden="true">{audio.music ? "🎵" : "🔇"}</span>
              Музыка
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                const next = setAudioSettings({ sound: !audio.sound });
                setAudioState(next);
              }}
              className={`atlas-button justify-start ${audio.sound ? "atlas-button-primary" : ""}`}
              aria-pressed={audio.sound}
            >
              <span aria-hidden="true">{audio.sound ? "🔊" : "🔈"}</span>
              Звуки
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                const m = nextMelody();
                setMelodyIdx(getMelodyIndex());
                if (!getAudioSettings().music) {
                  const next = setAudioSettings({ music: true });
                  setAudioState(next);
                }
                startMusic();
                void m;
              }}
              className="atlas-button justify-start"
              title="Сменить мелодию"
            >
              <span aria-hidden="true">🎼</span>
              {MELODIES[melodyIdx].name}
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setMelodyIndex(melodyIdx - 1);
                setMelodyIdx(getMelodyIndex());
              }}
              className="atlas-button justify-start"
              title="Предыдущая мелодия"
            >
              <span aria-hidden="true">◀</span>
              Назад
            </button>
          </div>
          <p className="mb-1.5 px-1 text-[9px] uppercase tracking-[0.2em] text-[#8a8378]">Вид</p>
          <div className="flex flex-col gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                aria-pressed={view === v.id}
                className={`atlas-button justify-start ${view === v.id ? "atlas-button-primary" : ""}`}
              >
                <span aria-hidden="true">{v.icon}</span>
                {v.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 max-w-[112px] px-1 text-[9px] leading-3 text-[#8a8378]">
            {MELODIES[melodyIdx].hint}
          </p>
        </div>
      </div>
    </div>
  );
}
