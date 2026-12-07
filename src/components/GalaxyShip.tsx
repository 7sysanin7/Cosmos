import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SYSTEMS, NEBULA_OBJECTS, GalaxySystem, SystemPlanet, GALAXY_WORLD_LIMIT } from "../data/galaxy";

export type Target =
  | { kind: "star"; id: string }
  | { kind: "planet"; id: string }
  | { kind: "nebula"; id: string };

interface Props {
  onLand: (target: Target) => void;
  dockedKey: string | null;
  shipPosition: { x: number; y: number };
}

const MIN_ZOOM = 0.22;
const MAX_ZOOM = 4.5;
const SHIP_SPEED = 130;
const DOCK_DISTANCE = 9;

interface ShipState {
  x: number;
  y: number;
  heading: number;
  thrust: number;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 2.4);
}

function revealAt(zoom: number, reveal: number) {
  return clamp((zoom - reveal * 0.55) / (reveal * 0.65), 0, 1);
}

function sameTarget(a: Target, b: Target) {
  return a.kind === b.kind && a.id === b.id;
}

/**
 * Имя экзопланеты — это имя её звезды плюс строчная латинская буква
 * ("Kepler-442" → "Kepler-442b"). Подписывать обе подписи рядом нельзя:
 * получается визуальный дубль.
 */
function isStarNameDuplicate(planetName: string, starName: string): boolean {
  const p = planetName.trim().toLowerCase();
  const s = starName.trim().toLowerCase();
  if (!s || !p.startsWith(s)) return false;
  return /^[a-h]$/.test(p.slice(s.length).trim());
}

function planetPosition(star: GalaxySystem["star"], planet: SystemPlanet) {
  const angle = (planet.angle * Math.PI) / 180;
  return {
    x: star.x + Math.cos(angle) * planet.orbit,
    y: star.y + Math.sin(angle) * planet.orbit * 0.62,
  };
}

function targetPosition(target: Target): { x: number; y: number; reveal: number } | null {
  if (target.kind === "star") {
    const system = SYSTEMS.find((s) => s.star.id === target.id);
    return system ? { x: system.star.x, y: system.star.y, reveal: system.star.reveal } : null;
  }
  if (target.kind === "nebula") {
    const neb = NEBULA_OBJECTS.find((n) => n.id === target.id);
    return neb ? { x: neb.x, y: neb.y, reveal: 1 } : null;
  }
  for (const system of SYSTEMS) {
    const planet = system.planets.find((p) => p.id === target.id);
    if (planet) {
      const pos = planetPosition(system.star, planet);
      return { ...pos, reveal: planet.reveal };
    }
  }
  return null;
}

function pickAt(world: { x: number; y: number }, hitRadius: number): Target | null {
  let best: Target | null = null;
  let bestDist = Infinity;
  const reach = hitRadius;

  for (const system of SYSTEMS) {
    for (const planet of system.planets) {
      const pos = planetPosition(system.star, planet);
      const d = Math.hypot(world.x - pos.x, world.y - pos.y);
      if (d < reach && d < bestDist) {
        bestDist = d;
        best = { kind: "planet", id: planet.id };
      }
    }
    const d = Math.hypot(world.x - system.star.x, world.y - system.star.y);
    if (d < Math.max(reach, system.star.size + 3) && d < bestDist) {
      bestDist = d;
      best = { kind: "star", id: system.star.id };
    }
  }

  for (const neb of NEBULA_OBJECTS) {
    const d = Math.hypot(world.x - neb.x, world.y - neb.y);
    if (d < reach * 1.8 && d < bestDist) {
      bestDist = d;
      best = { kind: "nebula", id: neb.id };
    }
  }

  return best;
}

export default function GalaxyShip({ onLand, dockedKey, shipPosition }: Props) {
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState(() => ({ x: shipPosition.x, y: shipPosition.y }));
  const [ship, setShip] = useState<ShipState>(() => ({ x: shipPosition.x, y: shipPosition.y, heading: -90, thrust: 0 }));
  const [goal, setGoal] = useState<{ x: number; y: number } | null>(null);
  const [starfield, setStarfield] = useState<{ x: number; y: number; r: number; o: number; d: number }[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const shipRef = useRef<ShipState>(ship);
  const goalRef = useRef<{ x: number; y: number } | null>(null);
  const pointerRef = useRef<{ id: number; startX: number; startY: number; moved: boolean } | null>(null);
  const touchCountRef = useRef(0);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const dockedRef = useRef<string | null>(dockedKey);
  const onLandRef = useRef(onLand);
  const lastTapRef = useRef<{ target: Target | null; at: number }>({ target: null, at: 0 });
  const followRef = useRef(false);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);
  useEffect(() => {
    panRef.current = pan;
  }, [pan]);
  useEffect(() => {
    onLandRef.current = onLand;
    dockedRef.current = dockedKey;
  }, [onLand, dockedKey]);

  useEffect(() => {
    const stars = [];
    for (let i = 0; i < 220; i++) {
      stars.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        r: Math.random() * 1.3 + 0.3,
        o: Math.random() * 0.5 + 0.2,
        d: Math.random() * 4,
      });
    }
    setStarfield(stars);
  }, []);

  const startFlight = useCallback((target: { x: number; y: number }) => {
    goalRef.current = target;
    setGoal(target);
  }, []);

  const handleSelect = useCallback((target: Target) => {
    const now = performance.now();
    if (lastTapRef.current.target && sameTarget(lastTapRef.current.target, target) && now - lastTapRef.current.at < 3500) {
      onLandRef.current(target);
      lastTapRef.current = { target: null, at: 0 };
      return;
    }
    lastTapRef.current = { target, at: now };
    const pos = targetPosition(target);
    if (!pos) return;
    startFlight({ x: pos.x, y: pos.y });
    setZoom((z) => clamp(Math.max(z, pos.reveal * 2.1), MIN_ZOOM, MAX_ZOOM));
  }, [startFlight]);

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: (clientX - rect.left - rect.width / 2) / zoomRef.current + panRef.current.x,
      y: (clientY - rect.top - rect.height / 2) / zoomRef.current + panRef.current.y,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    touchCountRef.current += 1;
    pointerRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const p = pointerRef.current;
    if (!p || p.id !== e.pointerId || touchCountRef.current > 1) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    if (!p.moved && Math.hypot(dx, dy) < 7) return;
    p.moved = true;
    setPan((prev) => ({ x: prev.x - dx / zoomRef.current, y: prev.y - dy / zoomRef.current }));
    pointerRef.current = { ...p, startX: e.clientX, startY: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    touchCountRef.current = Math.max(0, touchCountRef.current - 1);
    const p = pointerRef.current;
    pointerRef.current = null;
    if (!p || p.id !== e.pointerId || p.moved || touchCountRef.current > 0) return;
    const world = toWorld(e.clientX, e.clientY);
    const target = pickAt(world, Math.max(4, 10 / zoomRef.current));
    if (target) {
      handleSelect(target);
    } else {
      startFlight({ x: world.x, y: world.y });
      lastTapRef.current = { target: null, at: 0 };
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const z = zoomRef.current;
      const factor = Math.exp(-e.deltaY * 0.0016);
      const next = clamp(z * factor, MIN_ZOOM, MAX_ZOOM);
      const wx = (e.clientX - cx) / z + panRef.current.x;
      const wy = (e.clientY - cy) / z + panRef.current.y;
      panRef.current = { x: wx - (e.clientX - cx) / next, y: wy - (e.clientY - cy) / next };
      setPan(panRef.current);
      setZoom(next);
    };

    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pointerRef.current = null;
        pinchRef.current = { dist: dist(e.touches), zoom: zoomRef.current };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinchRef.current) return;
      e.preventDefault();
      const next = clamp(pinchRef.current.zoom * (dist(e.touches) / pinchRef.current.dist), MIN_ZOOM, MAX_ZOOM);
      setZoom(next);
    };

    const onTouchEnd = () => {
      pinchRef.current = null;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = { ...shipRef.current };
      const g = goalRef.current;
      const speed = SHIP_SPEED * (dockedRef.current ? 1.7 : 1);

      if (g) {
        const dx = g.x - s.x;
        const dy = g.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < DOCK_DISTANCE) {
          s.x = g.x;
          s.y = g.y;
          s.thrust = 0;
          goalRef.current = null;
          setGoal(null);
        } else {
          const step = Math.min(d, speed * easeOut(Math.min(1, d / 110)) * dt);
          s.x += (dx / d) * step;
          s.y += (dy / d) * step;
          s.heading = (Math.atan2(dy, dx) * 180) / Math.PI;
          s.thrust = 1;
          followRef.current = true;
        }
      } else {
        s.thrust *= 0.88;
      }

      // камера плавно идёт за кораблём, пока тот летит
      if (followRef.current) {
        const k = 1 - Math.pow(0.0025, dt);
        const np = {
          x: panRef.current.x + (s.x - panRef.current.x) * k,
          y: panRef.current.y + (s.y - panRef.current.y) * k,
        };
        if (Math.abs(np.x - panRef.current.x) > 0.05 || Math.abs(np.y - panRef.current.y) > 0.05) {
          panRef.current = np;
          setPan(np);
        }
      }

      const lim = GALAXY_WORLD_LIMIT;
      s.x = clamp(s.x, -lim, lim);
      s.y = clamp(s.y, -lim * 0.75, lim * 0.75);

      if (Math.abs(s.x - shipRef.current.x) > 0.01 || Math.abs(s.y - shipRef.current.y) > 0.01 || Math.abs(s.thrust - shipRef.current.thrust) > 0.01) {
        shipRef.current = s;
        setShip(s);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const centerOnShip = useCallback(() => {
    setPan({ x: shipRef.current.x, y: shipRef.current.y });
    setZoom((z) => clamp(z, 0.95, MAX_ZOOM));
  }, []);

  const zoomAround = useCallback((factor: number) => {
    setZoom((z) => clamp(z * factor, MIN_ZOOM, MAX_ZOOM));
  }, []);

  const shipSize = clamp(34 + zoom * 13, 34, 58);

  const visiblePlanetCount = useMemo(() => {
    let n = 0;
    SYSTEMS.forEach((s) => s.planets.forEach((p) => (n += revealAt(zoom, p.reveal) > 0.15 ? 1 : 0)));
    return n;
  }, [zoom]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 touch-none select-none overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 50%, #141230 0%, #08070f 42%, #070b11 100%)", cursor: "crosshair" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerRef.current = null;
        touchCountRef.current = 0;
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* Млечный Путь: широкое светящееся облако звёзд по диагонали кадра */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(114deg, transparent 34%, rgba(96,116,200,0.10) 46%, rgba(186,170,235,0.16) 51%, rgba(96,116,200,0.10) 56%, transparent 68%)",
            filter: "blur(18px)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 34% at 52% 50%, rgba(120,100,210,0.13), transparent 72%)",
          }}
        />
        {/* пылевые полосы — для объёма */}
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background:
              "linear-gradient(117deg, transparent 42%, rgba(8,7,15,0.55) 49%, rgba(8,7,15,0.25) 53%, transparent 60%)",
            filter: "blur(9px)",
          }}
        />
        {starfield.map((st, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: st.r * 2,
              height: st.r * 2,
              opacity: st.o,
              animation: `twinkle ${3 + st.d}s ease-in-out infinite`,
              animationDelay: `${st.d}s`,
            }}
          />
        ))}
      </div>

      <div
        className="absolute left-1/2 top-1/2 origin-center"
        style={{ transform: `translate(${(-pan.x * zoom).toFixed(2)}px, ${(-pan.y * zoom).toFixed(2)}px) scale(${zoom})` }}
      >
        <svg width={1} height={1} style={{ position: "absolute", overflow: "visible", left: 0, top: 0 }} className="pointer-events-none">
          <ellipse cx={0} cy={0} rx={330} ry={210} fill="none" stroke="rgba(140,120,255,0.13)" strokeWidth={62} strokeDasharray="3 16" />
          <ellipse cx={0} cy={0} rx={250} ry={158} fill="none" stroke="rgba(90,150,255,0.08)" strokeWidth={78} />
          <ellipse cx={0} cy={0} rx={420} ry={270} fill="none" stroke="rgba(255,160,220,0.05)" strokeWidth={30} />
        </svg>

        {NEBULA_OBJECTS.map((neb) => {
          const r = revealAt(zoom, 1.2);
          /* Подпись проявляется только на ближнем плане: общий вид остаётся чистым. */
          const labelAlpha = clamp((zoom - 1.35) / 0.6, 0, 1);
          /* Реалистичная туманность: многослойное облако газа вместо эмодзи. */
          const hue = neb.id.endsWith("4") ? "255,140,190" : neb.id.endsWith("0") ? "130,150,255" : "150,120,255";
          return (
            <button
              key={neb.id}
              type="button"
              onClick={() => handleSelect({ kind: "nebula", id: neb.id })}
              className="group absolute flex h-28 w-28 items-center justify-center rounded-full transition-transform hover:scale-105"
              style={{
                left: 0,
                top: 0,
                transform: `translate(${neb.x}px, ${neb.y}px) translate(-50%, -50%)`,
                opacity: 0.3 + 0.6 * r,
                pointerEvents: r > 0.3 ? "auto" : "none",
              }}
              aria-label={neb.nameRu}
              title={neb.nameRu}
            >
              <span
                className="absolute inset-[-18%] rounded-full blur-xl"
                style={{
                  background: `radial-gradient(circle at 40% 38%, rgba(${hue},0.34), rgba(${hue},0.10) 45%, transparent 72%)`,
                }}
              />
              <span
                className="absolute inset-[6%] rounded-full blur-[3px]"
                style={{
                  background: `radial-gradient(ellipse at 46% 42%, rgba(${hue},0.55), rgba(${hue},0.18) 52%, transparent 78%)`,
                }}
              />
              <svg viewBox="0 0 100 100" className="relative h-full w-full opacity-90">
                <defs>
                  <radialGradient id={`core-${neb.id}`}>
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                    <stop offset="35%" stopColor="#ffe9c9" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#ffd7a1" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="3.2" fill={`url(#core-${neb.id})`} />
                <circle cx="50" cy="46" r="1.1" fill="#fffaf0" />
              </svg>
              {/* Подпись появляется только при приближении — на общем плане карта остаётся чистым звёздным полем.
                  Второй строкой идёт только тип объекта: подробности — в карточке по клику. */}
              {labelAlpha > 0.02 && (
                <span
                  className="pointer-events-none absolute left-1/2 top-full mt-0.5 max-w-[132px] -translate-x-1/2 text-center"
                  style={{ opacity: labelAlpha }}
                >
                  <span className="block whitespace-normal text-[11px] font-semibold leading-tight text-white/90 [text-shadow:0_0_3px_#070b11,0_0_6px_#070b11]">
                    {neb.nameRu.replace("Туманность ", "")}
                  </span>
                  <span className="mt-0.5 inline-block rounded-full bg-[#070b11]/80 px-1.5 py-[1px] text-[9px] uppercase tracking-wide text-sky-200/90">
                    {neb.badge}
                  </span>
                </span>
              )}
            </button>
          );
        })}

        {SYSTEMS.map((system) => {
          const { star, planets } = system;
          const starReveal = revealAt(zoom, star.reveal);
          const visiblePlanets = planets.filter((p) => revealAt(zoom, p.reveal) > 0.2).length;
          return (
            <div key={star.id}>
              {planets.map((planet) => {
                const pos = planetPosition(star, planet);
                const shown = revealAt(zoom, planet.reveal);
                const size = clamp(planet.radius * 2 * (0.55 + zoom * 0.45), 11, 46);
                return (
                  <div key={planet.id} style={{ opacity: shown, pointerEvents: shown > 0.3 ? "auto" : "none" }}>
                    <div
                      className="absolute rounded-[50%] border border-white/[0.06]"
                      style={{
                        left: 0,
                        top: 0,
                        width: planet.orbit * 2,
                        height: planet.orbit * 2 * 0.62,
                        transform: `translate(${star.x}px, ${star.y}px) translate(-50%, -50%)`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleSelect({ kind: "planet", id: planet.id })}
                      className="group absolute rounded-full transition-[filter] hover:brightness-125"
                      style={{
                        left: 0,
                        top: 0,
                        width: size,
                        height: size,
                        transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
                      }}
                      aria-label={`${planet.nameRu} — планета звезды ${star.nameRu}`}
                    >
                      {/* гало атмосферы */}
                      <span
                        className="absolute inset-[-14%] rounded-full"
                        style={{
                          background: `radial-gradient(circle, ${planet.colors[0]}5c, transparent 68%)`,
                          filter: "blur(3px)",
                        }}
                      />
                      {/* диск планеты: свет слева сверху, тень справа снизу */}
                      <span
                        className="absolute inset-0 overflow-hidden rounded-full"
                        style={{
                          background: `
                            radial-gradient(circle at 32% 26%, ${planet.colors[0]} 0%, ${planet.colors[0]} 18%, ${planet.colors[1]} 62%, #05080d 108%)`,
                          boxShadow: `inset -${size * 0.16}px -${size * 0.16}px ${size * 0.3}px rgba(0,0,0,0.72), 0 0 ${size * 0.5}px ${planet.colors[0]}40`,
                        }}
                      >
                        {/* терминатор — мягкая граница дня и ночи */}
                        <span
                          className="absolute inset-0 rounded-full"
                          style={{
                            background:
                              "radial-gradient(circle at 78% 74%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 42%, transparent 68%)",
                          }}
                        />
                        {/* блик */}
                        <span
                          className="absolute rounded-full"
                          style={{
                            left: "20%",
                            top: "16%",
                            width: "26%",
                            height: "20%",
                            background: "radial-gradient(circle, rgba(255,255,255,0.55), transparent 70%)",
                            filter: "blur(1px)",
                          }}
                        />
                      </span>
                      {planet.ring && (
                        <span
                          className="absolute left-1/2 top-1/2 rounded-[50%]"
                          style={{
                            width: "238%",
                            height: "58%",
                            transform: "translate(-50%, -50%) rotate(-18deg)",
                            border: `${Math.max(1, size * 0.11)}px solid ${planet.colors[0]}88`,
                            boxShadow: `0 0 ${size * 0.16}px ${planet.colors[0]}55`,
                          }}
                        />
                      )}
                      {/* У экзопланет имя — это имя звезды плюс индекс ("Kepler-442b"),
                          поэтому подпись дублировала бы звезду: показываем её только по наведению. */}
                      {star.nameEn !== "Sun" && !isStarNameDuplicate(planet.nameRu, star.nameRu) && (
                        <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-[10px] tracking-wide text-white/60 transition group-hover:text-white/90">
                          {planet.nameRu}
                        </span>
                      )}
                      {star.nameEn !== "Sun" && isStarNameDuplicate(planet.nameRu, star.nameRu) && (
                        <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-[#070b11]/85 px-1.5 py-[1px] text-[10px] tracking-wide text-white/90 opacity-0 transition group-hover:opacity-100">
                          {planet.nameRu}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelect({ kind: "star", id: star.id })}
                className="absolute rounded-full"
                style={{
                  left: 0,
                  top: 0,
                  width: star.size * 2,
                  height: star.size * 2,
                  transform: `translate(${star.x}px, ${star.y}px) translate(-50%, -50%)`,
                  opacity: starReveal,
                  background: `radial-gradient(circle at 40% 40%, #ffffff, ${star.color} 45%, transparent 76%)`,
                  boxShadow: `0 0 ${star.size * 4}px ${star.color}aa, 0 0 ${star.size * 9}px ${star.color}33`,
                  pointerEvents: starReveal > 0.25 ? "auto" : "none",
                }}
                aria-label={`Звезда ${star.nameRu}`}
                title={star.nameRu}
              >
                {dockedKey === star.nameEn && (
                  <span className="absolute inset-[-8px] animate-ping rounded-full border border-amber-300/60" />
                )}
              </button>

              {(star.nameEn !== "Sun" || planets.length > 0) && (
                <div
                  className="absolute whitespace-nowrap text-center"
                  style={{
                    left: 0,
                    top: 0,
                    transform: `translate(${star.x}px, ${star.y + star.size + 8}px) translate(-50%, 0)`,
                    /* На общем плане имена звёзд не печатаем — только при приближении. */
                    opacity: clamp((zoom - 0.85) / 0.7, 0, 1),
                    pointerEvents: "none",
                  }}
                >
                  {star.nameEn !== "Sun" && (
                    <span className="text-[10px] font-medium text-white/85">{star.nameRu}</span>
                  )}
                  {zoom > Math.max(star.reveal, 1) && planets.length > 0 && (
                    <span className="ml-1 text-[9px] text-green-300/90">🪐 {visiblePlanets}/{planets.length}</span>
                  )}
                </div>
              )}

              {star.nameEn === "Sun" && (
                <div
                  className="pointer-events-none absolute flex flex-col items-center whitespace-nowrap"
                  style={{
                    left: 0,
                    top: 0,
                    transform: `translate(${star.x}px, ${star.y - star.size - 14}px) translate(-50%, -100%)`,
                  }}
                  data-earth-marker="home"
                >
                  <span className="rounded-full border border-amber-300/60 bg-amber-500/15 px-2 py-[2px] text-[9px] font-semibold tracking-wide text-amber-100 shadow-[0_0_12px_rgba(34,211,238,0.35)]">
                    🌍 ТЫ ЗДЕСЬ · ЗЕМЛЯ
                  </span>
                  <span className="mt-[2px] h-3 w-px bg-amber-300/70" />
                </div>
              )}
            </div>
          );
        })}

        {goal && (
          <div
            className="pointer-events-none absolute"
            style={{ left: 0, top: 0, transform: `translate(${goal.x}px, ${goal.y}px) translate(-50%, -50%)` }}
          >
            <div className="relative h-7 w-7">
              <span className="absolute inset-0 animate-ping rounded-full border border-green-300/50" />
              <span className="absolute inset-0 rounded-full border border-green-300/80" />
              <span className="absolute inset-[11px] rounded-full bg-green-300" />
            </div>
          </div>
        )}

        <div
          className="pointer-events-none absolute"
          style={{
            left: 0,
            top: 0,
            transform: `translate(${ship.x}px, ${ship.y}px) translate(-50%, -50%)`,
            transition: "transform 60ms linear",
          }}
        >
          <div
            className="relative"
            style={{
              transform: `rotate(${ship.heading + 90}deg)`,
              transition: "transform 120ms linear",
              width: shipSize,
              height: shipSize,
              marginLeft: -shipSize / 2,
              marginTop: -shipSize / 2,
              transformOrigin: "center",
            }}
          >
            <svg width="52" height="52" viewBox="-26 -26 52 52" className="drop-shadow-[0_0_8px_rgba(125,211,252,0.55)]" aria-label="Твой космолёт" role="img">
              <defs>
                <linearGradient id="hullGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7f8ea3" />
                  <stop offset="45%" stopColor="#eef5ff" />
                  <stop offset="100%" stopColor="#93a6bd" />
                </linearGradient>
                <linearGradient id="wingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#c8d8ea" />
                  <stop offset="100%" stopColor="#4d6076" />
                </linearGradient>
                <linearGradient id="cockpitGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#dffbff" />
                  <stop offset="60%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#1e3a8a" />
                </linearGradient>
                <radialGradient id="engineGlow">
                  <stop offset="0%" stopColor="#e0fbff" />
                  <stop offset="45%" stopColor="#5eead4" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hullSheen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="40%" stopColor="#ffffff" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0b1520" stopOpacity="0.55" />
                </linearGradient>
                <linearGradient id="finGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#aebccd" />
                  <stop offset="100%" stopColor="#3a4c60" />
                </linearGradient>
              </defs>

              {/* корпус: обтекаемый, с носом-иглой и скруглённой кормой */}
              <path
                d="M0,-23 C3.2,-19 5.4,-11 6.4,-3 C7.4,4 6.8,10 4.6,14 L-4.6,14 C-6.8,10 -7.4,4 -6.4,-3 C-5.4,-11 -3.2,-19 0,-23 Z"
                fill="url(#hullGrad)"
                stroke="#31465c"
                strokeWidth="0.8"
              />
              {/* объём корпуса: блик по левой кромке и тень справа */}
              <path
                d="M0,-23 C3.2,-19 5.4,-11 6.4,-3 C7.4,4 6.8,10 4.6,14 L-4.6,14 C-6.8,10 -7.4,4 -6.4,-3 C-5.4,-11 -3.2,-19 0,-23 Z"
                fill="url(#hullSheen)"
                opacity="0.55"
              />
              {/* стреловидные крылья с подкосом */}
              <path d="M-5.6,0 L-21,13.5 L-18.6,16 L-7.6,9.5 Z" fill="url(#finGrad)" stroke="#2b3c4f" strokeWidth="0.6" />
              <path d="M5.6,0 L21,13.5 L18.6,16 L7.6,9.5 Z" fill="url(#finGrad)" stroke="#2b3c4f" strokeWidth="0.6" />
              {/* киль и носовой обтекатель */}
              <path d="M0,-4 L2.4,7 L0,10 L-2.4,7 Z" fill="#8c9db1" opacity="0.55" />
              {/* кабина с контуром фонаря */}
              <ellipse cx="0" cy="-9.5" rx="3" ry="4.8" fill="url(#cockpitGrad)" stroke="#0d2135" strokeWidth="0.6" />
              <ellipse cx="-0.9" cy="-11" rx="0.9" ry="1.6" fill="#ffffff" opacity="0.7" />
              {/* рёбра теплозащиты у сопла */}
              <rect x="-4.8" y="11.5" width="9.6" height="2.4" rx="1.2" fill="#22303f" opacity="0.9" />
              {/* сопла */}
              <ellipse cx="-2.4" cy="15.4" rx="1.9" ry="2.4" fill="#16222f" />
              <ellipse cx="2.4" cy="15.4" rx="1.9" ry="2.4" fill="#16222f" />
              {/* пламя */}
              <ellipse cx="0" cy="19" rx="4.6" ry="6.2" fill="url(#engineGlow)" opacity={0.5 + 0.5 * ship.thrust} />
              <ellipse cx="0" cy="17.6" rx="2.2" ry="3.2" fill="#c8fbff" opacity={0.35 + 0.55 * ship.thrust} />
            </svg>
            <div
              className="absolute left-1/2 top-[27px] w-[3px] -translate-x-1/2 rounded-full bg-gradient-to-b from-amber-200 to-transparent"
              style={{ height: 14 + 18 * ship.thrust, opacity: 0.35 + 0.65 * ship.thrust, boxShadow: "0 0 8px rgba(125,211,252,0.8)" }}
            />
            <div
              className="absolute left-1/2 top-[31px] w-[3px] -translate-x-1/2 rounded-full bg-gradient-to-b from-teal-200 to-transparent"
              style={{ height: 10 + 14 * ship.thrust, opacity: 0.25 + 0.5 * ship.thrust }}
            />
          </div>
          <div
            className="absolute left-1/2 top-1/2 -z-10 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(125,211,252,0.16), transparent 70%)" }}
          />
        </div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 bg-white/25" />
        <div className="absolute left-1/2 top-1/2 h-px w-3 -translate-y-1/2 bg-white/25" />
      </div>

      <div className="absolute bottom-4 right-4 z-30 flex flex-col gap-2">
        <button type="button" onClick={() => zoomAround(1.35)} className="control-btn" aria-label="Приблизить" title="Приблизить">
          +
        </button>
        <button type="button" onClick={() => zoomAround(1 / 1.35)} className="control-btn" aria-label="Отдалить" title="Отдалить">
          −
        </button>
        <button type="button" onClick={centerOnShip} className="control-btn text-sm" aria-label="Центрировать на корабле" title="К кораблю">
          ⌖
        </button>
      </div>

      <div className="absolute bottom-4 left-4 z-30 rounded-xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur">
        <p className="text-[10px] leading-relaxed text-stone-300 md:text-[11px]">
          <b className="text-white">Тап / клик</b> — лететь • <b className="text-white">двойной</b> — посадка
          <span className="hidden md:inline"> • <b className="text-white">колесо</b> — приближение • <b className="text-white">тяни</b> — сдвиг</span>
        </p>
        <p className="mt-1 text-[10px] text-amber-300">
          Видно планет: <b className="text-white">{visiblePlanetCount}</b> · масштаб ×{zoom.toFixed(1)}
        </p>
      </div>

      <div className="absolute right-4 top-4 z-30 rounded-xl border border-white/10 bg-black/45 px-3 py-1.5 backdrop-blur">
        <p className="text-[10px] text-stone-400">
          <span className="text-amber-300">▲</span> твой корабль
        </p>
      </div>
    </div>
  );
}
