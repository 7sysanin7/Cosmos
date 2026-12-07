import { useState } from "react";
import { TECHVEHICLES, TechVehicle } from "../data/tech";
import StationInterior from "./StationInterior";
import SuitViewer from "./SuitViewer";
import { IssModel, ShuttleModel, SoyuzModel, SputnikModel, SuitModel } from "./HangarModels";

/** Скафандр стоит в общем ряду с техникой: отдельный виртуальный «экипаж». */
const SUIT_ID = "suit";

function modelFor(id: string, className: string) {
  if (id === "station") return <IssModel className={className} />;
  if (id === "shuttle") return <ShuttleModel className={className} />;
  if (id === "rocket") return <SoyuzModel className={className} />;
  if (id === "sputnik") return <SputnikModel className={className} />;
  return <SuitModel className={className} />;
}

export default function TechHangar({ onClose }: { onClose: () => void }) {
  const [selectedId, setSelectedId] = useState<string>(TECHVEHICLES[0].id);
  const [inDeck, setInDeck] = useState<string | null>(null);
  const [showSuit, setShowSuit] = useState(false);

  const selected: TechVehicle | null = TECHVEHICLES.find((v) => v.id === selectedId) ?? null;
  const isSuit = selectedId === SUIT_ID;

  const deckFor = (v: TechVehicle | null): string | null =>
    v && (v.id === "station" || v.id === "shuttle" || v.id === "rocket") ? v.id : null;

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

        {/* Ряд техники: крупная модель в каждой карточке плюс скафандр. */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-5">
          {TECHVEHICLES.map((v) => {
            const active = v.id === selectedId;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedId(v.id)}
                aria-pressed={active}
                className={`group overflow-hidden rounded-2xl border text-left transition ${
                  active
                    ? "border-amber-400/60 bg-amber-500/10 shadow-[0_0_24px_rgba(34,211,238,0.15)]"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
                }`}
              >
                <span className="relative block bg-[radial-gradient(circle_at_50%_40%,rgba(38,80,150,0.45),rgba(6,10,18,0.95)_72%)]">
                  {modelFor(v.id, "h-auto w-full transition-transform duration-300 group-hover:scale-[1.04]")}
                </span>
                <span className="block px-2.5 pb-2 pt-1.5">
                  <span className="block text-[12px] font-semibold leading-tight text-white">{v.name}</span>
                  <span className="block text-[10px] text-stone-500">{v.subtitle}</span>
                  <span className="mt-0.5 block text-[10px]" style={{ color: v.color }}>
                    👥 {v.crew}
                  </span>
                </span>
              </button>
            );
          })}

          {/* скафандр — такой же элемент ряда, но открывает разбор в деталях */}
          <button
            type="button"
            onClick={() => {
              setSelectedId(SUIT_ID);
              setShowSuit(true);
            }}
            aria-pressed={isSuit}
            className={`group overflow-hidden rounded-2xl border text-left transition ${
              isSuit
                ? "border-amber-400/60 bg-amber-500/10 shadow-[0_0_24px_rgba(34,211,238,0.15)]"
                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
            }`}
          >
            <span className="relative block bg-[radial-gradient(circle_at_50%_40%,rgba(70,60,150,0.45),rgba(6,10,18,0.95)_72%)]">
              {modelFor(SUIT_ID, "h-auto w-full transition-transform duration-300 group-hover:scale-[1.04]")}
            </span>
            <span className="block px-2.5 pb-2 pt-1.5">
              <span className="block text-[12px] font-semibold leading-tight text-white">Скафандр</span>
              <span className="block text-[10px] text-stone-500">Костюм космонавта</span>
              <span className="mt-0.5 block text-[10px] text-amber-200/90">👥 1 человек · в деталях</span>
            </span>
          </button>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#070a15]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(30,60,120,0.4),transparent_68%)]" />
            <div className="pointer-events-none absolute inset-0">
              {Array.from({ length: 54 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute rounded-full bg-white"
                  style={{
                    left: `${(i * 37) % 100}%`,
                    top: `${(i * 61) % 100}%`,
                    width: i % 6 === 0 ? 2 : 1.2,
                    height: i % 6 === 0 ? 2 : 1.2,
                    opacity: 0.15 + ((i * 13) % 55) / 100,
                  }}
                />
              ))}
            </div>
            {isSuit ? (
              <SuitModel className="relative h-auto w-full" />
            ) : selected ? (
              modelFor(selected.id, "relative h-auto w-full")
            ) : null}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0e151d]/90 p-3 backdrop-blur md:p-4">
            {isSuit ? (
              <SuitPanel onOpen={() => setShowSuit(true)} />
            ) : selected ? (
              <>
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
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Краткая карточка скафандра рядом с моделью. */
function SuitPanel({ onOpen }: { onOpen: () => void }) {
  return (
    <>
      <h2 className="text-base font-bold text-white md:text-lg">🧑‍🚀 Скафандр</h2>
      <p className="text-[10px] text-stone-500">EVA Suit · «личный космический корабль»</p>
      <p className="mt-2 text-[12px] leading-5 text-stone-300">
        Скафандр для выхода в открытый космос — отдельный маленький корабль: своя атмосфера, кислород,
        охлаждение и защита от солнца. Внутри космонавт может работать около семи часов.
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
        <Info label="Вес на Земле" value="около 130 кг" />
        <Info label="Автономность" value="около 7 часов" />
        <Info label="Давление" value="0,3 атм чистого кислорода" />
        <Info label="Температура" value="от −120 до +120 °C" />
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 w-full rounded-xl bg-amber-500/25 px-3 py-2.5 text-[12px] font-semibold text-amber-50 ring-1 ring-amber-400/50 transition hover:bg-amber-500/40"
      >
        🧑‍🚀 Разобрать по деталям
      </button>
    </>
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
