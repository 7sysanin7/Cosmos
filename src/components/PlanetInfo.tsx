import { useMemo, useState } from "react";
import { PlanetData, SUN_DATA } from "../data/planets";
import { PLANET_MOONS, PLANET_PROBES, SUN_PROBES } from "../data/moonsProbes";
import { PLANET_PASSPORTS } from "../data/passports";

interface PlanetInfoProps {
  planet: PlanetData | null;
  onClose: () => void;
}

type Tab = "planet" | "moons" | "probes";

export default function PlanetInfo({ planet, onClose }: PlanetInfoProps) {
  const [tab, setTab] = useState<Tab>("planet");

  const moons = useMemo(() => (planet ? PLANET_MOONS[planet.name] ?? [] : []), [planet]);
  const probes = useMemo(() => (planet ? PLANET_PROBES[planet.name] ?? [] : []), [planet]);

  if (!planet) return null;

  const passport = PLANET_PASSPORTS[planet.name];
  const formatNumber = (n: number) => n.toLocaleString("ru-RU");

  return (
    <div className="planet-info-card glass-panel p-5 w-80 max-w-[92vw] max-h-[76vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full shadow-lg shrink-0"
            style={{
              background: `radial-gradient(circle at 35% 35%, ${planet.gradient[0]}, ${planet.gradient[1]})`,
              boxShadow: `0 0 15px ${planet.color}44`,
            }}
          />
          <div>
            <h2 className="text-xl font-bold text-white">{planet.nameRu}</h2>
            <p className="text-xs text-stone-400">{planet.name}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-stone-400 hover:text-white"
          aria-label="Закрыть"
        >
          ✕
        </button>
      </div>

      <p className="text-sm text-stone-300 mb-3 leading-relaxed">{planet.description}</p>

      <div className="mb-3 flex gap-1.5">
        {(
          [
            { id: "planet", label: "Планета" },
            { id: "moons", label: `Спутники · ${moons.length}` },
            { id: "probes", label: `Зонды · ${probes.length}` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
              tab === t.id
                ? "bg-amber-500/35 text-amber-100 ring-1 ring-amber-400/50"
                : "bg-white/5 text-stone-400 hover:bg-white/10"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "planet" && (
        <div className="space-y-2">
          <InfoRow icon="📏" label="Радиус" value={`${formatNumber(planet.radius)} км`} />
          <InfoRow icon="☀️" label="Расстояние от Солнца" value={`${formatNumber(planet.distanceFromSun)} млн км`} />
          <InfoRow icon="🔄" label="Орбитальный период" value={formatOrbitalPeriod(planet.orbitalPeriod)} />
          <InfoRow icon="🌡️" label="Температура" value={planet.temperature} />
          <InfoRow icon="🌙" label="Спутники" value={String(planet.moons)} />
          <InfoRow icon="🪐" label="Тип" value={planet.type} />
          <InfoRow icon="⚖️" label="Масса" value={planet.mass} />
          <InfoRow icon="🧲" label="Гравитация" value={planet.gravity} />
          <InfoRow icon="🕐" label="Сутки" value={planet.dayLength} />

          {passport && (
            <>
              <InfoRow icon="🧱" label="Состав" value={passport.composition} />
              <InfoRow icon="🌫️" label="Атмосфера" value={passport.atmosphere} />
              <InfoRow icon="⛏️" label="Полезные ископаемые" value={passport.resources} />
              <InfoRow icon="🌋" label="Ядро" value={passport.core} />
              <InfoRow icon="🕰️" label="Возраст" value={passport.age} />
              <div className="rounded-lg bg-amber-400/10 px-2.5 py-2 text-[11px] leading-5 text-amber-100">
                💡 {passport.fun}
              </div>
            </>
          )}

          {planet.interestingFeatures.length > 0 && (
            <div className="pt-2">
              <p className="text-[10px] uppercase tracking-wide text-stone-500 mb-1">Что посмотреть</p>
              <ul className="space-y-1">
                {planet.interestingFeatures.map((f) => (
                  <li key={f} className="flex gap-2 text-[11px] leading-4 text-stone-300">
                    <span className="text-amber-300">•</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === "moons" && (
        <div className="space-y-2">
          {moons.length === 0 && (
            <p className="text-sm text-stone-400">У {planet.nameRu} нет спутников — планета летит вокруг Солнца одна.</p>
          )}
          {moons.map((m) => (
            <div key={m.name} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full shrink-0" style={{ background: m.color }} />
                <p className="text-sm font-medium text-white">{m.name}</p>
                <span className="text-[10px] text-stone-500">{m.nameEn}</span>
              </div>
              <p className="mt-1 text-[11px] leading-4 text-stone-400">{m.note}</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1 text-[10px] text-stone-500">
                <span>⌀ {m.radiusKm.toLocaleString("ru-RU")} км</span>
                <span>🔄 {m.periodDays < 2 ? `${(m.periodDays * 24).toFixed(1)} ч` : `${m.periodDays.toFixed(1)} дн`}</span>
                <span>📏 {(m.distanceKm / 1000).toFixed(0)} тыс. км</span>
              </div>
              <p className="mt-1 text-[10px] text-amber-300/80">
                Траектория: круговая орбита вокруг {planet.nameRu}
              </p>
            </div>
          ))}
          {moons.length > 0 && (
            <p className="text-[10px] leading-4 text-stone-500">
              На схеме спутники показаны при сильном приближении: их орбиты сильно уменьшены, иначе они не поместились бы рядом с планетой.
            </p>
          )}
        </div>
      )}

      {tab === "probes" && (
        <div className="space-y-2">
          {probes.length === 0 && <p className="text-sm text-stone-400">К этой планете пока не отправляли аппараты.</p>}
          {probes.map((p) => (
            <div key={p.name} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="text-sm font-medium text-white">{p.name}</p>
                <span className="text-[10px] text-stone-500">{p.agency}</span>
              </div>
              <p className="text-[10px] text-stone-400">
                {p.launched} · {p.target} · {p.status}
              </p>
              <ul className="mt-1 space-y-1">
                {p.facts.map((f, i) => (
                  <li key={i} className="flex gap-2 text-[11px] leading-4 text-stone-300">
                    <span className="text-amber-300">•</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-1 border-b border-white/5 last:border-0">
      <span className="text-base">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-stone-500">{label}</p>
        <p className="text-[12px] text-stone-200 font-medium">{value}</p>
      </div>
    </div>
  );
}

function formatOrbitalPeriod(days: number): string {
  if (days < 365) {
    return `${days} дней`;
  }
  const years = Math.floor(days / 365);
  const remainDays = days % 365;
  if (remainDays === 0) {
    return `${years} ${years === 1 ? "год" : years < 5 ? "года" : "лет"}`;
  }
  return `${years} ${years === 1 ? "год" : years < 5 ? "года" : "лет"} ${remainDays} дн.`;
}

export function SunInfo({ onClose }: { onClose: () => void }) {
  const formatNum = (n: number) => n.toLocaleString("ru-RU");

  return (
    <div className="planet-info-card glass-panel p-5 w-80 max-w-[92vw] max-h-[76vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full shrink-0"
            style={{
              background: `radial-gradient(circle at 35% 35%, ${SUN_DATA.gradient[0]}, ${SUN_DATA.gradient[1]})`,
              boxShadow: `0 0 20px ${SUN_DATA.color}66`,
            }}
          />
          <div>
            <h2 className="text-xl font-bold text-white">{SUN_DATA.name}</h2>
            <p className="text-xs text-stone-400">{SUN_DATA.nameEn}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors text-stone-400 hover:text-white"
          aria-label="Закрыть"
        >
          ✕
        </button>
      </div>

      <p className="text-sm text-stone-300 mb-3 leading-relaxed">{SUN_DATA.description}</p>

      <div className="space-y-2">
        <InfoRow icon="📏" label="Радиус" value={`${formatNum(SUN_DATA.radius)} км`} />
        <InfoRow icon="🌡️" label="Температура" value={SUN_DATA.temperature} />
        <InfoRow icon="⭐" label="Тип" value={SUN_DATA.type} />
        <InfoRow icon="⚖️" label="Масса" value={SUN_DATA.mass} />
        <InfoRow icon="🕰️" label="Возраст" value={SUN_DATA.age} />
        <InfoRow icon="🧪" label="Состав" value={SUN_DATA.composition} />
      </div>

      <p className="mt-3 text-[10px] uppercase tracking-wide text-stone-500">Миссии к Солнцу</p>
      <div className="mt-1 space-y-2">
        {SUN_PROBES.map((p) => (
          <div key={p.name} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
            <p className="text-[12px] font-medium text-white">
              {p.name} <span className="text-[10px] text-stone-500">{p.agency}</span>
            </p>
            <p className="text-[10px] text-stone-400">
              {p.launched} · {p.status}
            </p>
            <ul className="mt-1 space-y-1">
              {p.facts.map((f, i) => (
                <li key={i} className="text-[11px] leading-4 text-stone-300">
                  • {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
