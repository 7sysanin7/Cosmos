import { useMemo, useState } from "react";
import { QUEST_STOPS, QuestStop } from "../data/quest";

const KEY = "multitool-cosmos-quest";

const RANKS = [
  { min: 0, name: "Юнга", icon: "🌱" },
  { min: 30, name: "Исследователь", icon: "🔭" },
  { min: 60, name: "Астроном", icon: "🪐" },
  { min: 90, name: "Капитан", icon: "🚀" },
];

function loadDone(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export default function QuestPanel({
  onClose,
  onProgress,
}: {
  onClose: () => void;
  onProgress?: (passedStops: number) => void;
}) {
  const [done, setDone] = useState<string[]>(() => loadDone());
  const [current, setCurrent] = useState<QuestStop>(QUEST_STOPS[0]);
  const [answerState, setAnswerState] = useState<"idle" | "right" | "wrong">("idle");
  const [picked, setPicked] = useState<number | null>(null);

  const score = useMemo(() => done.length * 10, [done]);
  const rank = useMemo(() => [...RANKS].reverse().find((r) => score >= r.min) ?? RANKS[0], [score]);
  const nextRank = RANKS.find((r) => r.min > score);
  const streak = done.length;
  const nextIndex = QUEST_STOPS.findIndex((s) => !done.includes(s.id));
  const progress = Math.round((done.length / QUEST_STOPS.length) * 100);

  const choose = (index: number) => {
    if (answerState === "right") return;
    setPicked(index);
    if (index === current.answer) {
      setAnswerState("right");
      const nextDone = done.includes(current.id) ? done : [...done, current.id];
      setDone(nextDone);
      onProgress?.(nextDone.length);
      try {
        localStorage.setItem(KEY, JSON.stringify(nextDone));
      } catch {
        /* хранилище может быть недоступно */
      }
    } else {
      setAnswerState("wrong");
    }
  };

  const goNext = () => {
    const next = QUEST_STOPS[(QUEST_STOPS.indexOf(current) + 1) % QUEST_STOPS.length];
    setCurrent(next);
    setAnswerState("idle");
    setPicked(null);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm md:items-center md:p-6">
      <div className="glass-panel max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-t-2xl md:rounded-2xl" role="dialog" aria-modal="true" aria-label="Космический квест">
        <div className="max-h-[92vh] overflow-y-auto p-4 md:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white md:text-2xl">🚀 Космический квест</h2>
              <p className="text-[11px] text-stone-400 md:text-xs">
                Пролети по маршруту, отвечай на вопросы и открывай факты
              </p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-stone-300 hover:bg-white/15 hover:text-white" aria-label="Закрыть">
              ✕
            </button>
          </div>

          <div className="mb-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm text-amber-100">
                {rank.icon} Звание: <b className="text-white">{rank.name}</b> · очки <b className="text-white">{score}</b>
              </span>
              <span className="text-[11px] text-stone-400">
                Пройдено станций: {done.length} из {QUEST_STOPS.length}
                {streak > 1 && <span className="ml-1 text-amber-300">🔥 серия {streak}</span>}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-400 transition-all" style={{ width: `${progress}%` }} />
            </div>
            {nextRank && (
              <p className="mt-1 text-[10px] text-amber-200/70">
                До звания «{nextRank.name}» осталось {nextRank.min - score} очков
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <ol className="space-y-1.5">
              {QUEST_STOPS.map((stop, i) => {
                const isDone = done.includes(stop.id);
                const isActive = stop.id === current.id;
                return (
                  <li key={stop.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrent(stop);
                        setAnswerState("idle");
                        setPicked(null);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] transition ${
                        isActive ? "bg-amber-500/25 text-white ring-1 ring-amber-400/40" : "bg-white/[0.03] text-stone-400 hover:bg-white/10"
                      }`}
                    >
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${isDone ? "bg-green-500/30 text-green-200" : "bg-white/10 text-stone-400"}`}>
                        {isDone ? "✓" : i + 1}
                      </span>
                      <span className="truncate">{stop.icon} {stop.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase tracking-wide text-stone-500">Станция · {current.place}</p>
                <h3 className="mt-0.5 text-base font-semibold text-white">
                  {current.icon} {current.title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-5 text-stone-300">{current.intro}</p>

                <p className="mt-3 text-[12px] font-medium text-amber-200">{current.question}</p>
                <div className="mt-2 space-y-1.5">
                  {current.options.map((opt, i) => {
                    const isRight = answerState === "right" && i === current.answer;
                    const isWrong = answerState === "wrong" && picked === i;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => choose(i)}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-[12px] transition ${
                          isRight
                            ? "border-green-400/60 bg-green-500/20 text-green-100"
                            : isWrong
                            ? "border-red-400/60 bg-red-500/20 text-red-100"
                            : "border-white/10 bg-white/5 text-stone-200 hover:bg-white/10"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answerState === "right" && (
                  <div className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-[11px] leading-5 text-amber-100">
                    ✅ Верно! +10 очков
                    <p className="mt-1.5 text-stone-300">{current.fact}</p>
                  </div>
                )}
                {answerState === "wrong" && (
                  <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
                    ❌ Пока не то. Подсказка: {current.hint}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={goNext}
                    className="flex-1 rounded-lg bg-amber-500/30 px-3 py-2 text-[12px] font-medium text-amber-100 ring-1 ring-amber-400/40 transition hover:bg-amber-500/45"
                  >
                    Лететь дальше →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDone([]);
                      try {
                        localStorage.removeItem(KEY);
                      } catch {
                        /* noop */
                      }
                      setCurrent(QUEST_STOPS[0]);
                      setAnswerState("idle");
                      setPicked(null);
                    }}
                    className="rounded-lg bg-white/5 px-3 py-2 text-[11px] text-stone-400 transition hover:bg-white/10"
                  >
                    Начать заново
                  </button>
                </div>
                {nextIndex > 0 && (
                  <p className="mt-2 text-[10px] text-stone-500">
                    Следующая неоткрытая станция: {QUEST_STOPS[nextIndex].title}
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-stone-500">
            Очки сохраняются на этом устройстве. Это игра для любопытных: каждый верный ответ раскрывает по факту о звёздах,
            кометах и явлениях космоса.
          </p>
        </div>
      </div>
    </div>
  );
}
