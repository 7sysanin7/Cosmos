import { MIR_INFO } from "../data/mirInfo";

interface MirInfoProps {
  onClose: () => void;
}

/** Карточка станции «Мир» — та же логика подачи, что и у карточек планет. */
export default function MirInfo({ onClose }: MirInfoProps) {
  return (
    <div className="planet-info-card glass-panel p-5 w-80 max-w-[92vw] max-h-[76vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full shadow-lg shrink-0 flex items-center justify-center text-lg"
            style={{ background: "radial-gradient(circle at 35% 35%, #cfd8e3, #4a5a6b)", boxShadow: "0 0 15px #8fa4b844" }}
          >
            🛰️
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{MIR_INFO.nameRu}</h2>
            <p className="text-xs text-stone-400">{MIR_INFO.nameEn}</p>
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

      <p className="text-sm text-stone-300 mb-3 leading-relaxed">{MIR_INFO.description}</p>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 ring-1 ring-amber-400/40">
          {MIR_INFO.badge}
        </span>
        <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-stone-300">
          {MIR_INFO.short}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-1.5">
        {MIR_INFO.passport.map((row) => (
          <div key={row.label} className="rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1.5">
            <p className="text-[9px] uppercase tracking-wide text-stone-500">{row.label}</p>
            <p className="text-[12px] text-stone-100">{row.value}</p>
          </div>
        ))}
      </div>

      <ul className="space-y-2">
        {MIR_INFO.facts.map((f) => (
          <li key={f.text} className="flex gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
            <span className="shrink-0 text-base leading-6">{f.icon}</span>
            <p className="text-[12.5px] leading-6 text-stone-200">{f.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
