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
  | { kind: "planet"; planet: PlanetData }
  | { kind: "sun" };

interface CockpitProps {
  onGo: (dest: CockpitDest) => void;
}

const NAV: { id: CockpitDest["kind"]; icon: string; title: string; hint: string; color: string }[] = [
  { id: "system", icon: "☀️", title: "Солнечная система", hint: "3D-виды, планеты, Луна, кометы", color: "amber" },
  { id: "galaxy", icon: "🚀", title: "Корабль по галактике", hint: "Летай и открывай планеты", color: "cyan" },
  { id: "map", icon: "🔭", title: "Карта космоса", hint: "Созвездия и зодиак", color: "indigo" },
  { id: "events", icon: "☄️", title: "События и кометы", hint: "Что увидеть на небе", color: "rose" },
  { id: "astrolabe", icon: "🕰️", title: "Астролябия", hint: "День и ночь на небе", color: "yellow" },
  { id: "quest", icon: "🎮", title: "Космический квест", hint: "Вопросы и факты", color: "emerald" },
  { id: "hangar", icon: "🛰️", title: "Войти на станцию / в корабль", hint: "Станция, шаттл, ракета, спутник", color: "sky" },
];

const COLOR_CLASSES: Record<string, { ring: string; glow: string; text: string }> = {
  amber: { ring: "border-amber-400/40 hover:border-amber-300/80", glow: "from-amber-400/20", text: "text-amber-200" },
  cyan: { ring: "border-cyan-400/40 hover:border-cyan-300/80", glow: "from-cyan-400/20", text: "text-cyan-200" },
  indigo: { ring: "border-indigo-400/40 hover:border-indigo-300/80", glow: "from-indigo-400/20", text: "text-indigo-200" },
  rose: { ring: "border-rose-400/40 hover:border-rose-300/80", glow: "from-rose-400/20", text: "text-rose-200" },
  yellow: { ring: "border-yellow-400/40 hover:border-yellow-300/80", glow: "from-yellow-400/20", text: "text-yellow-200" },
  emerald: { ring: "border-emerald-400/40 hover:border-emerald-300/80", glow: "from-emerald-400/20", text: "text-emerald-200" },
  sky: { ring: "border-sky-400/40 hover:border-sky-300/80", glow: "from-sky-400/20", text: "text-sky-200" },
};

export default function Cockpit({ onGo }: CockpitProps) {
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
    <div className="relative h-screen w-full overflow-hidden bg-[#05060f] text-white">
      {/* звездное окно */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,#141a36_0%,#070812_52%,#03030a_100%)]" />
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white"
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
        <div className="absolute left-1/2 top-[26%] h-40 w-40 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,196,90,0.35),transparent_70%)] blur-xl" />
      </div>

      {/* заголовок */}
      <div className="relative z-10 pt-5 text-center md:pt-7">
        <p className="text-[10px] uppercase tracking-[0.35em] text-cyan-300/70">борт · кабина</p>
        <h1 className="mt-1 text-xl font-bold tracking-wide md:text-3xl">Интерактивный учебник по космосу</h1>
        <p className="mt-1 text-[11px] text-gray-400 md:text-sm">Выбери прибор на панели — и отправляйся в путь</p>
      </div>

      {/* приборы */}
      <div className="relative z-10 mx-auto mt-4 grid max-w-4xl grid-cols-2 gap-2.5 px-3 pb-3 md:mt-6 md:grid-cols-3 md:gap-4 md:px-6">
        {NAV.map((item) => {
          const c = COLOR_CLASSES[item.color];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onGo({ kind: item.id } as CockpitDest)}
              className={`group relative overflow-hidden rounded-2xl border bg-[#0b0e1e]/85 p-3 text-left backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-[#111530]/90 md:p-4 ${c.ring}`}
            >
              <span className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${c.glow} to-transparent opacity-0 transition-opacity group-hover:opacity-100`} />
              <span className="relative flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg md:h-11 md:w-11 md:text-xl">
                  {item.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold leading-tight text-white md:text-sm">{item.title}</span>
                  <span className={`mt-0.5 block text-[10px] leading-snug ${c.text} md:text-[11px]`}>{item.hint}</span>
                </span>
              </span>
              <span className="relative mt-2 flex items-center gap-1 text-[10px] text-gray-500">
                <span className="h-1 w-1 rounded-full bg-emerald-400" /> готов к запуску
              </span>
            </button>
          );
        })}
      </div>

      {/* приборная панель снизу */}
      <div className="relative z-10 mx-auto mt-1 max-w-4xl px-3 pb-4 md:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#080b18]/90 p-3 backdrop-blur md:p-4">
          <div className="grid gap-3 md:grid-cols-[1.1fr_1fr_1fr]">
            <div className="rounded-xl border border-white/5 bg-black/30 px-3 py-2">
              <p className="text-[9px] uppercase tracking-wider text-gray-500">Бортовые часы</p>
              <p className="font-mono text-lg font-bold tracking-wider text-cyan-200">{clock}</p>
              <p className="text-[10px] text-gray-400">{date}</p>
            </div>
            <div className="rounded-xl border border-white/5 bg-black/30 px-3 py-2">
              <p className="text-[9px] uppercase tracking-wider text-gray-500">Топливо</p>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style={{ width: `${fuel}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-emerald-300">{fuel.toFixed(0)}% · всё в норме</p>
            </div>
            <button
              type="button"
              onClick={() => onGo({ kind: "quest" })}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-left transition hover:bg-emerald-500/25"
            >
              <p className="text-[9px] uppercase tracking-wider text-emerald-300/80">Квест дня</p>
              <p className="text-[11px] font-medium text-white">Станция «{nextEvent.title}»</p>
              <p className="text-[10px] text-emerald-200/80">Лететь →</p>
            </button>
          </div>

          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => onGo({ kind: "sun" })}
              className="flex shrink-0 items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] text-amber-100 transition hover:bg-amber-400/20"
            >
              ☀️ Про Солнце
            </button>
            {PLANETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => onGo({ kind: "planet", planet: p })}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-gray-300 transition hover:bg-white/10"
                title={p.nameRu}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: `radial-gradient(circle at 35% 30%, ${p.gradient[0]}, ${p.gradient[1]})` }}
                />
                {p.nameRu}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] leading-relaxed text-gray-400">
          {SUN_DATA.name} · данные по планетам основаны на открытых источниках; масштабы на схемах условные.
        </p>
      </div>
    </div>
  );
}
