import { useMemo, useState } from "react";
import Vanya from "./Vanya";
import { LEVELS, GAMES, LevelConfig, MiniGameKind } from "../data/miniGameLevels";
import { factForPlanet } from "../data/miniGameLevels";

interface Props {
  onClose: () => void;
  progress: Record<number, number>;
  onPlay: (level: LevelConfig) => void;
  onRewards: () => void;
  xp: number;
  rank: { name: string; icon: string };
  earned: number;
  total: number;
}

const KIND_ICON: Record<MiniGameKind, string> = {
  roadHome: "🚀",
  maze: "🚪",
  quiz: "❓",
  dodge: "☄️",
};

export default function GamesHub({ onClose, progress, onPlay, onRewards, xp, rank, earned, total }: Props) {
  const [tab, setTab] = useState<MiniGameKind>("roadHome");
  const [speech, setSpeech] = useState<string | null>(
    "Привет! Я Ваня. Тут игры, где мы вместе узнаём космос. Выбери игру!"
  );

  const levels = useMemo(() => LEVELS.filter((l) => l.kind === tab), [tab]);
  const done = LEVELS.filter((l) => progress[l.index]).length;

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] px-3 py-4 text-[#f2ede3] md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="atlas-eyebrow">игровая палуба</p>
            <h1 className="atlas-heading text-2xl font-bold md:text-3xl">Мини-игры с Ваней</h1>
            <p className="mt-1 text-[12px] text-[#b8afa2]">
              Пройдено уровней: {done} из {LEVELS.length}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRewards}
              className="atlas-panel flex items-center gap-3 px-3 py-2 text-left transition hover:bg-[#1a2530]"
            >
              <span className="text-xl">{rank.icon}</span>
              <span>
                <span className="block text-[9px] uppercase tracking-[0.2em] text-[#8a8378]">награды</span>
                <span className="block text-[13px] font-semibold text-[#ffe6a8]">{rank.name}</span>
                <span className="block text-[11px] text-[#b8afa2]">
                  {earned} из {total} · {xp} очков
                </span>
              </span>
            </button>
            <button type="button" onClick={onClose} className="atlas-button">
              🚪 В кабину
            </button>
          </div>
        </div>

        <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {GAMES.map((g) => (
            <button
              key={g.kind}
              type="button"
              onClick={() => {
                setTab(g.kind);
                setSpeech(g.about);
              }}
              aria-pressed={tab === g.kind}
              className={`atlas-panel p-3 text-left transition hover:bg-[#1a2530] ${
                tab === g.kind ? "ring-2 ring-[#e8a33d]" : ""
              }`}
            >
              <span className="text-lg">{g.icon}</span>
              <p className="atlas-heading mt-1 text-[13px] font-bold">{g.name}</p>
              <p className="mt-0.5 text-[10px] leading-snug text-[#8a8378]">{g.controls}</p>
            </button>
          ))}
        </div>

        <div className="atlas-panel mb-3 p-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8378]">20 уровней в каждой игре</p>
          <div className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {levels.map((l) => {
              const stars = progress[l.index] ?? 0;
              return (
                <button
                  key={l.index}
                  type="button"
                  onClick={() => onPlay(l)}
                  className={`flex aspect-square flex-col items-center justify-center rounded border text-[11px] font-bold transition ${
                    stars
                      ? "border-[#7fb069] bg-[#7fb069]/20 text-[#c9e8bd]"
                      : "border-[#c89b6c]/30 bg-[#0e151d] text-[#b8afa2] hover:border-[#e8a33d]"
                  }`}
                  aria-label={`Уровень ${l.index}, сложность ${l.difficulty.toFixed(1)}`}
                >
                  <span>{l.index}</span>
                  <span className="text-[8px] leading-none">{stars ? "★".repeat(stars) : KIND_ICON[l.kind]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="atlas-panel flex items-start gap-3 p-3">
          <Vanya mood="talk" size={96} speech={speech} onDismiss={() => setSpeech(null)} />
          <div className="min-w-0 pt-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#8a8378]">Факт от Вани</p>
            <p className="mt-1 text-[12px] leading-5 text-[#f2ede3]">
              {factForPlanet(LEVELS.find((l) => l.index === 1)?.planet ?? "galaxy", 1)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
