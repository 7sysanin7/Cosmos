import { useMemo, useState } from "react";
import { COMETS, SPACE_EVENTS, SpaceEvent } from "../data/comets";

function daysUntil(dateStr: string) {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

function plural(n: number, one: string, few: string, many: string) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

type Tab = "events" | "comets";

export default function EventsPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("events");
  const [openId, setOpenId] = useState<string | null>(null);
  const [onlyRussia, setOnlyRussia] = useState(false);

  const events = useMemo(() => {
    const list = [...SPACE_EVENTS].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return onlyRussia ? list.filter((e) => e.visibleFromRussia) : list;
  }, [onlyRussia]);

  const next = events.find((e) => daysUntil(e.date) >= 0);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm md:items-center md:p-6">
      <div
        className="glass-panel max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-t-2xl md:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="События и кометы"
      >
        <div className="max-h-[90vh] overflow-y-auto p-4 md:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white md:text-2xl">🔭 События и кометы</h2>
              <p className="text-[11px] text-stone-400 md:text-xs">
                Календарь того, что стоит увидеть на небе — и что происходит в космосе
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

          {next && (
            <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-amber-300">Ближайшее событие</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-lg font-semibold text-white">
                  {next.icon} {next.title}
                </span>
                <span className="text-xs text-amber-200">
                  {daysUntil(next.date) === 0
                    ? "уже сегодня!"
                    : `через ${daysUntil(next.date)} ${plural(daysUntil(next.date), "день", "дня", "дней")}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-stone-400">{next.monthLabel}</p>
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center gap-2">
            {(
              [
                { id: "events", label: "Календарь неба", icon: "📅" },
                { id: "comets", label: "Кометы", icon: "☄️" },
              ] as const
            ).map((t) => (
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
                {t.icon} {t.label}
              </button>
            ))}
            {tab === "events" && (
              <button
                type="button"
                onClick={() => setOnlyRussia((v) => !v)}
                className={`ml-auto rounded-full px-3 py-1.5 text-[11px] transition ${
                  onlyRussia ? "bg-green-500/30 text-green-100 ring-1 ring-green-400/50" : "bg-white/5 text-stone-400 hover:bg-white/10"
                }`}
                aria-pressed={onlyRussia}
              >
                🇷🇺 видно из России
              </button>
            )}
          </div>

          {tab === "events" && (
            <ul className="space-y-2">
              {events.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  open={openId === event.id}
                  onToggle={() => setOpenId(openId === event.id ? null : event.id)}
                />
              ))}
            </ul>
          )}

          {tab === "comets" && (
            <ul className="space-y-2">
              {COMETS.map((comet) => (
                <li key={comet.id} className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
                  <div className="flex items-start gap-3">
                    <span className="text-xl leading-6">☄️</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{comet.name}</p>
                      <p className="text-[10px] text-stone-500">{comet.nameEn}</p>
                      <p className="mt-1 text-[12px] leading-5 text-stone-300">{comet.description}</p>
                      <ul className="mt-2 space-y-1.5">
                        {comet.facts.map((f, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="shrink-0 text-[13px]">{f.icon}</span>
                            <span className="text-[11px] leading-5 text-stone-400">{f.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-stone-500">
            Даты потоков и противостояний близки к реальным; подробные условия видимости на конкретном месте лучше проверять
            в местном планетарии — за городом и в тёмную ночь видно больше.
          </p>
        </div>
      </div>
    </div>
  );
}

function EventRow({ event, open, onToggle }: { event: SpaceEvent; open: boolean; onToggle: () => void }) {
  const left = daysUntil(event.date);
  const past = left < 0;

  return (
    <li
      className={`rounded-xl border transition ${
        open ? "border-amber-400/40 bg-amber-500/10" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06]"
      }`}
    >
      <button type="button" onClick={onToggle} className="flex w-full items-start gap-3 px-3 py-2.5 text-left" aria-expanded={open}>
        <span className="text-xl leading-6">{event.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-medium text-white">{event.title}</span>
            <span className="text-[10px] text-stone-500">{event.monthLabel}</span>
          </span>
          <span className="mt-0.5 block text-[11px] text-stone-400">{event.short}</span>
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
            past
              ? "bg-white/5 text-stone-500"
              : left <= 7
              ? "bg-green-500/25 text-green-200"
              : "bg-amber-500/20 text-amber-200"
          }`}
        >
          {past ? "прошло" : left === 0 ? "сегодня" : `${left} ${plural(left, "день", "дня", "дней")}`}
        </span>
      </button>
      {open && (
        <div className="border-t border-white/10 px-3 py-2.5">
          <p className="text-[12px] leading-5 text-stone-300">{event.details}</p>
          <p className="mt-2 rounded-lg bg-amber-400/10 px-2.5 py-2 text-[11px] leading-5 text-amber-100">
            💡 {event.fact}
          </p>
          <p className="mt-2 text-[10px] text-stone-500">
            {event.visibleFromRussia ? "🇷🇺 Видно из России (при ясном небе)" : "🧭 Лучше наблюдать за пределами России"}
          </p>
        </div>
      )}
    </li>
  );
}
