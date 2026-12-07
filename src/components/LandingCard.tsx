import { useMemo, useState } from "react";
import { SYSTEMS, NEBULA_OBJECTS, encyclopediaFor, exoplanetFacts } from "../data/galaxy";
import { PLANET_PASSPORTS } from "../data/passports";

export type LandTarget =
  | { kind: "star"; id: string }
  | { kind: "planet"; id: string }
  | { kind: "nebula"; id: string };

interface LandingCardProps {
  target: LandTarget;
  onClose: () => void;
  onNext: () => void;
}

const TABS = [
  { id: "facts", label: "Факты" },
  { id: "passport", label: "Паспорт" },
  { id: "compare", label: "Сравнение" },
] as const;

function formatNumber(n: number) {
  return n.toLocaleString("ru-RU");
}

export default function LandingCard({ target, onClose, onNext }: LandingCardProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("facts");

  const info = useMemo(() => {
    if (target.kind === "nebula") {
      const neb = NEBULA_OBJECTS.find((n) => n.id === target.id);
      return neb
        ? {
            kind: "nebula" as const,
            name: neb.nameRu,
            nameEn: neb.nameEn,
            icon: neb.icon,
            color: "#a78bfa",
            description: neb.what || neb.info,
            facts: neb.facts.map((t) => ({ icon: "🌌", text: t })),
            passport: [
              { label: "Что это", value: neb.badge },
              { label: "Своими словами", value: neb.short || "объект глубокого космоса" },
              ...neb.inside.map((item, i) => ({ label: i === 0 ? "Что внутри" : " ", value: item })),
            ],
            headline: "",
          }
        : null;
    }

    if (target.kind === "star") {
      const system = SYSTEMS.find((s) => s.star.id === target.id);
      if (!system) return null;
      const passport = [
        { label: "Свезда находится", value: "В нашей Галактике — Млечном Пути" },
        { label: "Планет в системе", value: String(system.planets.length) },
        { label: "Тип объекта", value: system.star.nameEn === "Sun" ? "Жёлтый карлик (G2V)" : "Звезда" },
      ];
      const extra = encyclopediaFor(system.star.nameEn);
      if (extra) {
        passport.push(
          { label: "Масса", value: extra.mass },
          { label: "Сутки (оборот)", value: extra.dayLength },
          { label: "Год у звезды", value: extra.yearLength },
          { label: "Температура", value: extra.temp },
        );
      }
      return {
        kind: "star" as const,
        name: system.star.nameRu,
        nameEn: system.star.nameEn,
        icon: "⭐",
        color: system.star.color,
        description: system.star.info,
        facts: system.star.facts.map((t) => ({ icon: "✨", text: t })),
        passport,
        headline: "",
      };
    }

    for (const system of SYSTEMS) {
      const planet = system.planets.find((p) => p.id === target.id);
      if (!planet) continue;
      const extra = encyclopediaFor(planet.key);
      const exo = exoplanetFacts(planet.key);
      const rich = PLANET_PASSPORTS[planet.key];
      const passport = [
        { label: "Тип", value: extra ? "Планета Солнечной системы" : "Экзопланета" },
        { label: "Звезда-хозяин", value: system.star.nameRu },
        { label: "Спутники", value: extra?.moons ?? "неизвестно" },
        { label: "Сутки", value: extra?.dayLength ?? "неизвестно" },
        { label: "Год", value: extra?.yearLength ?? "неизвестно" },
        { label: "Температура", value: extra?.temp ?? "неизвестно" },
        { label: "Масса", value: extra?.mass ?? "похожа на Землю (оценка)" },
      ];
      if (rich) {
        passport.push(
          { label: "Состав", value: rich.composition },
          { label: "Атмосфера", value: rich.atmosphere },
          { label: "Полезные ископаемые", value: rich.resources },
          { label: "Ядро", value: rich.core },
          { label: "Возраст", value: rich.age }
        );
      }
      let facts = planet.facts;
      if (extra) {
        facts = [...facts, ...extra.extraFacts.map((t) => ({ icon: "🔭", text: t }))];
      }
      if (exo) {
        facts = [...facts, ...exo.facts, { icon: "🗒️", text: exo.headline }];
      }
      return {
        kind: "planet" as const,
        name: planet.nameRu,
        nameEn: planet.nameEn,
        icon: "🪐",
        color: planet.colors[0],
        description: planet.description,
        facts,
        passport,
        headline: "",
      };
    }
    return null;
  }, [target]);

  if (!info) return null;

  const total = info.facts.length;
  const compare = buildCompare(info.passport);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm md:items-center md:p-6">
      <div
        className="glass-panel max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-t-2xl md:rounded-2xl animate-[slideIn_0.25s_ease-out]"
        role="dialog"
        aria-modal="true"
        aria-label={`Энциклопедия: ${info.name}`}
      >
        <div className="max-h-[88vh] overflow-y-auto p-5 md:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl"
                style={{ background: `radial-gradient(circle at 35% 30%, ${info.color}, rgba(10,10,30,0.9))` }}
              >
                {info.icon}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white md:text-2xl">{info.name}</h2>
                <p className="text-xs text-stone-400">
                  {info.nameEn} · {info.kind === "planet" ? "планета" : info.kind === "star" ? "звезда" : "туманность"}
                </p>
              </div>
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

          <p className="mb-4 text-sm leading-relaxed text-stone-200">{info.description}</p>

          <div className="mb-3 flex gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  tab === t.id
                    ? "bg-amber-500/35 text-amber-100 ring-1 ring-amber-400/50"
                    : "bg-white/5 text-stone-400 hover:bg-white/10"
                }`}
              >
                {t.label}
                {t.id === "facts" && <span className="ml-1 text-[10px] opacity-70">{total}</span>}
              </button>
            ))}
          </div>

          {tab === "facts" && (
            <ul className="space-y-2">
              {info.facts.map((f, i) => (
                <li
                  key={i}
                  className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5"
                >
                  <span className="shrink-0 text-lg leading-6">{f.icon}</span>
                  <p className="text-[13px] leading-6 text-stone-200">{f.text}</p>
                </li>
              ))}
            </ul>
          )}

          {tab === "passport" && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {info.passport.map((row) => (
                <div key={row.label} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-stone-500">{row.label}</p>
                  <p className="text-[13px] text-stone-100">{row.value}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "compare" && (
            <div className="space-y-3">
              {compare.length === 0 ? (
                <p className="text-sm text-stone-400">
                  Для этой звезды или туманности масштабные сравнения с Землёй не подходят — но факты на вкладке «Факты» всё расскажут!
                </p>
              ) : (
                compare.map((row) => (
                  <div key={row.label} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
                    <p className="text-xs text-stone-300">{row.label}</p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-400" style={{ width: `${row.pct}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">{row.value}</p>
                  </div>
                ))
              )}
              <p className="text-[11px] leading-relaxed text-stone-500">
                Значения — «близко к реальности», но рассказ придуман для простоты: на самом деле планеты где-то тяжелее, где-то легче,
                и их размеры в разы больше, чем помещается на рисунке.
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <span className="text-[11px] text-stone-500">
              Фактов: {total} · двойной тап по объекту открывает карточку
            </span>
            <button
              type="button"
              onClick={onNext}
              className="rounded-full bg-amber-500/30 px-4 py-1.5 text-xs font-medium text-amber-100 ring-1 ring-amber-400/40 transition hover:bg-amber-500/45"
            >
              Лететь к следующей планете →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildCompare(passport: { label: string; value: string }[]) {
  const rows: { label: string; value: string; pct: number }[] = [];
  const mass = passport.find((p) => p.label === "Масса")?.value;
  if (mass) {
    const digits = Number(mass.replace(/[^\d.]/g, "").slice(0, 6));
    if (Number.isFinite(digits) && digits > 0) {
      const earth = 5.97;
      const ratio = digits < 100 ? digits : digits / 1e24 / earth;
      const pct = Math.max(4, Math.min(100, (Math.log10(Math.max(1, ratio)) / 3) * 100 + 10));
      rows.push({
        label: "Насколько тяжелее Земли",
        value: digits > 100 ? "Звезда — в сотни тысяч раз тяжелее" : `≈ в ${ratio >= 1 ? ratio.toFixed(2) : (1 / Math.max(ratio, 0.01)).toFixed(1)} раз ${ratio >= 1 ? "тяжелее" : "легче"} Земли`,
        pct,
      });
    }
  }
  const year = passport.find((p) => p.label === "Год")?.value;
  if (year) {
    const num = Number(year.replace(/[^\d.]/g, "").slice(0, 6));
    if (Number.isFinite(num) && num > 0) {
      const pct = Math.max(6, Math.min(100, (Math.log10(Math.max(1, num / 365)) / 3) * 100 + 12));
      rows.push({
        label: "Длина года",
        value: `${formatNumber(num)} земных дней — на Земле 365`,
        pct,
      });
    }
  }
  const temp = passport.find((p) => p.label === "Температура")?.value;
  if (temp) {
    rows.push({
      label: "Температура относительно земной",
      value: `${temp} · на Земле около +15 °C`,
      pct: Math.max(8, Math.min(100, temp.includes("−") || temp.includes("-") ? 25 : 70)),
    });
  }
  return rows;
}
