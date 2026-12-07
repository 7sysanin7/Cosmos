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
            <div className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#05070f]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_32%,rgba(30,90,160,0.3),transparent_66%)]" />
              {/* Поле шире фигуры: подписи живут в боковых полях и не задевают костюм.
                  Фигура занимает кадр по высоте почти целиком. */}
              <svg viewBox="-30 62 380 486" className="relative h-auto w-full" role="img" aria-label="Схема скафандра">
                <defs>
                  <linearGradient id="suitBody" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#93a1b3" />
                    <stop offset="16%" stopColor="#dfe7f1" />
                    <stop offset="42%" stopColor="#fbfdff" />
                    <stop offset="72%" stopColor="#cdd8e5" />
                    <stop offset="100%" stopColor="#7b8899" />
                  </linearGradient>
                  <linearGradient id="glassGrad" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="#f2fdff" />
                    <stop offset="34%" stopColor="#8fd3f7" />
                    <stop offset="72%" stopColor="#3563b8" />
                    <stop offset="100%" stopColor="#132a5c" />
                  </linearGradient>
                  <linearGradient id="goldVisor" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="#fff6d6" />
                    <stop offset="38%" stopColor="#f3c657" />
                    <stop offset="76%" stopColor="#c2801a" />
                    <stop offset="100%" stopColor="#7c4a08" />
                  </linearGradient>
                  <linearGradient id="packGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ccd7e6" />
                    <stop offset="52%" stopColor="#98a7ba" />
                    <stop offset="100%" stopColor="#59677a" />
                  </linearGradient>
                  <linearGradient id="limbGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#96a3b4" />
                    <stop offset="28%" stopColor="#eef4fb" />
                    <stop offset="66%" stopColor="#d0dae6" />
                    <stop offset="100%" stopColor="#7d8a9b" />
                  </linearGradient>
                  <linearGradient id="bootGrad" x1="0" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#94a1b2" />
                    <stop offset="58%" stopColor="#5d6b7c" />
                    <stop offset="100%" stopColor="#333e4c" />
                  </linearGradient>
                  <radialGradient id="haloGlow">
                    <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <ellipse cx="160" cy="250" rx="130" ry="230" fill="url(#haloGlow)" opacity="0.28" />

                {/* звёзды */}
                {Array.from({ length: 34 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={(i * 97) % 320}
                    cy={(i * 61) % 560}
                    r={i % 5 === 0 ? 1.2 : 0.7}
                    fill="#fff"
                    opacity={0.12 + ((i * 17) % 40) / 100}
                  />
                ))}

                {/* трос */}
                <g
                  onPointerEnter={() => setHovered("tether")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "tether")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M118 330 C84 352 54 378 38 408 C26 432 44 452 66 446 C86 440 92 418 82 404"
                    fill="none"
                    stroke={selected.id === "tether" || hovered === "tether" ? "#fbbf24" : "#8a97a8"}
                    strokeWidth={selected.id === "tether" || hovered === "tether" ? 3.2 : 2.2}
                    strokeLinecap="round"
                  />
                  <circle cx="78" cy="400" r="5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
                </g>

                {/* рюкзак жизнеобеспечения */}
                <g
                  onPointerEnter={() => setHovered("backpack")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "backpack")!)}
                  className="cursor-pointer"
                >
                  <rect
                    x="100"
                    y="172"
                    width="40"
                    height="150"
                    rx="12"
                    fill="url(#packGrad)"
                    stroke={hovered === "backpack" || selected.id === "backpack" ? "#7dd3fc" : "#46536a"}
                    strokeWidth={hovered === "backpack" || selected.id === "backpack" ? 2.2 : 1.3}
                  />
                  <rect x="107" y="186" width="26" height="8" rx="4" fill="#ffffff" opacity="0.45" />
                  <rect x="107" y="202" width="26" height="5" rx="2.5" fill="#3f4d5e" opacity="0.5" />
                  <rect x="107" y="215" width="26" height="5" rx="2.5" fill="#3f4d5e" opacity="0.5" />
                  <rect x="107" y="228" width="26" height="5" rx="2.5" fill="#3f4d5e" opacity="0.5" />
                  <circle cx="110" cy="298" r="4.6" fill="#34d399" opacity="0.9" />
                </g>

                {/* ноги */}
                {[144, 176].map((x, i) => (
                  <g key={i}>
                    <path
                      d={`M${x - 13} 344 C${x - 15} 374 ${x - 14} 400 ${x - 13} 416
                          L${x + 13} 416 C${x + 14} 400 ${x + 15} 374 ${x + 13} 344 Z`}
                      fill="url(#limbGrad)"
                      stroke="#5c6a7c"
                      strokeWidth="1.3"
                    />
                    <line x1={x - 12} y1="378" x2={x + 12} y2="378" stroke="#97a4b4" strokeWidth="1.2" opacity="0.7" />
                    <path
                      d={`M${x - 12} 416 C${x - 13} 434 ${x - 12} 448 ${x - 11} 462
                          L${x + 11} 462 C${x + 12} 448 ${x + 13} 434 ${x + 12} 416 Z`}
                      fill="url(#limbGrad)"
                      stroke="#5c6a7c"
                      strokeWidth="1.3"
                    />
                    <line x1={x - 11} y1="438" x2={x + 11} y2="438" stroke="#97a4b4" strokeWidth="1.1" opacity="0.6" />
                  </g>
                ))}

                {/* охлаждающая рубашка */}
                <g
                  onPointerEnter={() => setHovered("cooling")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "cooling")!)}
                  className="cursor-pointer"
                >
                  {[272, 288, 304].map((y) => (
                    <path
                      key={y}
                      d={`M138 ${y} q22 7 44 0`}
                      fill="none"
                      stroke={selected.id === "cooling" || hovered === "cooling" ? "#38bdf8" : "rgba(56,189,248,0.38)"}
                      strokeWidth="1.9"
                      strokeDasharray="3.5 3"
                    />
                  ))}
                  {[352, 368].map((y) => (
                    <g key={y}>
                      <path d={`M136 ${y} q8 5 16 1`} fill="none" stroke={selected.id === "cooling" || hovered === "cooling" ? "#38bdf8" : "rgba(56,189,248,0.3)"} strokeWidth="1.5" strokeDasharray="3 3" />
                      <path d={`M168 ${y} q8 5 16 1`} fill="none" stroke={selected.id === "cooling" || hovered === "cooling" ? "#38bdf8" : "rgba(56,189,248,0.3)"} strokeWidth="1.5" strokeDasharray="3 3" />
                    </g>
                  ))}
                </g>

                {/* ботинки */}
                <g
                  onPointerEnter={() => setHovered("boots")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "boots")!)}
                  className="cursor-pointer"
                >
                  {[132, 166].map((x) => (
                    <g key={x}>
                      <path
                        d={`M${x} 460 L${x + 20} 460 L${x + 23} 482 Q${x + 10} 490 ${x - 5} 482 Z`}
                        fill="url(#bootGrad)"
                        stroke={selected.id === "boots" || hovered === "boots" ? "#7dd3fc" : "#2f3a47"}
                        strokeWidth={selected.id === "boots" || hovered === "boots" ? 2 : 1.4}
                      />
                      <line x1={x - 3} y1="478" x2={x + 21} y2="478" stroke="#1f2831" strokeWidth="2.6" />
                      <rect x={x + 2} y="462" width="16" height="4" rx="2" fill="#a3b0bf" opacity="0.45" />
                    </g>
                  ))}
                </g>

                {/* шарниры */}
                <g
                  onPointerEnter={() => setHovered("joints")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "joints")!)}
                  className="cursor-pointer"
                >
                  {[
                    [124, 210],
                    [196, 210],
                    [112, 292],
                    [208, 292],
                    [144, 416],
                    [176, 416],
                  ].map(([cx, cy]) => (
                    <g key={`${cx}-${cy}`}>
                      <circle cx={cx} cy={cy} r="9" fill="none" stroke="#8797a9" strokeWidth="1.3" opacity="0.45" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r="7"
                        fill="none"
                        stroke={selected.id === "joints" || hovered === "joints" ? "#7dd3fc" : "#a8b6c7"}
                        strokeWidth={selected.id === "joints" || hovered === "joints" ? 2.2 : 1.5}
                        strokeDasharray="3 2.6"
                      />
                    </g>
                  ))}
                </g>

                {/* руки: плечо, локоть, предплечье */}
                <path d="M126 212 C114 236 108 262 108 288 L122 290 C124 266 130 240 140 218 Z" fill="url(#limbGrad)" stroke="#5c6a7c" strokeWidth="1.3" />
                <path d="M194 212 C206 236 212 262 212 288 L198 290 C196 266 190 240 180 218 Z" fill="url(#limbGrad)" stroke="#5c6a7c" strokeWidth="1.3" />
                <path d="M108 288 C106 310 106 326 108 342 L122 342 C123 326 123 310 122 290 Z" fill="url(#limbGrad)" stroke="#5c6a7c" strokeWidth="1.3" />
                <path d="M212 288 C214 310 214 326 212 342 L198 342 C197 326 197 310 198 290 Z" fill="url(#limbGrad)" stroke="#5c6a7c" strokeWidth="1.3" />
                <ellipse cx="115" cy="292" rx="13" ry="9" fill="#c3cedd" stroke="#5c6a7c" strokeWidth="1.2" />
                <ellipse cx="205" cy="292" rx="13" ry="9" fill="#c3cedd" stroke="#5c6a7c" strokeWidth="1.2" />

                {/* перчатки */}
                <g
                  onPointerEnter={() => setHovered("gloves")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "gloves")!)}
                  className="cursor-pointer"
                >
                  <path d="M105 340 q10 -4 19 0 l3 21 q-13 9 -25 2 z" fill="#dfe7f2" stroke={selected.id === "gloves" || hovered === "gloves" ? "#7dd3fc" : "#5b6979"} strokeWidth={selected.id === "gloves" || hovered === "gloves" ? 2 : 1.3} />
                  <path d="M196 340 q10 -4 19 0 l3 23 q-13 7 -25 -2 z" fill="#dfe7f2" stroke={selected.id === "gloves" || hovered === "gloves" ? "#7dd3fc" : "#5b6979"} strokeWidth={selected.id === "gloves" || hovered === "gloves" ? 2 : 1.3} />
                  <path d="M109 361 l0 8 M115 363 l0 8 M121 361 l0 8" stroke="#8c98a8" strokeWidth="1.4" />
                  <path d="M201 363 l0 8 M207 361 l0 8 M213 359 l0 8" stroke="#8c98a8" strokeWidth="1.4" />
                </g>

                {/* торс */}
                <g
                  onPointerEnter={() => setHovered("torso")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "torso")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M143 180 C153 174 167 174 177 180
                       L190 216 C194 240 194 262 192 282
                       C194 306 192 330 188 344
                       L132 344 C128 330 126 306 128 282
                       C126 262 126 240 130 216 Z"
                    fill="url(#suitBody)"
                    stroke={hovered === "torso" || selected.id === "torso" ? "#7dd3fc" : "#5c6a7c"}
                    strokeWidth={hovered === "torso" || selected.id === "torso" ? 2.2 : 1.5}
                  />
                  <path d="M143 180 C153 174 167 174 177 180 L175 194 C165 188 155 188 145 194 Z" fill="#ffffff" opacity="0.55" />
                  <path d="M160 178 L160 346" stroke="#8f9cae" strokeWidth="0.9" strokeDasharray="5 4" opacity="0.55" />
                  <path d="M130 326 Q160 334 190 326" stroke="#7c8b9d" strokeWidth="1" fill="none" opacity="0.45" />
                  <path d="M132 210 Q160 218 188 210" stroke="#7c8b9d" strokeWidth="1" fill="none" opacity="0.45" />
                </g>

                {/* пульт на груди */}
                <g
                  onPointerEnter={() => setHovered("panel")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "panel")!)}
                  className="cursor-pointer"
                >
                  <rect
                    x="141"
                    y="252"
                    width="38"
                    height="27"
                    rx="5"
                    fill="#1d2733"
                    stroke={selected.id === "panel" || hovered === "panel" ? "#7dd3fc" : "#4a5a6f"}
                    strokeWidth={selected.id === "panel" || hovered === "panel" ? 2 : 1.1}
                  />
                  <circle cx="150" cy="261" r="2.7" fill="#34d399" />
                  <circle cx="160" cy="261" r="2.7" fill="#fbbf24" />
                  <circle cx="170" cy="261" r="2.7" fill="#60a5fa" />
                  <rect x="147" y="269" width="26" height="6" rx="2" fill="#0d131b" />
                </g>

                {/* кольцо шеи и шлем */}
                <g
                  onPointerEnter={() => setHovered("helmet")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "helmet")!)}
                  className="cursor-pointer"
                >
                  <ellipse cx="160" cy="178" rx="38" ry="11" fill="#a6b4c5" stroke="#4d5a69" strokeWidth="1.4" />
                  <ellipse cx="160" cy="173" rx="38" ry="8" fill="#e2e9f2" opacity="0.7" />
                  {/* шлем: круглый купол, как у «Орлана» */}
                  <path
                    d="M122 168 C122 118 138 94 160 94 C182 94 198 118 198 168 C198 180 182 186 160 186 C138 186 122 180 122 168 Z"
                    fill="url(#suitBody)"
                    stroke={selected.id === "helmet" || hovered === "helmet" ? "#7dd3fc" : "#4f5d6d"}
                    strokeWidth={selected.id === "helmet" || hovered === "helmet" ? 2.4 : 1.6}
                  />
                  <path d="M129 156 C133 124 143 104 156 97 C146 115 138 136 136 156 Z" fill="#ffffff" opacity="0.5" />
                </g>

                {/* забрало — золотое, как у настоящего скафандра */}
                <g
                  onPointerEnter={() => setHovered("visor")}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => setSelected(SUIT_PARTS.find((p) => p.id === "visor")!)}
                  className="cursor-pointer"
                >
                  <path
                    d="M128 160 C128 122 141 103 160 103 C179 103 192 122 192 160 C192 172 178 178 160 178 C142 178 128 172 128 160 Z"
                    fill="url(#goldVisor)"
                    stroke={selected.id === "visor" || hovered === "visor" ? "#7dd3fc" : "#8a5a12"}
                    strokeWidth={selected.id === "visor" || hovered === "visor" ? 2.2 : 1.3}
                  />
                  <ellipse cx="146" cy="131" rx="10" ry="6.5" fill="#ffffff" opacity="0.6" transform="rotate(-28 146 131)" />
                  <ellipse cx="177" cy="154" rx="4.4" ry="3" fill="#ffffff" opacity="0.32" />
                  <path d="M132 164 Q160 171 188 164" stroke="#ffffff" strokeWidth="1.4" fill="none" opacity="0.35" />
                </g>

                {/* метки — в боковых полях, чтобы не задевать фигуру */}
                <g fontSize="13" fontWeight="600">
                  <text x="228" y="118" fill="#bae6fd">① Шлем</text>
                  <text x="228" y="146" fill="#bae6fd">② Забрало</text>
                  <text x="228" y="226" fill="#e2e8f0">③ Торс</text>
                  <text x="228" y="272" fill="#cbd5e1">④ Пульт</text>
                  <text x="228" y="356" fill="#cbd5e1">⑤ Перчатки</text>
                  <text x="228" y="422" fill="#94a3b8">⑥ Шарниры</text>
                  <text x="228" y="482" fill="#cbd5e1">⑦ Ботинки</text>
                  <text x="228" y="310" fill="#7dd3fc">⑧ Рубашка</text>
                  <text x="-96" y="236" fill="#cbd5e1">⑨ Рюкзак</text>
                  <text x="-96" y="436" fill="#fcd34d">⑩ Трос</text>
                </g>
                <g stroke="#7dd3fc" strokeWidth="1" opacity="0.3">
                  <line x1="200" y1="132" x2="226" y2="116" />
                  <line x1="194" y1="224" x2="226" y2="226" />
                  <line x1="196" y1="268" x2="226" y2="272" />
                  <line x1="196" y1="320" x2="226" y2="310" />
                  <line x1="122" y1="232" x2="86" y2="234" />
                  <line x1="76" y1="410" x2="20" y2="434" />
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

              <ul className="mt-3 space-y-2 border-t border-white/10 pt-2">
                {SUIT_FACTS.map((f) => (
                  <li key={f} className="flex gap-2 text-[13px] leading-6 text-stone-300">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300/70" />
                    <span>{f}</span>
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
