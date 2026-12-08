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
const DOCK_DISTANCE = 9;

/* Физика полёта. Единицы — мировые пиксели карты и секунды. */
const THRUST_ACCEL = 190;
const REVERSE_ACCEL = 120;
const MAX_SPEED = 210;
const TURN_RATE = 165;
const DRAG = 0.55;
const AUTOPILOT_TURN = 200;

interface ShipState {
  x: number;
  y: number;
  heading: number;
  thrust: number;
  vx: number;
  vy: number;
  fuel: number;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function revealAt(zoom: number, reveal: number) {
  return clamp((zoom - reveal * 0.55) / (reveal * 0.65), 0, 1);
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
  const [ship, setShip] = useState<ShipState>(() => ({
    x: shipPosition.x,
    y: shipPosition.y,
    heading: -90,
    thrust: 0,
    vx: 0,
    vy: 0,
    fuel: 1,
  }));
  const [goal, setGoal] = useState<{ x: number; y: number } | null>(null);
  const [autopilot, setAutopilot] = useState(false);
  const [braking, setBraking] = useState(false);
  const [starfield, setStarfield] = useState<{ x: number; y: number; r: number; o: number; d: number }[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const shipRef = useRef<ShipState>(ship);
  const goalRef = useRef<{ x: number; y: number } | null>(null);
  const autopilotRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef<{ turn: number; thrust: number }>({ turn: 0, thrust: 0 });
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
    autopilotRef.current = true;
    setAutopilot(true);
    followRef.current = true;
  }, []);

  const stopFlight = useCallback(() => {
    goalRef.current = null;
    setGoal(null);
    autopilotRef.current = false;
    setAutopilot(false);
  }, []);

  /* Клавиатура: стрелки и WASD, включая кириллическую раскладку. */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", "ф", "в", "ц", "ы"].includes(k)) {
        keysRef.current.add(k);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const blur = () => keysRef.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  /* Виртуальный штурвал для касания: направление от центра задаёт поворот и тягу. */
  const stickPadRef = useRef<HTMLDivElement>(null);
  const handleStick = (e: React.PointerEvent) => {
    const el = stickPadRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    const nx = len > 1 ? dx / len : dx;
    const ny = len > 1 ? dy / len : dy;
    stickRef.current = {
      turn: Math.abs(nx) < 0.16 ? 0 : clamp(nx, -1, 1),
      thrust: Math.abs(ny) < 0.16 ? 0 : clamp(-ny, -1, 1),
    };
  };
  const releaseStick = () => {
    stickRef.current = { turn: 0, thrust: 0 };
  };

  const handleSelect = useCallback((target: Target) => {
    /* Один клик сразу открывает карточку: подписи на карте убраны, и прежнее
        «двойное нажатие» никак не угадать. Полёт к объекту — за камерой. */
    lastTapRef.current = { target: null, at: 0 };
    const pos = targetPosition(target);
    if (pos) {
      startFlight({ x: pos.x, y: pos.y });
      setZoom((z) => clamp(Math.max(z, pos.reveal * 2.1), MIN_ZOOM, MAX_ZOOM));
    }
    onLandRef.current(target);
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

      /* Ввод: клавиши и виртуальный стик. */
      const keys = keysRef.current;
      const stick = stickRef.current;
      const keyLeft = keys.has("arrowleft") || keys.has("a") || keys.has("ф");
      const keyRight = keys.has("arrowright") || keys.has("d") || keys.has("в");
      const keyUp = keys.has("arrowup") || keys.has("w") || keys.has("ц");
      const keyDown = keys.has("arrowdown") || keys.has("s") || keys.has("ы");

      let turn = (keyRight ? 1 : 0) - (keyLeft ? 1 : 0) + stick.turn;
      turn = clamp(turn, -1, 1);
      let throttle = (keyUp ? 1 : 0) - (keyDown ? 1 : 0) + stick.thrust;
      throttle = clamp(throttle, -1, 1);

      /* Любой ручной ввод отменяет автопилот. */
      if ((Math.abs(turn) > 0.1 || Math.abs(throttle) > 0.1) && autopilotRef.current) {
        autopilotRef.current = false;
        setAutopilot(false);
        goalRef.current = null;
        setGoal(null);
      }

      const g = goalRef.current;
      let thrustLevel = 0;

      if (autopilotRef.current && g) {
        /* Автопилот: разворот к цели, разгон и автоторможение на подлёте. */
        const dx = g.x - s.x;
        const dy = g.y - s.y;
        const dist = Math.hypot(dx, dy);
        const want = (Math.atan2(dy, dx) * 180) / Math.PI;

        if (dist < DOCK_DISTANCE) {
          s.x = g.x;
          s.y = g.y;
          s.vx = 0;
          s.vy = 0;
          s.thrust = 0;
          goalRef.current = null;
          setGoal(null);
          autopilotRef.current = false;
          setAutopilot(false);
          setBraking(false);
        } else {
          /* Плавный доворот по кратчайшей дуге. */
          let diff = ((want - s.heading + 540) % 360) - 180;
          const maxTurn = AUTOPILOT_TURN * dt;
          diff = clamp(diff, -maxTurn, maxTurn);
          s.heading = (s.heading + diff + 360) % 360;

          /* Тормозной путь: v² / (2a). Приближаемся — сбрасываем газ. */
          const speedNow = Math.hypot(s.vx, s.vy);
          const brakeDist = (speedNow * speedNow) / (2 * THRUST_ACCEL * 0.9) + DOCK_DISTANCE * 2.4;
          const aligned = Math.abs(((want - s.heading + 540) % 360) - 180) < 28;

          if (aligned && dist > brakeDist) {
            thrustLevel = 1;
            setBraking(false);
          } else if (dist <= brakeDist + 30 && speedNow > 6) {
            /* Тормозим двигателем против движения. */
            const brakeDir = (Math.atan2(-s.vy, -s.vx) * 180) / Math.PI;
            let bd = ((brakeDir - s.heading + 540) % 360) - 180;
            s.heading = (s.heading + clamp(bd, -maxTurn, maxTurn) + 360) % 360;
            thrustLevel = 1;
            setBraking(true);
          } else {
            thrustLevel = 0;
            setBraking(false);
          }
          followRef.current = true;
        }
      } else {
        /* Ручной полёт: поворот и тяга с инерцией. */
        s.heading = (s.heading + turn * TURN_RATE * dt + 360) % 360;
        if (throttle > 0.05) thrustLevel = throttle;
        else if (throttle < -0.05) thrustLevel = throttle; // реверс
        setBraking(false);
      }

      /* Скорость: тяга вдоль носа, сопротивление среды, лимит. */
      const rad = (s.heading * Math.PI) / 180;
      const ax = Math.cos(rad) * thrustLevel * (thrustLevel > 0 ? THRUST_ACCEL : REVERSE_ACCEL);
      const ay = Math.sin(rad) * thrustLevel * (thrustLevel > 0 ? THRUST_ACCEL : REVERSE_ACCEL);
      s.vx += ax * dt;
      s.vy += ay * dt;

      const dragK = Math.exp(-DRAG * dt);
      s.vx *= dragK;
      s.vy *= dragK;

      const sp = Math.hypot(s.vx, s.vy);
      if (sp > MAX_SPEED) {
        s.vx = (s.vx / sp) * MAX_SPEED;
        s.vy = (s.vy / sp) * MAX_SPEED;
      }
      if (sp < 0.6 && Math.abs(thrustLevel) < 0.05) {
        s.vx = 0;
        s.vy = 0;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      /* Топливо: расходуется на тяге, медленно восполняется без газа. */
      if (Math.abs(thrustLevel) > 0.05) {
        s.fuel = clamp(s.fuel - 0.028 * Math.abs(thrustLevel) * dt, 0, 1);
      } else {
        s.fuel = clamp(s.fuel + 0.012 * dt, 0, 1);
      }

      /* Огонь сопла: тяга либо остаток скорости, чтобы пламя не гасло резко. */
      s.thrust = clamp(Math.abs(thrustLevel) * (thrustLevel < -0.05 ? 0.55 : 1) + Math.min(0.35, sp / MAX_SPEED * 0.35), 0, 1);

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

      if (
        Math.abs(s.x - shipRef.current.x) > 0.01 ||
        Math.abs(s.y - shipRef.current.y) > 0.01 ||
        Math.abs(s.thrust - shipRef.current.thrust) > 0.01 ||
        Math.abs(s.heading - shipRef.current.heading) > 0.1 ||
        Math.abs(s.fuel - shipRef.current.fuel) > 0.002
      ) {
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

  const shipSize = clamp(52 + zoom * 22, 52, 96);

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
          /* Реалистичная туманность: многослойное облако газа вместо эмодзи. */
          const hue = neb.id.endsWith("4") ? "255,140,190" : neb.id.endsWith("0") ? "130,150,255" : "150,120,255";
          return (
            <div
              key={neb.id}
              className="pointer-events-none absolute flex h-28 w-28 items-center justify-center rounded-full"
              style={{
                left: 0,
                top: 0,
                transform: `translate(${neb.x}px, ${neb.y}px) translate(-50%, -50%)`,
                opacity: 0.3 + 0.6 * r,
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
              {/* Туманность — только фон. Клик обрабатывает карта через pickAt,
                  поэтому вложенной кнопки нет: иначе pointerdown контейнера
                  перехватывает нажатие и карточка не открывается. */}
            </div>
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

              {/* Метка «Ты здесь» рядом с Солнцем убрана: при приближении она
                  налезала на корабль. Дом обозначен подписью звезды и кликом. */}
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
            <svg width="52" height="52" viewBox="-26 -26 52 52" className="drop-shadow-[0_0_10px_rgba(125,211,252,0.5)]" aria-label="Твой космолёт" role="img">
              <defs>
                <linearGradient id="hullGrad" x1="0.1" y1="0" x2="0.9" y2="1">
                  <stop offset="0%" stopColor="#f2f7fd" />
                  <stop offset="38%" stopColor="#c9d6e4" />
                  <stop offset="72%" stopColor="#8a9bad" />
                  <stop offset="100%" stopColor="#5d6d7e" />
                </linearGradient>
                <linearGradient id="hullTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                  <stop offset="55%" stopColor="#ffffff" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="#0b1520" stopOpacity="0.45" />
                </linearGradient>
                <linearGradient id="wingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#d5e1ee" />
                  <stop offset="55%" stopColor="#8fa2b6" />
                  <stop offset="100%" stopColor="#46586b" />
                </linearGradient>
                <linearGradient id="cockpitGrad" x1="0" y1="0" x2="0.4" y2="1">
                  <stop offset="0%" stopColor="#eafcff" />
                  <stop offset="38%" stopColor="#7dd3fc" />
                  <stop offset="75%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#0f2a5c" />
                </linearGradient>
                <linearGradient id="nozzleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5a6b7d" />
                  <stop offset="100%" stopColor="#1b2734" />
                </linearGradient>
                {/* пламя: горячее ядро и холодный край */}
                <linearGradient id="flameCore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="35%" stopColor="#c8f7ff" />
                  <stop offset="70%" stopColor="#5eead4" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="flameOuter" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#bfefff" stopOpacity="0.9" />
                  <stop offset="45%" stopColor="#7dd3fc" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#4338ca" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="nozzleGlow">
                  <stop offset="0%" stopColor="#e0fbff" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#5eead4" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="tailFin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9fb2c6" />
                  <stop offset="100%" stopColor="#3d4f62" />
                </linearGradient>
              </defs>

              {/* сопло и свечение выхлопа — позади корпуса */}
              <ellipse cx="0" cy="17.5" rx="8" ry="9" fill="url(#nozzleGlow)" opacity={0.35 + 0.5 * ship.thrust} />

              {/* стабилизаторы-плавники */}
              <path d="M-4.4,9.5 L-11.5,17 L-9.6,18.6 L-3.6,14 Z" fill="url(#wingGrad)" stroke="#33475c" strokeWidth="0.55" />
              <path d="M4.4,9.5 L11.5,17 L9.6,18.6 L3.6,14 Z" fill="url(#wingGrad)" stroke="#33475c" strokeWidth="0.55" />

              {/* основные крылья: стреловидные, с внутренней панелью */}
              <path d="M-4.6,-1 L-19.5,12.5 L-17.2,15.5 L-5.4,7.6 Z" fill="url(#wingGrad)" stroke="#2f4155" strokeWidth="0.6" />
              <path d="M4.6,-1 L19.5,12.5 L17.2,15.5 L5.4,7.6 Z" fill="url(#wingGrad)" stroke="#2f4155" strokeWidth="0.6" />
              <path d="M-6.2,2.4 L-16.4,11.8 L-15,13 L-6.6,7.2 Z" fill="#ffffff" opacity="0.18" />
              <path d="M6.2,2.4 L16.4,11.8 L15,13 L6.6,7.2 Z" fill="#ffffff" opacity="0.18" />

              {/* корпус: заострённый нос, расширение в середине, сужение к соплу */}
              <path
                d="M0,-24 C2.6,-20.5 4.6,-14 5.9,-7 C7.2,0 7.4,7 5.6,13 L-5.6,13 C-7.4,7 -7.2,0 -5.9,-7 C-4.6,-14 -2.6,-20.5 0,-24 Z"
                fill="url(#hullGrad)"
                stroke="#2f4155"
                strokeWidth="0.8"
              />
              {/* объём: блик сверху-слева, тень снизу-справа */}
              <path
                d="M0,-24 C2.6,-20.5 4.6,-14 5.9,-7 C7.2,0 7.4,7 5.6,13 L-5.6,13 C-7.4,7 -7.2,0 -5.9,-7 C-4.6,-14 -2.6,-20.5 0,-24 Z"
                fill="url(#hullTop)"
                opacity="0.7"
              />
              {/* осевая линия и панельные швы */}
              <path d="M0,-21 L0,11" stroke="#7b8ea3" strokeWidth="0.4" opacity="0.5" />
              <path d="M-4.2,2 Q0,3.4 4.2,2" stroke="#6d8095" strokeWidth="0.45" fill="none" opacity="0.55" />
              <path d="M-5.2,8 Q0,9.6 5.2,8" stroke="#6d8095" strokeWidth="0.45" fill="none" opacity="0.55" />

              {/* кабина: фонарь со стеклом и бликом */}
              <ellipse cx="0" cy="-9.4" rx="3.5" ry="5.4" fill="url(#cockpitGrad)" stroke="#0d2135" strokeWidth="0.7" />
              <path d="M-2.1,-12.6 Q-1.2,-9.4 -2.2,-6.4" stroke="#ffffff" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.85" />
              <ellipse cx="1.1" cy="-11.6" rx="0.85" ry="1.3" fill="#ffffff" opacity="0.5" />

              {/* хвостовое кольцо и сопло */}
              <path d="M-5.6,12.6 L5.6,12.6 L4.4,16.2 L-4.4,16.2 Z" fill="#455a6e" stroke="#263747" strokeWidth="0.5" />
              <path d="M-4,16.4 Q-2.6,18.6 0,18.6 Q2.6,18.6 4,16.4 Z" fill="url(#nozzleGrad)" stroke="#16222f" strokeWidth="0.5" />

              {/* пламя: внешний конус с колыханием */}
              <g style={{ transformOrigin: "0px 17px" }}>
                <path
                  d={`M-4.6,16.8 ${ship.thrust > 0.15 ? "Q-3.4,25 -4.4,32 Q-1.6,40 0,43 Q1.6,40 4.4,32 Q3.4,25 4.6,16.8" : "Q-3,22 -2.4,26 Q0,29 2.4,26 Q3,22 4.6,16.8"} Z`}
                  fill="url(#flameOuter)"
                  opacity={0.85 + 0.15 * ship.thrust}
                  className="flame-flicker"
                />
                <path
                  d={`M-3,16.8 ${ship.thrust > 0.15 ? "Q-2.2,24 -2.6,29 Q0,35 2.6,29 Q2.2,24 3,16.8" : "Q-1.8,21 -1.6,23.5 Q0,26 1.6,23.5 Q1.8,21 3,16.8"} Z`}
                  fill="url(#flameCore)"
                  className="flame-core"
                />
                <ellipse cx="0" cy="17.2" rx="3.4" ry="2" fill="#ffffff" opacity={0.8 + 0.2 * ship.thrust} />
              </g>
            </svg>
            {/* Пламя целиком в SVG выше: отдельные div-полоски давали вид
                «спички в сопле» и убраны. */}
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

      {/* Штурвал: тяга и поворот касанием. На ПК работает клавиатура. */}
      <div
        ref={stickPadRef}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          handleStick(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "touch") handleStick(e);
        }}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        onPointerLeave={releaseStick}
        className="absolute bottom-24 left-4 z-30 flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur md:h-28 md:w-28"
        role="application"
        aria-label="Штурвал корабля: вверх — тяга, вниз — торможение, влево и вправо — поворот"
      >
        <span className="pointer-events-none h-9 w-9 rounded-full border border-amber-300/50 bg-amber-400/15" />
        <span className="pointer-events-none absolute left-1/2 top-1.5 -translate-x-1/2 text-[9px] text-white/45">газ</span>
        <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] text-white/45">тормоз</span>
      </div>

      <div className="absolute bottom-4 left-4 z-30 rounded-xl border border-white/10 bg-black/55 px-3 py-2 backdrop-blur">
        <p className="text-[10px] leading-relaxed text-stone-300 md:text-[11px]">
          <b className="text-white">↑ / W</b> — тяга • <b className="text-white">↓ / S</b> — тормоз •{" "}
          <b className="text-white">← →</b> — поворот
          <span className="hidden md:inline"> • <b className="text-white">клик по объекту</b> — автопилот</span>
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-[10px] text-stone-400">Топливо</span>
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200 transition-[width] duration-200"
              style={{ width: `${Math.round(ship.fuel * 100)}%` }}
            />
          </span>
          <span className="text-[10px] text-amber-300">{Math.round(ship.fuel * 100)}%</span>
        </div>
        <p className="mt-1 text-[10px] text-stone-400">
          Скорость <b className="text-white">{Math.round(Math.hypot(ship.vx, ship.vy))}</b> ·{" "}
          {autopilot ? (
            <b className={braking ? "text-amber-300" : "text-emerald-300"}>
              {braking ? "автоторможение" : "автопилот"} — {Math.round(Math.hypot((goal?.x ?? 0) - ship.x, (goal?.y ?? 0) - ship.y))} ед.
            </b>
          ) : (
            <span className="text-stone-400">ручное управление</span>
          )}
        </p>
        <p className="mt-1 text-[10px] text-amber-300">
          Видно планет: <b className="text-white">{visiblePlanetCount}</b> · масштаб ×{zoom.toFixed(1)}
        </p>
      </div>

      {autopilot && (
        <button
          type="button"
          onClick={stopFlight}
          className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber-300/40 bg-amber-500/15 px-3 py-1.5 text-[11px] text-amber-100 backdrop-blur transition hover:bg-amber-500/25"
        >
          ⏹ Остановить автопилот
        </button>
      )}

      <div className="absolute right-4 top-4 z-30 rounded-xl border border-white/10 bg-black/45 px-3 py-1.5 backdrop-blur">
        <p className="text-[10px] text-stone-400">
          <span className="text-amber-300">▲</span> твой корабль
        </p>
      </div>
    </div>
  );
}
