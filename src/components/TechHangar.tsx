import { useState } from "react";
import { TECHVEHICLES, TechVehicle } from "../data/tech";
import StationInterior from "./StationInterior";
import SuitViewer from "./SuitViewer";

export default function TechHangar({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<TechVehicle>(TECHVEHICLES[0]);
  const [inDeck, setInDeck] = useState<string | null>(null);
  const [showSuit, setShowSuit] = useState(false);

  const deckFor = (v: TechVehicle): string | null =>
    v.id === "station" || v.id === "shuttle" || v.id === "rocket" ? v.id : null;

  if (inDeck) {
    return <StationInterior deckId={inDeck} onClose={() => setInDeck(null)} onBackToCabin={onClose} />;
  }

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#16202b_0%,#0c131a_52%,#070b11_100%)]" />

      {showSuit && <SuitViewer onClose={() => setShowSuit(false)} />}

      <div className="relative z-10 mx-auto max-w-6xl px-3 pb-6 pt-4 md:px-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-amber-300/70">ангар</p>
            <h1 className="mt-1 text-lg font-bold md:text-2xl">🚀 Техника космоса</h1>
            <p className="mt-1 text-[11px] text-stone-400 md:text-xs">
              Выбери корабль, станцию или ракету — и зайди внутрь
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowSuit(true)}
              className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[11px] text-amber-100 transition hover:bg-amber-500/25"
            >
              🧑‍🚀 Скафандр в деталях
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-stone-300 transition hover:bg-white/10"
            >
              🚪 Кабина
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
          {TECHVEHICLES.map((v) => {
            const active = v.id === selected.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelected(v)}
                aria-pressed={active}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? "border-amber-400/60 bg-amber-500/10 shadow-[0_0_24px_rgba(34,211,238,0.15)]"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
                }`}
              >
                <span className="text-2xl">{v.icon}</span>
                <p className="mt-1 text-[13px] font-semibold leading-tight text-white">{v.name}</p>
                <p className="text-[10px] text-stone-500">{v.subtitle}</p>
                <p className="mt-1 text-[10px]" style={{ color: v.color }}>
                  👥 {v.crew}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <VehicleScene vehicle={selected} />

          <div className="rounded-2xl border border-white/10 bg-[#0e151d]/90 p-3 backdrop-blur md:p-4">
            <h2 className="text-base font-bold text-white md:text-lg">
              {selected.icon} {selected.name}
            </h2>
            <p className="text-[10px] text-stone-500">{selected.nameEn}</p>
            <p className="mt-2 text-[12px] leading-5 text-stone-300">{selected.description}</p>

            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
              <Info label="Экипаж" value={selected.crew} />
              <Info label="Размер" value={selected.size} />
              <Info label="Начало" value={selected.launch} />
              <Info label="Скорость" value={selected.speed} />
            </div>

            <p className="mt-3 text-[10px] uppercase tracking-wide text-stone-500">Факты</p>
            <ul className="mt-1 space-y-1.5">
              {selected.facts.map((f) => (
                <li key={f.title} className="rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1.5">
                  <p className="text-[11px] font-medium text-white">
                    {f.icon} {f.title}
                  </p>
                  <p className="text-[10px] leading-4 text-stone-400">{f.text}</p>
                </li>
              ))}
            </ul>

            {deckFor(selected) ? (
              <button
                type="button"
                onClick={() => setInDeck(deckFor(selected))}
                className="mt-3 w-full rounded-xl bg-amber-500/25 px-3 py-2.5 text-[12px] font-semibold text-amber-50 ring-1 ring-amber-400/50 transition hover:bg-amber-500/40"
              >
                🚪 Войти внутрь · {selected.name}
              </button>
            ) : (
              <div className="mt-3 rounded-xl bg-white/5 px-3 py-2.5 text-[11px] leading-4 text-stone-500">
                🎙️ Аппарат беспилотный: внутри нет отсеков для экипажа. Изучи его факты и схему выше.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1.5">
      <p className="text-[9px] uppercase tracking-wide text-stone-500">{label}</p>
      <p className="text-[10px] leading-4 text-stone-200">{value}</p>
    </div>
  );
}

function VehicleScene({ vehicle }: { vehicle: TechVehicle }) {
  const isStation = vehicle.id === "station";
  const isRocket = vehicle.id === "rocket";
  const isShuttle = vehicle.id === "shuttle";
  const isSputnik = vehicle.id === "sputnik";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#070a15]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,rgba(30,60,120,0.35),transparent_65%)]" />
      <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label={vehicle.name}>
        <defs>
          <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e8eef7" />
            <stop offset="55%" stopColor="#b7c3d4" />
            <stop offset="100%" stopColor="#7f8ea3" />
          </linearGradient>
          <linearGradient id="solar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1e3a6b" />
            <stop offset="50%" stopColor="#3b6fb8" />
            <stop offset="100%" stopColor="#1e3a6b" />
          </linearGradient>
          <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7cc" />
            <stop offset="45%" stopColor="#ffb347" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* звёзды */}
        {Array.from({ length: 46 }).map((_, i) => (
          <circle
            key={i}
            cx={(i * 73) % 400}
            cy={(i * 37) % 300}
            r={i % 5 === 0 ? 1.3 : 0.8}
            fill="#fff"
            opacity={0.25 + ((i * 13) % 60) / 100}
          />
        ))}

        {/* Земля снизу */}
        <circle cx="200" cy="470" r="230" fill="#12305a" opacity="0.55" />
        <circle cx="200" cy="470" r="230" fill="none" stroke="#4b9fe1" strokeWidth="1.5" opacity="0.5" />
        <path d="M40 260 Q120 240 200 258 T370 250" stroke="#5eead4" strokeWidth="1.2" opacity="0.25" fill="none" />

        {isStation && (
          <g>
            <rect x="40" y="118" width="80" height="44" rx="3" fill="url(#solar)" stroke="#0b1220" />
            <rect x="280" y="118" width="80" height="44" rx="3" fill="url(#solar)" stroke="#0b1220" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <line x1="40" y1={132 + i * 14} x2="120" y2={132 + i * 14} stroke="#0a1220" strokeWidth="1" />
                <line x1="280" y1={132 + i * 14} x2="360" y2={132 + i * 14} stroke="#0a1220" strokeWidth="1" />
              </g>
            ))}
            <line x1="120" y1="140" x2="160" y2="140" stroke="#9aa9bd" strokeWidth="3" />
            <line x1="240" y1="140" x2="280" y2="140" stroke="#9aa9bd" strokeWidth="3" />
            <rect x="160" y="118" width="80" height="46" rx="8" fill="url(#metal)" stroke="#4a5a6f" />
            <rect x="196" y="164" width="8" height="42" rx="3" fill="url(#metal)" stroke="#4a5a6f" />
            <rect x="182" y="196" width="36" height="22" rx="6" fill="#c3cedd" stroke="#4a5a6f" />
            <circle cx="200" cy="140" r="6" fill="#7dd3fc" opacity="0.85" />
            <path d="M60 118 l-6 -14 l12 0 z" fill="#5786c4" opacity="0.8" />
            <path d="M340 118 l-6 -14 l12 0 z" fill="#5786c4" opacity="0.8" />
            <text x="200" y="108" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="600">
              МКС
            </text>
            <text x="200" y="240" textAnchor="middle" fill="rgba(170,190,215,0.7)" fontSize="8">
              420 км над Землёй
            </text>
          </g>
        )}

        {isShuttle && (
          <g>
            <path d="M120 190 L250 150 L300 140 L292 176 L150 214 Z" fill="url(#metal)" stroke="#5a6b80" />
            <path d="M250 150 L330 120 L338 150 L292 176 Z" fill="#cfd8e3" stroke="#5a6b80" />
            <ellipse cx="182" cy="176" rx="14" ry="6" fill="#1e3a5f" />
            <path d="M120 190 L88 206 L92 216 L150 214 Z" fill="#8d9bad" stroke="#5a6b80" />
            <path d="M300 140 L316 96 L332 100 L338 150 Z" fill="#8d9bad" opacity="0.8" />
            <rect x="336" y="126" width="10" height="20" rx="3" fill="#334155" />
            <path d="M336 130 L350 134 L350 128 L336 124 Z" fill="url(#flame)" opacity="0.9" />
            <text x="200" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
              SPACE SHUTTLE
            </text>
          </g>
        )}

        {isRocket && (
          <g>
            <rect x="186" y="120" width="28" height="110" rx="8" fill="url(#metal)" stroke="#5a6b80" />
            <path d="M200 62 L216 120 L184 120 Z" fill="#ef4444" stroke="#7f1d1d" />
            <rect x="186" y="150" width="28" height="8" fill="#ef4444" opacity="0.85" />
            <path d="M186 200 L160 240 L186 232 Z" fill="#cbd5e1" stroke="#5a6b80" />
            <path d="M214 200 L240 240 L214 232 Z" fill="#cbd5e1" stroke="#5a6b80" />
            <circle cx="200" cy="104" r="5" fill="#38bdf8" stroke="#0f2743" />
            <path d="M188 230 L200 286 L212 230 Z" fill="url(#flame)" />
            <text x="200" y="54" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="600">
              СОЮЗ
            </text>
            <text x="270" y="150" fill="rgba(200,215,235,0.8)" fontSize="8">
              3 ступени
            </text>
            <line x1="250" y1="146" x2="214" y2="140" stroke="rgba(200,215,235,0.5)" strokeWidth="1" />
            <text x="270" y="176" fill="rgba(200,215,235,0.8)" fontSize="8">
              керосин + кислород
            </text>
            <line x1="264" y1="172" x2="214" y2="164" stroke="rgba(200,215,235,0.5)" strokeWidth="1" />
          </g>
        )}

        {isSputnik && (
          <g>
            <circle cx="200" cy="150" r="34" fill="url(#metal)" stroke="#5a6b80" />
            <ellipse cx="200" cy="150" rx="34" ry="8" fill="none" stroke="#94a3b8" opacity="0.6" />
            <g stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round">
              {[0, 30, 60, 120, 150, 180, 210, 240, 330].map((a) => {
                const rad = (a * Math.PI) / 180;
                return (
                  <line
                    key={a}
                    x1={200 + Math.cos(rad) * 34}
                    y1={150 + Math.sin(rad) * 34}
                    x2={200 + Math.cos(rad) * 54}
                    y2={150 + Math.sin(rad) * 54}
                  />
                );
              })}
            </g>
            <text x="200" y="222" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="600">
              СПУТНИК-1 · 1957
            </text>
            <text x="200" y="238" textAnchor="middle" fill="rgba(200,215,235,0.7)" fontSize="8">
              «бип-бип» со всей планеты
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
