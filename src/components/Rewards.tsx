import Vanya from "./Vanya";
import {
  ACHIEVEMENTS,
  ProgressState,
  RANKS,
  MASTER_RANK,
  currentRank,
  nextRank,
  rankProgress,
  starsTotal,
} from "../data/progress";
import { LEVELS_TOTAL } from "../data/miniGameLevels";

interface Props {
  onClose: () => void;
  progress: ProgressState;
}

export default function Rewards({ onClose, progress }: Props) {
  const rank = currentRank(progress);
  const next = nextRank(progress);
  const { xp, percent } = rankProgress(progress);
  const earned = ACHIEVEMENTS.filter((a) => a.check(progress));
  const levelsDone = Object.keys(progress.levels).length;

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] px-3 py-4 text-[#f2ede3] md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="atlas-eyebrow">журнал космоскопа</p>
            <h1 className="atlas-heading text-2xl font-bold md:text-3xl">Награды и звания</h1>
          </div>
          <button type="button" onClick={onClose} className="atlas-button">
            🚪 В кабину
          </button>
        </div>

        {/* Текущее звание */}
        <div className="atlas-panel mb-3 flex flex-wrap items-center gap-4 p-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#e8a33d] bg-[#e8a33d]/15 text-3xl">
            {rank.icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="atlas-eyebrow">твоё звание</p>
            <p className="atlas-heading text-xl font-bold md:text-2xl">{rank.name}</p>
            <p className="mt-0.5 text-[13px] text-[#b8afa2]">
              {xp} очков · звёзд за уровни: {starsTotal(progress)}
            </p>
            {next ? (
              <>
                <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-sm bg-[#1a2530]">
                  <div
                    className="h-full rounded-sm bg-gradient-to-r from-[#c89b6c] to-[#e8a33d] transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-1 text-[12px] text-[#8a8378]">
                  До звания «{next.name}» {next.icon}: ещё {next.minXp - xp} очков
                </p>
              </>
            ) : (
              <p className="mt-1 text-[12px] text-[#7fb069]">
                Высшее звание достигнуто — весь космос изучен!
              </p>
            )}
          </div>
        </div>

        {/* Лестница званий */}
        <div className="atlas-panel mb-3 p-3">
          <p className="atlas-eyebrow mb-2">лестница званий</p>
          <div className="flex flex-wrap gap-2">
            {[...RANKS, MASTER_RANK].map((r) => {
              const reached = xp >= r.minXp || (r.id === MASTER_RANK.id && rank.id === MASTER_RANK.id);
              const isNow = rank.id === r.id;
              return (
                <div
                  key={r.id}
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-[12px] ${
                    isNow
                      ? "border-[#e8a33d] bg-[#e8a33d]/20 text-[#ffe6a8]"
                      : reached
                        ? "border-[#7fb069]/40 bg-[#7fb069]/10 text-[#c9e8bd]"
                        : "border-[#c89b6c]/25 bg-[#0e151d] text-[#8a8378]"
                  }`}
                >
                  <span className="text-base">{reached || isNow ? r.icon : "🔒"}</span>
                  {r.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Награды */}
        <div className="mb-3">
          <p className="atlas-eyebrow mb-2">
            награды · открыто {earned.length} из {ACHIEVEMENTS.length}
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.map((a) => {
              const got = a.check(progress);
              return (
                <div
                  key={a.id}
                  className={`atlas-panel flex items-start gap-3 p-3 transition ${
                    got ? "" : "opacity-60"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded border text-xl ${
                      got
                        ? "border-[#e8a33d] bg-[#e8a33d]/15"
                        : "border-[#c89b6c]/25 bg-[#0e151d] grayscale"
                    }`}
                  >
                    {got ? a.icon : "🔒"}
                  </div>
                  <div className="min-w-0">
                    <p className="atlas-heading text-[13px] font-bold">{a.name}</p>
                    <p className="mt-0.5 text-[12px] leading-5 text-[#b8afa2]">{a.about}</p>
                    <p className="mt-1 text-[11px] text-[#e8a33d]">+{a.xp} очков</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Статистика */}
        <div className="atlas-panel mb-3 grid grid-cols-2 gap-3 p-3 md:grid-cols-4">
          {[
            ["Уровней пройдено", `${levelsDone} / ${LEVELS_TOTAL}`],
            ["Планет открыто", `${progress.planets.length} / 8`],
            ["Фактов прочитано", `${progress.facts}`],
            ["Станций квеста", `${progress.quest} / 11`],
          ].map(([label, value]) => (
            <div key={label} className="rounded border border-[#c89b6c]/20 bg-[#0e151d] px-3 py-2">
              <p className="text-[10px] uppercase tracking-[0.15em] text-[#8a8378]">{label}</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#e8a33d]">{value}</p>
            </div>
          ))}
        </div>

        <div className="atlas-panel flex items-start gap-3 p-3">
          <Vanya
            mood={earned.length > 0 ? "happy" : "talk"}
            size={96}
            speech={
              rank.id === MASTER_RANK.id
                ? "Ты прошёл всё — ты настоящий знаток космоса!"
                : "Каждая награда — это новый факт о космосе. Продолжай!"
            }
          />
          <div className="min-w-0 pt-2">
            <p className="atlas-eyebrow">Ваня говорит</p>
            <p className="mt-1 text-[13px] leading-6 text-[#f2ede3]">
              Звания растут от «Мечтателя» до «Настоящего астронавта», а если пройти все уровни,
              открыть все планеты и прочитать все факты — станешь «Знатоком космоса».
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
