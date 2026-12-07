import { useMemo } from "react";

interface TimeSliderProps {
  value: Date;
  onChange: (date: Date) => void;
  onReset: () => void;
  enabled: boolean;
  today: Date;
  dayOffset: number;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
}

const RANGE_DAYS = 365;

const MONTHS_SHORT = [
  "янв",
  "фев",
  "мар",
  "апр",
  "мая",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

function formatDate(date: Date) {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86400000);
}

export default function TimeSlider({
  value,
  onChange,
  onReset,
  enabled,
  today,
  dayOffset,
  isPlaying = true,
  onTogglePlay,
}: TimeSliderProps) {
  const maxOffset = RANGE_DAYS;

  const clamp = (n: number) => Math.min(maxOffset, Math.max(-maxOffset, n));

  const marks = useMemo(
    () =>
      [-365, -180, -90, 0, 90, 180, 365].map((days) => {
        const d = addDays(today, days);
        const label = days === 0 ? "Сегодня" : formatDate(d);
        return { days, label };
      }),
    [today]
  );

  const isToday = dayOffset === 0;
  const valueText = formatDate(value);

  return (
    <div
      className={`glass-panel w-[min(92vw,420px)] px-4 py-3 ${enabled ? "" : "opacity-55"}`}
      style={{ pointerEvents: enabled ? "auto" : "none" }}
      aria-disabled={!enabled}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-400/50 bg-amber-400/15 text-[11px] text-amber-200 transition hover:bg-amber-400/30"
              aria-label={isPlaying ? "Пауза" : "Продолжить движение планет"}
              title={isPlaying ? "Пауза" : "Продолжить"}
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>
          )}
          <span className="text-[11px] uppercase tracking-wider text-stone-400">Перемотка времени</span>
        </div>
        <span className="font-mono text-[12px] font-bold text-amber-200" data-testid="time-slider-date">
          {valueText}
        </span>
      </div>

      <input
        type="range"
        min={-maxOffset}
        max={maxOffset}
        step={1}
        value={dayOffset}
        disabled={!enabled}
        onChange={(e) => onChange(addDays(today, clamp(Number(e.target.value))))}
        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-400 disabled:cursor-not-allowed"
        aria-label="Перемотка даты в Солнечной системе"
        aria-valuetext={valueText}
        data-testid="time-slider"
      />

      <div className="mt-1.5 flex items-center justify-between gap-1 text-[9px] text-stone-500">
        {marks.map((m) => (
          <span
            key={m.days}
            className={m.days === 0 ? "font-semibold text-amber-300" : m.days % 180 === 0 ? "" : "hidden sm:inline"}
          >
            {m.label}
          </span>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[10px] leading-4 text-stone-400">
          {enabled ? (
            <>
              {isToday ? "Сейчас" : dayOffset > 0 ? `через ${dayOffset} дн.` : `${-dayOffset} дн. назад`}
              {" · реальные орбиты по Кеплеру"}
            </>
          ) : (
            "Доступно в режиме «Реальные позиции»"
          )}
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={!enabled || isToday}
          className="shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-stone-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Сегодня
        </button>
      </div>
    </div>
  );
}
