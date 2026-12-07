import { useCallback, useEffect, useRef, useState } from "react";
import GalaxyShip, { Target } from "./GalaxyShip";
import LandingCard from "./LandingCard";
import { SYSTEMS } from "../data/galaxy";

const VISITED_KEY = "multitool-cosmos-visited";

function loadVisited(): string[] {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

const ALL_PLANETS = SYSTEMS.flatMap((s) => s.planets.map((p) => ({ id: p.id, name: p.nameRu })));

export function formatDocked(target: Target | null): string | null {
  if (!target || target.kind === "nebula") return null;
  if (target.kind === "star") {
    return SYSTEMS.find((s) => s.star.id === target.id)?.star.nameEn ?? null;
  }
  for (const system of SYSTEMS) {
    if (system.planets.some((p) => p.id === target.id)) return system.star.nameEn;
  }
  return null;
}

export default function GalaxyExplorer({ onClose }: { onClose: () => void }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [docked, setDocked] = useState<Target | null>(null);
  const [visited, setVisited] = useState<string[]>(() => loadVisited());
  const shipPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      localStorage.setItem(VISITED_KEY, JSON.stringify(visited.slice(-200)));
    } catch {
      /* хранилище может быть недоступно в песочнице — просто не сохраняем */
    }
  }, [visited]);

  const handleLand = useCallback((next: Target) => {
    setTarget(next);
    setDocked(next);
    const key = next.kind === "planet" ? "p:" + next.id : next.kind === "star" ? "s:" + next.id : "n:" + next.id;
    setVisited((prev) => (prev.includes(key) ? prev : [...prev, key]));
  }, []);

  const goNext = useCallback(() => {
    const current = target && target.kind === "planet" ? target.id : null;
    const idx = ALL_PLANETS.findIndex((p) => p.id === current);
    const next = ALL_PLANETS[(idx + 1 + ALL_PLANETS.length) % ALL_PLANETS.length];
    handleLand({ kind: "planet", id: next.id });
  }, [target, handleLand]);

  const progress = Math.min(100, Math.round((visited.filter((v) => v.startsWith("p:")).length / ALL_PLANETS.length) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-[#070b11]">
      <GalaxyShip onLand={handleLand} dockedKey={formatDocked(docked)} shipPosition={shipPos.current} />

      <div className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex items-start justify-between gap-2 p-3 md:p-4">
        <div className="pointer-events-auto glass-panel flex items-center gap-3 px-3 py-2 md:px-4 md:py-3">
          <span className="text-xl md:text-2xl">🚀</span>
          <div>
            <h1 className="text-sm font-bold text-white md:text-lg">Корабль по галактике</h1>
            <p className="text-[10px] text-stone-400 md:text-xs">
              Открыто планет: {visited.filter((v) => v.startsWith("p:")).length} / {ALL_PLANETS.length} · {progress}%
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="glass-panel flex items-center gap-2 px-3 py-2 text-xs text-stone-200 transition hover:bg-white/10"
            aria-label="Вернуться к Солнечной системе"
          >
            <span className="text-base">🪐</span>
            <span className="hidden sm:inline">Солнечная система</span>
          </button>
          {target && (
            <button
              type="button"
              onClick={goNext}
              className="glass-panel px-3 py-2 text-xs text-green-200 transition hover:bg-white/10"
            >
              Следующая планета →
            </button>
          )}
        </div>
      </div>

      {target && (
        <LandingCard
          target={target}
          onClose={() => setTarget(null)}
          onNext={goNext}
        />
      )}
    </div>
  );
}
