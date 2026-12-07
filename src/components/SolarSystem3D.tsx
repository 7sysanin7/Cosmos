import { useEffect, useRef, useState } from "react";
import { PlanetData } from "../data/planets";
import { createSolarScene, SceneHandle } from "../scene/createSolarScene";
import SolarSystemCanvas from "./SolarSystemCanvas";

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

  const { isPlaying, selectedPlanet, onSelectPlanet, onHoverPlanet, currentDate, seekDate } = props;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let handle: SceneHandle | null = null;
    try {
      handle = createSolarScene(canvas, {
        onSelectPlanet,
        onHoverPlanet,
      });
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
  }, [onSelectPlanet, onHoverPlanet]);

  useEffect(() => {
    sceneRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    const target = seekDate ?? currentDate;
    sceneRef.current?.setDate(target);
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
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="h-full w-full touch-none" aria-label="3D-модель Солнечной системы" />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-[#b8afa2]">
          Загружаю 3D-сцену…
        </div>
      )}

      <div className="absolute bottom-24 right-4 z-10 hidden md:bottom-4 md:block">
        <div className="atlas-panel p-2">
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
            Тяни мышью — поворот, колесо — масштаб
          </p>
        </div>
      </div>
    </div>
  );
}
