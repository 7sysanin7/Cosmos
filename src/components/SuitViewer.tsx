import { useState } from "react";
import { SUIT_PARTS, SUIT_STEPS, SUIT_FACTS, SuitPart } from "../data/spacesuit";

export default function SuitViewer({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<SuitPart>(SUIT_PARTS[0]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm md:items-center md:p-6">
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-t-2xl border border-white/10 bg-[#070912] md:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Как устроен скафандр"
      >
        <div className="max-h-[92vh] overflow-y-auto p-3 md:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-amber-300/70">выход в космос</p>
              <h2 className="mt-0.5 text-base font-bold text-white md:text-xl">🧑‍🚀 Как устроен скафандр</h2>
              <p className="text-[11px] text-stone-400">
                Нажми на любую деталь на рисунке — узнаешь, зачем она нужна
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-stone-300 transition hover:bg-white/15 hover:text-white"
              aria-label="Закрыть"
            >
              ✕
            </button>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* рисунок */}
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#05070f]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(30,90,160,0.28),transparent_65%)]" />
              <svg viewBox="0 0 260 460" className="relative h-auto w-full" role="img" aria-label="Схема скафандра">
                <defs>
                  <linearGradient id="suitBody" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#7d8b9e" />
                    <stop offset="35%" stopColor="#e9eef6" />
                    <stop offset="70%" stopColor="#b9c5d4" />
                    <stop offset="100%" stopColor="#66737f" />
                  </linearGradient>
                  <linearGradient id="glassGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dff7ff" />
                    <stop offset="55%" stopColor="#7cc7f5" />
                    <stop offset="100%" stopColor="#1e3a8a" />
                  </linearGradient>
                  <linearGradient id="packGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#c3cedd" />
                    <stop offset="100%" stopColor="#6b7889" />
                  </linearGradient>
                </defs>

                {/* звёзды */}
                {Array.from({ length: 30 }).map((_, i) => (
                  <circle key={i} cx={(i * 91) % 260} cy={(i * 57) % 460} r={i % 4 === 0 ? 1.2 : 0.7} fill="#fff" opacity={0.18 + ((i * 13) % 50) / 100} />
                ))}

                {/* рюкзак */}
                <g
                  onPointerEnter={() => setHovered("backpack")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "backpack")!)}
                  className="cursor-pointer"
                >
                  <rect
                    x="58"
                    y="128"
                    width="30"
                    height="128"
                    rx="8"
                    fill="url(#packGrad)"
                    stroke={hovered === "backpack" || selected.id === "backpack" ? "#7dd3fc" : "#3f4d5e"}
                    strokeWidth={hovered === "backpack" || selected.id === "backpack" ? 2 : 1}
                  />
                  <line x1="64" y1="150" x2="82" y2="150" stroke="#3f4d5e" strokeWidth="1" />
                  <line x1="64" y1="176" x2="82" y2="176" stroke="#3f4d5e" strokeWidth="1" />
                  <line x1="64" y1="202" x2="82" y2="202" stroke="#3f4d5e" strokeWidth="1" />
                </g>

                {/* корпус */}
                <g
                  onPointerEnter={() => setHovered("torso")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "torso")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M104 120 Q130 110 156 120 L164 200 Q130 214 96 200 Z"
                    fill="url(#suitBody)"
                    stroke={hovered === "torso" || selected.id === "torso" ? "#7dd3fc" : "#3f4d5e"}
                    strokeWidth={hovered === "torso" || selected.id === "torso" ? 2 : 1}
                  />
                  <line x1="130" y1="116" x2="130" y2="206" stroke="#8c98a8" strokeWidth="0.8" strokeDasharray="3 3" />
                </g>

                {/* пульт */}
                <g
                  onPointerEnter={() => setHovered("panel")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "panel")!)}
                  className="cursor-pointer"
                >
                  <rect
                    x="108"
                    y="176"
                    width="44"
                    height="26"
                    rx="4"
                    fill="#25303d"
                    stroke={selected.id === "panel" || hovered === "panel" ? "#7dd3fc" : "#4a5a6f"}
                    strokeWidth={selected.id === "panel" || hovered === "panel" ? 1.8 : 0.9}
                  />
                  <circle cx="118" cy="185" r="2.6" fill="#34d399" />
                  <circle cx="127" cy="185" r="2.6" fill="#fbbf24" />
                  <circle cx="136" cy="185" r="2.6" fill="#60a5fa" />
                  <rect x="114" y="191" width="32" height="6" rx="2" fill="#111827" />
                </g>

                {/* шарниры */}
                <g
                  onPointerEnter={() => setHovered("joints")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "joints")!)}
                  className="cursor-pointer"
                >
                  {[
                    [98, 158],
                    [162, 158],
                    [112, 300],
                    [148, 300],
                  ].map(([cx, cy]) => (
                    <circle
                      key={`${cx}-${cy}`}
                      cx={cx}
                      cy={cy}
                      r="8"
                      fill="none"
                      stroke={selected.id === "joints" || hovered === "joints" ? "#7dd3fc" : "#98a6b6"}
                      strokeWidth={selected.id === "joints" || hovered === "joints" ? 2 : 1.2}
                      strokeDasharray="3 2"
                    />
                  ))}
                </g>

                {/* руки */}
                <path d="M104 128 L84 190 L88 248 L104 246 L100 188 L112 136 Z" fill="url(#suitBody)" stroke="#3f4d5e" strokeWidth="0.9" />
                <path d="M156 128 L174 190 L170 248 L154 246 L158 188 L148 136 Z" fill="url(#suitBody)" stroke="#3f4d5e" strokeWidth="0.9" />

                {/* перчатки */}
                <g
                  onPointerEnter={() => setHovered("gloves")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "gloves")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M86 246 q10 -4 20 0 l2 22 q-12 8 -24 2 z"
                    fill="#cfd8e3"
                    stroke={selected.id === "gloves" || hovered === "gloves" ? "#7dd3fc" : "#4a5a6f"}
                    strokeWidth={selected.id === "gloves" || hovered === "gloves" ? 1.8 : 1}
                  />
                  <path
                    d="M152 246 q10 -4 20 0 l2 24 q-12 6 -24 -2 z"
                    fill="#cfd8e3"
                    stroke={selected.id === "gloves" || hovered === "gloves" ? "#7dd3fc" : "#4a5a6f"}
                    strokeWidth={selected.id === "gloves" || hovered === "gloves" ? 1.8 : 1}
                  />
                  <path d="M92 270 l0 8 M100 272 l0 9 M108 270 l0 8" stroke="#8c98a8" strokeWidth="1.4" />
                  <path d="M158 272 l0 9 M166 270 l0 8 M174 268 l0 8" stroke="#8c98a8" strokeWidth="1.4" />
                </g>

                {/* ноги */}
                <path d="M108 206 L102 300 L100 386 L122 386 L120 300 L124 210 Z" fill="url(#suitBody)" stroke="#3f4d5e" strokeWidth="0.9" />
                <path d="M152 206 L158 300 L160 386 L138 386 L140 300 L136 210 Z" fill="url(#suitBody)" stroke="#3f4d5e" strokeWidth="0.9" />

                {/* охлаждающая рубашка */}
                <g
                  onPointerEnter={() => setHovered("cooling")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "cooling")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M110 232 q20 8 40 0"
                    fill="none"
                    stroke={selected.id === "cooling" || hovered === "cooling" ? "#38bdf8" : "rgba(56,189,248,0.45)"}
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                  />
                  <path
                    d="M110 250 q20 8 40 0"
                    fill="none"
                    stroke={selected.id === "cooling" || hovered === "cooling" ? "#38bdf8" : "rgba(56,189,248,0.45)"}
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                  />
                  <path d="M116 276 q6 6 14 2" fill="none" stroke="rgba(56,189,248,0.35)" strokeWidth="1.4" strokeDasharray="2 2" />
                </g>

                {/* ботинки */}
                <g
                  onPointerEnter={() => setHovered("boots")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "boots")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M94 384 L128 384 L130 400 Q110 408 90 400 Z"
                    fill="#5a6674"
                    stroke={selected.id === "boots" || hovered === "boots" ? "#7dd3fc" : "#39465a"}
                    strokeWidth={selected.id === "boots" || hovered === "boots" ? 1.8 : 1}
                  />
                  <path
                    d="M132 384 L166 384 L170 400 Q150 408 130 400 Z"
                    fill="#5a6674"
                    stroke={selected.id === "boots" || hovered === "boots" ? "#7dd3fc" : "#39465a"}
                    strokeWidth={selected.id === "boots" || hovered === "boots" ? 1.8 : 1}
                  />
                  <line x1="94" y1="397" x2="128" y2="397" stroke="#2a3441" strokeWidth="2" />
                  <line x1="134" y1="397" x2="168" y2="397" stroke="#2a3441" strokeWidth="2" />
                </g>

                {/* шея и шлем */}
                <g
                  onPointerEnter={() => setHovered("helmet")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "helmet")!)}
                  className="cursor-pointer"
                >
                  <rect x="116" y="104" width="28" height="18" rx="5" fill="#9aa9bd" stroke="#3f4d5e" />
                  <circle
                    cx="130"
                    cy="66"
                    r="44"
                    fill="url(#suitBody)"
                    stroke={selected.id === "helmet" || hovered === "helmet" ? "#7dd3fc" : "#3f4d5e"}
                    strokeWidth={selected.id === "helmet" || hovered === "helmet" ? 2.2 : 1.1}
                  />
                </g>

                {/* забрало */}
                <g
                  onPointerEnter={() => setHovered("visor")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "visor")!)}
                  className="cursor-pointer"
                >
                  <ellipse
                    cx="130"
                    cy="66"
                    rx="30"
                    ry="26"
                    fill="url(#glassGrad)"
                    stroke={selected.id === "visor" || hovered === "visor" ? "#7dd3fc" : "#31536f"}
                    strokeWidth={selected.id === "visor" || hovered === "visor" ? 2 : 1}
                  />
                  <ellipse cx="119" cy="56" rx="8" ry="5" fill="#fff" opacity="0.45" />
                </g>

                {/* трос */}
                <g
                  onPointerEnter={() => setHovered("tether")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "tether")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M96 246 q-38 20 -64 34 q-10 8 -2 18 q10 8 20 0"
                    fill="none"
                    stroke={selected.id === "tether" || hovered === "tether" ? "#fbbf24" : "#8a97a8"}
                    strokeWidth={selected.id === "tether" || hovered === "tether" ? 3 : 2}
                    strokeLinecap="round"
                  />
                  <circle cx="30" cy="296" r="4" fill="#cbd5e1" stroke="#475569" />
                </g>

                {/* метки */}
                <g fontSize="7.5" fontWeight="600">
                  <text x="196" y="40" fill="#bae6fd">① Шлем</text>
                  <text x="196" y="70" fill="#bae6fd">② Забрало</text>
                  <text x="196" y="126" fill="#e2e8f0">③ Торс</text>
                  <text x="12" y="120" fill="#cbd5e1">⑨ Рюкзак</text>
                  <text x="196" y="212" fill="#cbd5e1">④ Пульт</text>
                  <text x="196" y="264" fill="#cbd5e1">⑤ Перчатки</text>
                  <text x="196" y="336" fill="#94a3b8">⑥ Шарниры</text>
                  <text x="196" y="406" fill="#cbd5e1">⑦ Ботинки</text>
                  <text x="12" y="330" fill="#fcd34d">⑩ Трос</text>
                  <text x="196" y="300" fill="#7dd3fc">⑧ Рубашка</text>
                </g>
              </svg>
            </div>

            {/* карточка детали */}
            <div className="rounded-2xl border border-white/10 bg-[#0e151d]/90 p-3 md:p-4">
              <p className="text-[10px] uppercase tracking-wide text-amber-300/70">деталь скафандра</p>
              <h3 className="mt-0.5 text-lg font-bold text-white">{selected.name}</h3>
              <p className="text-[10px] text-stone-500">{selected.short}</p>
              <p className="mt-2 text-[12px] leading-5 text-stone-300">{selected.desc}</p>
              <p className="mt-2 rounded-lg bg-amber-400/10 px-2.5 py-1.5 text-[11px] leading-5 text-amber-100">
                💡 {selected.fact}
              </p>

              <p className="mt-3 text-[10px] uppercase tracking-wide text-stone-500">Все детали</p>
              <div className="mt-1 grid grid-cols-2 gap-1">
                {SUIT_PARTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    aria-pressed={p.id === selected.id}
                    className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition ${
                      p.id === selected.id
                        ? "border-amber-400/60 bg-amber-500/15 text-amber-50"
                        : "border-white/10 bg-white/5 text-stone-300 hover:bg-white/10"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowSteps((v) => !v)}
                className="mt-3 w-full rounded-lg bg-white/5 px-3 py-2 text-[11px] text-amber-200 transition hover:bg-white/10"
                aria-expanded={showSteps}
              >
                Как надевают скафандр?
              </button>
              {showSteps && (
                <ol className="mt-2 space-y-1">
                  {SUIT_STEPS.map((s, i) => (
                    <li key={s} className="flex gap-2 text-[11px] leading-4 text-stone-300">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-500/25 text-[9px] text-amber-100">
                        {i + 1}
                      </span>
                      {s}
                    </li>
                  ))}
                </ol>
              )}

              <ul className="mt-3 space-y-1 border-t border-white/10 pt-2">
                {SUIT_FACTS.map((f) => (
                  <li key={f} className="text-[10px] leading-4 text-stone-500">
                    • {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
