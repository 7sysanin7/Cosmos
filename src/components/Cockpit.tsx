import { useEffect, useMemo, useState } from "react";
import { PLANETS, PlanetData, SUN_DATA } from "../data/planets";
import { QUEST_STOPS } from "../data/quest";

export type CockpitDest =
  | { kind: "system" }
  | { kind: "galaxy" }
  | { kind: "map" }
  | { kind: "events" }
  | { kind: "astrolabe" }
  | { kind: "quest" }
  | { kind: "hangar" }
  | { kind: "games" }
  | { kind: "rewards" }
  | { kind: "planet"; planet: PlanetData }
  | { kind: "sun" };

interface CockpitProps {
  onGo: (dest: CockpitDest) => void;
  rank?: { name: string; icon: string } | null;
  audio?: { sound: boolean; music: boolean };
  onToggleAudio?: (key: "sound" | "music") => void;
}

const NAV: { id: CockpitDest["kind"]; icon: string; title: string; hint: string; color: string }[] = [
  { id: "system", icon: "☀️", title: "Солнечная система", hint: "3D-виды, планеты, Луна, кометы", color: "amber" },
  { id: "galaxy", icon: "🚀", title: "Корабль по галактике", hint: "Летай и открывай планеты", color: "cyan" },
  { id: "map", icon: "🔭", title: "Карта космоса", hint: "Созвездия и зодиак", color: "indigo" },
  { id: "events", icon: "☄️", title: "События и кометы", hint: "Что увидеть на небе", color: "rose" },
  { id: "astrolabe", icon: "🕰️", title: "Астролябия", hint: "День и ночь на небе", color: "yellow" },
  { id: "quest", icon: "🎮", title: "Космический квест", hint: "Вопросы и факты", color: "emerald" },
  { id: "hangar", icon: "🛰️", title: "Войти на станцию / в корабль", hint: "Станция, шаттл, ракета, спутник", color: "sky" },
  { id: "games", icon: "⭐", title: "Игровая палуба с Ваней", hint: "4 игры · 80 уровней", color: "rose" },
  { id: "rewards", icon: "🏆", title: "Награды и звания", hint: "Достижения, звёзды, звание", color: "amber" },
];

const COLOR_CLASSES: Record<string, { ring: string; glow: string; text: string }> = {
  amber: { ring: "border-amber-400/40 hover:border-amber-300/80", glow: "from-amber-400/20", text: "text-amber-200" },
  cyan: { ring: "border-amber-400/40 hover:border-amber-300/80", glow: "from-amber-400/20", text: "text-amber-200" },
  indigo: { ring: "border-amber-400/40 hover:border-amber-300/80", glow: "from-amber-400/20", text: "text-amber-200" },
  rose: { ring: "border-red-400/40 hover:border-red-300/80", glow: "from-red-400/20", text: "text-red-200" },
  yellow: { ring: "border-amber-400/40 hover:border-amber-300/80", glow: "from-amber-400/20", text: "text-amber-200" },
  emerald: { ring: "border-green-400/40 hover:border-green-300/80", glow: "from-green-400/20", text: "text-green-200" },
  sky: { ring: "border-stone-400/40 hover:border-stone-300/80", glow: "from-stone-400/20", text: "text-stone-200" },
};

export default function Cockpit({ onGo, rank, audio, onToggleAudio }: CockpitProps) {
  const [now, setNow] = useState(new Date());
  const [fuel, setFuel] = useState(82);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    const start = () => {
      if (timer) return;
      timer = setInterval(() => {
        setNow(new Date());
        setFuel((f) => (f >= 97 ? 78 : f + 0.35));
      }, 1000);
    };

    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const stars = useMemo(() => {
    const list = [];
    for (let i = 0; i < 140; i++) {
      list.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        s: Math.random() * 1.6 + 0.4,
        o: Math.random() * 0.6 + 0.2,
        d: Math.random() * 5,
      });
    }
    return list;
  }, []);

  const nextEvent = useMemo(() => {
    const today = new Date();
    return QUEST_STOPS[Math.floor((today.getDate() + today.getMonth()) % QUEST_STOPS.length)];
  }, []);

  const clock = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const date = now.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0a0f16] text-[#f2ede3]">
      {/* ночное небо атласа */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,#16202b_0%,#0c131a_48%,#070b11_100%)]" />
        {/* координатная сетка, как на звёздных картах */}
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(200,155,108,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(200,155,108,0.35) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 78%)",
          }}
        />
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-[#f2ede3]"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.s,
              height: s.s,
              opacity: s.o,
              animation: `twinkle ${3 + s.d}s ease-in-out infinite`,
              animationDelay: `${s.d}s`,
            }}
          />
        ))}
        <div className="absolute left-1/2 top-[24%] h-44 w-44 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.28),transparent_70%)] blur-xl" />
      </div>

      {/* заголовок */}
      <div className="relative z-10 pt-5 text-center md:pt-7">
        <p className="atlas-eyebrow">звёздный атлас · для юных наблюдателей</p>
        <div className="mt-1 flex items-center justify-center gap-3">
          <h1 className="text-2xl font-bold tracking-wide md:text-4xl">Космоскоп</h1>
          {rank && (
            <span
              className="atlas-panel flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-semibold text-[#ffe6a8] md:text-[13px]"
              title={`Звание: ${rank.name}`}
            >
              <span className="text-base md:text-lg">{rank.icon}</span>
              <span className="hidden sm:inline">{rank.name}</span>
            </span>
          )}
        </div>
        <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-[#b8afa2] md:text-sm">
          Выбери пластину атласа — и отправляйся в путь
        </p>
      </div>
      <div className="absolute right-3 top-3 z-20 flex items-center gap-2 md:right-5 md:top-5">
        <button
          type="button"
          onClick={() => onToggleAudio?.("sound")}
          className="atlas-panel flex items-center gap-1.5 px-2 py-1.5 text-[12px] text-[#f2ede3] transition hover:bg-[#1a2530]"
          aria-label={audio?.sound ? "Выключить звуки" : "Включить звуки"}
          title={audio?.sound ? "Звуки включены" : "Звуки выключены"}
        >
          <span className="text-base">{audio?.sound ? "🔊" : "🔇"}</span>
        </button>
        <button
          type="button"
          onClick={() => onToggleAudio?.("music")}
          className="atlas-panel flex items-center gap-1.5 px-2 py-1.5 text-[12px] text-[#f2ede3] transition hover:bg-[#1a2530]"
          aria-label={audio?.music ? "Выключить музыку" : "Включить музыку"}
          title={audio?.music ? "Музыка включена" : "Музыка выключена"}
        >
          <span className="text-base">{audio?.music ? "🎵" : "🎶"}</span>
        </button>
        <button
          type="button"
          onClick={() => onGo({ kind: "rewards" })}
          className="atlas-panel flex items-center gap-2 px-2.5 py-1.5 text-[12px] text-[#f2ede3] transition hover:bg-[#1a2530]"
          aria-label="Открыть награды и звания"
        >
          <span className="text-base">🏆</span>
          <span className="hidden sm:inline">Награды</span>
        </button>
      </div>

      {/* пластины атласа */}
      <div className="relative z-10 mx-auto mt-4 grid max-w-4xl grid-cols-2 gap-2.5 px-3 pb-3 md:mt-6 md:grid-cols-3 md:gap-4 md:px-6">
        {NAV.map((item) => {
          const c = COLOR_CLASSES[item.color];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onGo({ kind: item.id } as CockpitDest)}
              className={`atlas-panel group relative overflow-hidden p-3 pt-4 text-left transition-colors duration-150 hover:bg-[#1a2530] md:p-4 md:pt-5 ${c.ring}`}
            >
              <span className="absolute right-2 top-2 text-[9px] tracking-[0.2em] text-[#8a8378]">
                {String(NAV.indexOf(item) + 1).padStart(2, "0")}
              </span>
              <span className="relative flex items-start gap-3">
                <span className={`atlas-tab md:h-8 md:w-8`} aria-hidden="true">
                  {item.icon}
                </span>
                <span className="min-w-0">
                  <span className="atlas-heading block text-[13px] font-bold leading-tight text-[#f2ede3] md:text-[15px]">
                    {item.title}
                  </span>
                  <span className={`mt-0.5 block text-[10px] leading-snug ${c.text} md:text-[11px]`}>{item.hint}</span>
                </span>
              </span>
              <hr className="atlas-rule mt-2.5" />
              <span className="relative mt-1.5 flex items-center gap-1.5 text-[10px] text-[#8a8378]">
                <span className="h-1 w-1 rounded-full bg-[#7fb069]" /> открыть пластину
              </span>
            </button>
          );
        })}
      </div>

      {/* нижняя линейка атласа */}
      <div className="relative z-10 mx-auto mt-1 max-w-4xl px-3 pb-4 md:px-6">
        <div className="atlas-panel p-3 md:p-4">
          <div className="grid gap-3 md:grid-cols-[1.1fr_1fr_1fr]">
            <div className="rounded border border-[#c89b6c]/20 bg-[#0e151d] px-3 py-2">
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#8a8378]">Бортовое время</p>
              <p className="font-mono text-lg font-bold tracking-wider text-[#e8a33d]">{clock}</p>
              <p className="text-[10px] text-[#b8afa2]">{date}</p>
            </div>
            <div className="rounded border border-[#c89b6c]/20 bg-[#0e151d] px-3 py-2">
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#8a8378]">Запас хода</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#1a2530]">
                <div
                  className="h-full rounded-sm bg-gradient-to-r from-[#c89b6c] to-[#e8a33d] transition-all"
                  style={{ width: `${fuel}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-[#7fb069]">{fuel.toFixed(0)}% · всё в норме</p>
            </div>
            <button
              type="button"
              onClick={() => onGo({ kind: "quest" })}
              className="rounded border border-[#e8a33d]/40 bg-[#e8a33d]/10 px-3 py-2 text-left transition hover:bg-[#e8a33d]/20"
            >
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#e8a33d]/90">Станция дня</p>
              <p className="text-[11px] font-medium text-[#f2ede3]">«{nextEvent.title}»</p>
              <p className="text-[10px] text-[#e8a33d]">Лететь →</p>
            </button>
          </div>

          <hr className="atlas-rule my-2.5" />

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => onGo({ kind: "sun" })}
              className="atlas-button shrink-0 border-[#e8a33d]/40 text-[#e8a33d]"
            >
              ☀️ Солнце
            </button>
            {PLANETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => onGo({ kind: "planet", planet: p })}
                className="atlas-button shrink-0"
                title={p.nameRu}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-[#c89b6c]/40"
                  style={{ background: `radial-gradient(circle at 35% 30%, ${p.gradient[0]}, ${p.gradient[1]})` }}
                />
                {p.nameRu}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] leading-relaxed text-[#8a8378]">
          {SUN_DATA.name} · данные по планетам основаны на открытых источниках; масштабы на схемах условные.
        </p>
      </div>
    </div>
  );
}
