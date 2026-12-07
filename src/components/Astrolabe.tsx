import { useMemo, useState } from "react";

const LATITUDES = [
  { id: "moscow", label: "Москва", lat: 55.75 },
  { id: "sochi", label: "Сочи", lat: 43.6 },
  { id: "murmansk", label: "Мурманск", lat: 68.97 },
  { id: "spb", label: "Санкт-Петербург", lat: 59.94 },
];

const MONTHS = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];

function solarDeclination(month: number) {
  return 23.44 * Math.sin(((month + 1) * (360 / 12) - 80) * (Math.PI / 180));
}

export default function Astrolabe({ onClose }: { onClose: () => void }) {
  const [month, setMonth] = useState(new Date().getMonth());
  const [hour, setHour] = useState(12);
  const [placeId, setPlaceId] = useState("moscow");
  const [showTip, setShowTip] = useState(false);

  const place = LATITUDES.find((p) => p.id === placeId) ?? LATITUDES[0];
  const decl = solarDeclination(month);

  const result = useMemo(() => {
    const latRad = (place.lat * Math.PI) / 180;
    const decRad = (decl * Math.PI) / 180;
    const cosH0 = -Math.tan(latRad) * Math.tan(decRad);
    if (cosH0 <= -1) return { polar: "day" as const, dayLength: 24, noonAlt: 90 - place.lat + decl };
    if (cosH0 >= 1) return { polar: "night" as const, dayLength: 0, noonAlt: 90 - place.lat + decl };
    const h0 = (Math.acos(cosH0) * 180) / Math.PI;
    const dayLength = (2 * h0) / 15;
    const noonAlt = 90 - place.lat + decl;
    return { polar: null, dayLength, noonAlt };
  }, [place.lat, decl]);

  const noonAlt = result.noonAlt;
  const isDay = Math.abs(hour - 12) < result.dayLength / 2;

  const sunAzimuth = useMemo(() => {
    const hourAngle = (hour - 12) * 15;
    const latRad = (place.lat * Math.PI) / 180;
    const decRad = (decl * Math.PI) / 180;
    const haRad = (hourAngle * Math.PI) / 180;
    const az = Math.atan2(
      Math.sin(haRad),
      Math.cos(haRad) * Math.sin(latRad) - Math.tan(decRad) * Math.cos(latRad)
    );
    return ((az * 180) / Math.PI + 180) % 360;
  }, [hour, place.lat, decl]);

  const sunAltitude = useMemo(() => {
    const hourAngle = ((hour - 12) * 15 * Math.PI) / 180;
    const latRad = (place.lat * Math.PI) / 180;
    const decRad = (decl * Math.PI) / 180;
    return (Math.asin(Math.sin(latRad) * Math.sin(decRad) + Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngle)) * 180) / Math.PI;
  }, [hour, place.lat, decl]);

  const sunX = 50 + Math.sin((sunAzimuth * Math.PI) / 180) * 26;
  const sunY = 62 - Math.sin((Math.max(0, sunAltitude) * Math.PI) / 180) * 34;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm md:items-center md:p-6">
      <div className="glass-panel max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-t-2xl md:rounded-2xl" role="dialog" aria-modal="true" aria-label="Астролябия">
        <div className="max-h-[92vh] overflow-y-auto p-4 md:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white md:text-2xl">🕰️ Астролябия — древний «компьютер» неба</h2>
              <p className="text-[11px] text-stone-400 md:text-xs">
                Крути диски и смотри, как меняется Солнце на небе в течение дня и года
              </p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-stone-300 hover:bg-white/15 hover:text-white" aria-label="Закрыть">
              ✕
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
            <div className="relative mx-auto aspect-square w-full max-w-sm rounded-2xl border border-amber-500/25 bg-gradient-to-br from-[#1a1408] to-[#0b0a12] p-3">
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <defs>
                  <radialGradient id="skyGlow">
                    <stop offset="0%" stopColor="#2b3a6b" />
                    <stop offset="100%" stopColor="#06060f" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="47" fill="url(#skyGlow)" stroke="rgba(245,197,66,0.55)" strokeWidth="1.4" />
                <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(245,197,66,0.25)" strokeWidth="0.5" />
                {/* horizon */}
                <line x1="6" y1="50" x2="94" y2="50" stroke="rgba(245,197,66,0.8)" strokeWidth="0.9" />
                <text x="50" y="48" fill="rgba(245,197,66,0.75)" fontSize="2.6" textAnchor="middle">горизонт</text>
                <text x="50" y="97" fill="rgba(255,255,255,0.45)" fontSize="2.4" textAnchor="middle">под ногами — Земля</text>
                {/* altitude rings */}
                {[10, 20, 30, 40].map((r) => (
                  <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.3" />
                ))}
                {/* sun path over the year */}
                {[0, 3, 6, 9].map((m) => {
                  const alt = 90 - place.lat + solarDeclination(m);
                  const y = 50 - Math.max(0, alt) * 0.45;
                  return (
                    <line
                      key={m}
                      x1="14"
                      y1={y}
                      x2="86"
                      y2={y}
                      stroke={m === month ? "rgba(253,184,19,0.75)" : "rgba(253,184,19,0.18)"}
                      strokeWidth={m === month ? "0.9" : "0.4"}
                      strokeDasharray="2 2"
                    />
                  );
                })}
                {/* sun */}
                <circle cx={sunX} cy={sunY} r="3.4" fill="#FDB813" opacity={sunAltitude > 0 ? 1 : 0.35} />
                {sunAltitude > 0 && <circle cx={sunX} cy={sunY} r="6" fill="#FDB813" opacity="0.18" />}
                {/* observer */}
                <circle cx="50" cy="50" r="1.2" fill="#e5e7eb" />
                {/* compass points */}
                <text x="50" y="8" fill="rgba(255,255,255,0.6)" fontSize="3" textAnchor="middle">С</text>
                <text x="50" y="95.5" fill="rgba(255,255,255,0.45)" fontSize="3" textAnchor="middle">Ю</text>
                <text x="5" y="51.5" fill="rgba(255,255,255,0.6)" fontSize="3" textAnchor="middle">З</text>
                <text x="95" y="51.5" fill="rgba(255,255,255,0.6)" fontSize="3" textAnchor="middle">В</text>
              </svg>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                  <span>Месяц года</span>
                  <span className="text-white">{MONTHS[month]}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={11}
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full accent-amber-400"
                  aria-label="Месяц года"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                  <span>Время суток</span>
                  <span className="text-white">{String(hour).padStart(2, "0")}:00</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={23}
                  value={hour}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className="w-full accent-amber-400"
                  aria-label="Время суток"
                />
              </div>
              <div>
                <p className="mb-1 text-[11px] text-stone-400">Где ты находишься</p>
                <div className="flex flex-wrap gap-1.5">
                  {LATITUDES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlaceId(p.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        placeId === p.id ? "bg-amber-500/30 text-amber-100 ring-1 ring-amber-400/50" : "bg-white/5 text-stone-400 hover:bg-white/10"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wide text-amber-300">Что видно на небе</p>
                <ul className="mt-1 space-y-1 text-[11px] leading-4 text-stone-200">
                  <li>Солнце {sunAltitude > 0 ? "высоко над горизонтом" : "под горизонтом"} · высота {sunAltitude.toFixed(0)}°</li>
                  <li>Сторона света: {azimuthName(sunAzimuth)}</li>
                  <li>
                    Длина дня:{" "}
                    {result.polar === "day" ? "полярный день — Солнце не заходит" : result.polar === "night" ? "полярная ночь — Солнце не восходит" : `${result.dayLength.toFixed(1)} ч`}
                  </li>
                  <li>Максимальная высота Солнца: {noonAlt.toFixed(0)}°</li>
                  <li>{isDay ? "☀️ Сейчас день" : "🌙 Сейчас ночь"}</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setShowTip((v) => !v)}
                className="w-full rounded-lg bg-white/5 px-3 py-2 text-[11px] text-amber-200 transition hover:bg-white/10"
                aria-expanded={showTip}
              >
                Как работала астролябия?
              </button>
              {showTip && (
                <p className="rounded-lg bg-white/5 px-3 py-2 text-[11px] leading-5 text-stone-300">
                  Астролябия — это круг из металла с решёткой-арахной. Вращая её, моряки и учёные ловили на ней положение Солнца
                  и звёзд и по отмеченным дугам узнавали время и сторону света. Получается тот же принцип, который ты сейчас
                  крутишь ползунками: чем выше Солнце и чем дольше день, тем больше на небе света.
                </p>
              )}
            </div>
          </div>

          <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-stone-500">
            Высоты и длина дня посчитаны по упрощённой формуле для широты места. В полярных областях Солнце может не заходить
            или не выходить вообще — это видно по результату.
          </p>
        </div>
      </div>
    </div>
  );
}

function azimuthName(az: number) {
  const dirs = ["Север", "Северо-восток", "Восток", "Юго-восток", "Юг", "Юго-запад", "Запад", "Северо-запад"];
  const idx = Math.round(((az + 360) % 360) / 45) % 8;
  return dirs[idx];
}
