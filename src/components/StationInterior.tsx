import { useMemo, useState } from "react";
import { ISS_COMPARTMENTS, Compartment } from "../data/tech";
import { SHUTTLE_DECKS, ROCKET_DECKS, Deck } from "../data/decks";
import SuitViewer from "./SuitViewer";

const STATION_LINKS: Record<string, string[]> = {
  node: ["russian", "lab"],
  lab: ["node", "cupola", "suit"],
  cupola: ["lab"],
  russian: ["node", "cargo"],
  cargo: ["russian"],
  suit: ["lab"],
};

const STATION_LABELS: Record<string, string> = {
  node: "узел",
  lab: "лаборатория",
  cupola: "купол",
  russian: "жилой модуль",
  cargo: "грузовик",
  suit: "скафандры",
};

const DECKS: Record<string, Deck> = {
  station: {
    id: "station",
    title: "Космическая станция изнутри",
    subtitle: "Ходи по отсекам: нажми модуль на схеме или кнопку перехода.",
    vehicleId: "station",
    icon: "🛰️",
    compartments: ISS_COMPARTMENTS,
    links: STATION_LINKS,
    labels: STATION_LABELS,
  },
  shuttle: SHUTTLE_DECKS,
  rocket: ROCKET_DECKS,
};

export default function StationInterior({
  onClose,
  onBackToCabin,
  deckId = "station",
}: {
  onClose: () => void;
  onBackToCabin: () => void;
  deckId?: string;
}) {
  const deck = DECKS[deckId] ?? DECKS.station;
  const parts = deck.compartments;
  const labels = deck.labels;
  const links = deck.links;

  const [currentId, setCurrentId] = useState(parts[0]?.id ?? "node");
  const [visited, setVisited] = useState<string[]>([parts[0]?.id ?? "node"]);
  const [showSuit, setShowSuit] = useState(false);

  const current = parts.find((c) => c.id === currentId) ?? parts[0];
  const neighbors = useMemo(
    () => (links[current.id] ?? []).map((id) => parts.find((c) => c.id === id)).filter(Boolean) as Compartment[],
    [current.id, links, parts]
  );

  const go = (id: string) => {
    setCurrentId(id);
    setVisited((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#182142_0%,#0c131a_55%,#070b11_100%)]" />

      <div className="relative z-10 mx-auto max-w-6xl px-3 pb-6 pt-4 md:px-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-amber-300/70">борт · отсеки</p>
            <h1 className="mt-1 text-lg font-bold md:text-2xl">
              {deck.icon} {deck.title}
            </h1>
            <p className="mt-1 text-[11px] text-stone-400 md:text-xs">{deck.subtitle}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-stone-300 transition hover:bg-white/10"
            >
              ← Ангар
            </button>
            <button
              type="button"
              onClick={onBackToCabin}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-stone-300 transition hover:bg-white/10"
            >
              🚪 Кабина
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* схема */}
          <div className="rounded-2xl border border-white/10 bg-[#0e151d]/85 p-2 backdrop-blur md:p-3">
            <svg viewBox="0 0 460 210" className="h-auto w-full select-none" role="img" aria-label="Схема станции">
              <defs>
                <linearGradient id="modGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1b2740" />
                  <stop offset="100%" stopColor="#0d1524" />
                </linearGradient>
                <linearGradient id="panelGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1d3a6b" />
                  <stop offset="50%" stopColor="#2f5c9c" />
                  <stop offset="100%" stopColor="#1d3a6b" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2.2" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* солнечные панели */}
              <g opacity="0.85">
                <rect x="0" y="96" width="18" height="72" rx="2" fill="url(#panelGrad)" />
                {[0, 1, 2, 3].map((i) => (
                  <line key={i} x1="0" y1={104 + i * 18} x2="18" y2={104 + i * 18} stroke="#0a1220" strokeWidth="0.8" />
                ))}
                <rect x="410" y="96" width="18" height="72" rx="2" fill="url(#panelGrad)" />
                {[0, 1, 2, 3].map((i) => (
                  <line key={`r${i}`} x1="410" y1={104 + i * 18} x2="428" y2={104 + i * 18} stroke="#0a1220" strokeWidth="0.8" />
                ))}
                <line x1="18" y1="132" x2="20" y2="132" stroke="#4b6a92" strokeWidth="2" />
                <line x1="395" y1="132" x2="410" y2="132" stroke="#4b6a92" strokeWidth="2" />
              </g>

              {/* переходы */}
              {Array.from(new Set(
                Object.entries(links).flatMap(([a, list]) => list.map((b) => [a, b].sort().join("|")))
              )).map((pair) => {
                const [a, b] = pair.split("|");
                const ca = parts.find((c) => c.id === a);
                const cb = parts.find((c) => c.id === b);
                if (!ca || !cb) return null;
                const active = current.id === a || current.id === b;
                return (
                  <line
                    key={pair}
                    x1={ca.x + ca.w / 2}
                    y1={ca.y + ca.h / 2}
                    x2={cb.x + cb.w / 2}
                    y2={cb.y + cb.h / 2}
                    stroke={active ? "rgba(125,211,252,0.75)" : "rgba(120,140,180,0.25)"}
                    strokeWidth={active ? 2.4 : 1.2}
                    strokeDasharray="4 3"
                  />
                );
              })}

              {parts.map((c) => {
                const isCurrent = c.id === current.id;
                const isVisited = visited.includes(c.id);
                return (
                  <g
                    key={c.id}
                    onClick={() => go(c.id)}
                    className="cursor-pointer"
                    role="button"
                    aria-label={c.name}
                  >
                    <rect
                      x={c.x}
                      y={c.y}
                      width={c.w}
                      height={c.h}
                      rx={c.id === "cupola" ? 18 : 10}
                      fill="url(#modGrad)"
                      stroke={isCurrent ? "#7dd3fc" : isVisited ? "rgba(125,211,252,0.45)" : "rgba(255,255,255,0.2)"}
                      strokeWidth={isCurrent ? 2.2 : 1}
                      filter={isCurrent ? "url(#glow)" : undefined}
                    />
                    {isCurrent && (
                      <rect x={c.x - 3} y={c.y - 3} width={c.w + 6} height={c.h + 6} rx={14} fill="none" stroke="rgba(125,211,252,0.35)" strokeWidth="1" strokeDasharray="3 3" />
                    )}
                    <text
                      x={c.x + c.w / 2}
                      y={c.y + c.h / 2 - 2}
                      textAnchor="middle"
                      fill={isCurrent ? "#e0f2fe" : "#c7d2e5"}
                      fontSize="9"
                      fontWeight="600"
                    >
                      {c.name}
                    </text>
                    <text
                      x={c.x + c.w / 2}
                      y={c.y + c.h / 2 + 9}
                      textAnchor="middle"
                      fill="rgba(160,180,205,0.75)"
                      fontSize="6.5"
                    >
                      {labels[c.id] ?? ""}
                    </text>
                    {isVisited && !isCurrent && (
                      <circle cx={c.x + c.w - 7} cy={c.y + 7} r="2.6" fill="#34d399" />
                    )}
                  </g>
                );
              })}

              {/* астронавт */}
              <g style={{ transform: `translate(${current.x + current.w / 2}px, ${current.y + current.h / 2}px)`, transition: "transform 400ms ease" }}>
                <circle r="7" fill="#0ea5e9" opacity="0.25" />
                <text y="3.4" textAnchor="middle" fontSize="9">🧑‍🚀</text>
              </g>

              <text x="230" y="204" textAnchor="middle" fill="rgba(140,160,190,0.6)" fontSize="6.5">
                {deck.id === "station"
                  ? "400 км над Землёй · скорость 27 600 км/ч · виток за 90 минут"
                  : deck.id === "shuttle"
                  ? "Старт как ракета · посадка как планер · 135 полётов"
                  : "50 м высота · 3 ступени · орбита за ~8 минут"}
              </text>
            </svg>
          </div>

          {/* карточка отсека */}
          <div className="rounded-2xl border border-white/10 bg-[#0e151d]/90 p-3 backdrop-blur md:p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-amber-300/70">отсек</p>
                <h2 className="text-base font-bold text-white md:text-lg">{current.name}</h2>
                <p className="text-[10px] text-stone-500">{current.nameEn}</p>
              </div>
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-stone-400">
                👥 {current.crew}
              </span>
            </div>

            <p className="mt-2 text-[12px] leading-5 text-stone-300">{current.purpose}</p>

            <p className="mt-3 text-[10px] uppercase tracking-wide text-stone-500">Оборудование</p>
            {current.id === "suit" && (
              <button
                type="button"
                onClick={() => setShowSuit(true)}
                className="mt-1 w-full rounded-lg bg-amber-500/20 px-2.5 py-2 text-[11px] font-medium text-amber-50 ring-1 ring-amber-400/40 transition hover:bg-amber-500/30"
              >
                🧑‍🚀 Рассмотреть скафандр по деталям
              </button>
            )}
            <ul className="mt-1 space-y-1.5">
              {current.equipment.map((e) => (
                <li key={e.title} className="rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1.5">
                  <p className="text-[11px] font-medium text-white">
                    {e.icon} {e.title}
                  </p>
                  <p className="text-[10px] leading-4 text-stone-400">{e.text}</p>
                </li>
              ))}
            </ul>

            <p className="mt-2 rounded-lg bg-amber-400/10 px-2.5 py-1.5 text-[10px] leading-4 text-amber-100">
              💡 {current.fact}
            </p>

            <p className="mt-3 text-[10px] uppercase tracking-wide text-stone-500">Перейти</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {neighbors.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => go(n.id)}
                  className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-100 transition hover:bg-amber-500/20"
                >
                  → {n.name}
                </button>
              ))}
            </div>

            <div className="mt-3 border-t border-white/10 pt-2 text-[10px] text-stone-500">
              Изучено отсеков: {visited.length} из {parts.length}
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-white/10 bg-[#0e151d]/85 p-3 backdrop-blur">
          <p className="text-[10px] uppercase tracking-wide text-stone-500">Как это устроено</p>
          <div className="mt-1 grid gap-2 text-[11px] leading-4 text-stone-300 sm:grid-cols-3">
            <p>🔒 Все переходы — герметичные двери: станцию делят на отсеки, чтобы авария в одном не затронула другие.</p>
            <p>🌬️ Воздух гоняют вентиляторы, а кислород получают из воды электролизом.</p>
            <p>🦾 Снаружи работает робот-манипулятор: он ловит грузовые корабли и помогает космонавтам.</p>
          </div>
        </div>
      </div>
      {showSuit && <SuitViewer onClose={() => setShowSuit(false)} />}
    </div>
  );
}
