import { useState, useCallback, useEffect } from "react";
import SolarSystem3D from "./components/SolarSystem3D";
import PlanetInfo, { SunInfo } from "./components/PlanetInfo";
import Controls from "./components/Controls";
import SpaceMap from "./components/SpaceMap";
import GalaxyExplorer from "./components/GalaxyExplorer";
import Astrolabe from "./components/Astrolabe";
import QuestPanel from "./components/QuestPanel";
import EventsPanel from "./components/EventsPanel";
import Cockpit, { CockpitDest } from "./components/Cockpit";
import TechHangar from "./components/TechHangar";
import TimeSlider from "./components/TimeSlider";
import GamesHub from "./components/GamesHub";
import MiniGame from "./components/MiniGame";
import Vanya from "./components/Vanya";
import Rewards from "./components/Rewards";
import {
  ACHIEVEMENTS,
  currentRank,
  ProgressState,
  loadProgress,
  saveProgress,
  totalXp,
} from "./data/progress";
import { LevelConfig } from "./data/miniGameLevels";
import { PLANETS, PlanetData } from "./data/planets";
import {
  getAudioSettings,
  playSfx,
  setAudioSettings,
  startMusic,
  unlockAudio,
} from "./audio/sound";

type Screen =
  | "cockpit"
  | "solar"
  | "galaxy"
  | "map"
  | "events"
  | "astrolabe"
  | "quest"
  | "hangar"
  | "games"
  | "rewards";

export default function App() {
  const [screen, setScreen] = useState<Screen>("cockpit");
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetData | null>(null);
  const [useRealPositions, setUseRealPositions] = useState(true);
  const [currentDate] = useState(new Date());
  const [showSun, setShowSun] = useState(false);
  const [clockTime, setClockTime] = useState(new Date());
  const [seekDate, setSeekDate] = useState<Date | null>(null);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [, setToast] = useState<string | null>(null);
  const [activeLevel, setActiveLevel] = useState<LevelConfig | null>(null);
  const [audio, setAudioState] = useState(() => getAudioSettings());

  /* Музыка включается только после первого жеста — так требуют браузеры. */
  useEffect(() => {
    const wake = () => {
      unlockAudio();
      if (getAudioSettings().music) startMusic();
    };
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  const toggleAudio = useCallback((key: "sound" | "music") => {
    unlockAudio();
    const next = setAudioSettings({ [key]: !getAudioSettings()[key] });
    setAudioState(next);
    if (key === "sound" && next.sound) playSfx("click");
    if (next.music) startMusic();
  }, []);

  const dayOffset = seekDate
    ? Math.round((seekDate.getTime() - currentDate.getTime()) / 86400000)
    : 0;
  const shownDate = seekDate ?? clockTime;

  const handleSeekDate = useCallback((date: Date) => {
    setIsPlaying(false);
    setSeekDate(date);
  }, []);

  const handleResetDate = useCallback(() => {
    setSeekDate(null);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    const start = () => {
      if (interval) return;
      interval = setInterval(() => {
        setClockTime(new Date());
      }, 1000);
    };

    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = undefined;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
  }, []);

  const handleSelectPlanet = useCallback((planet: PlanetData | null) => {
    setSelectedPlanet(planet);
    setShowSun(false);
    if (planet) {
      setProgress((prev) => {
        if (prev.planets.includes(planet.name)) return prev;
        const next = { ...prev, planets: [...prev.planets, planet.name] };
        saveProgress(next);
        return next;
      });
    }
  }, []);

  const handleHoverPlanet = useCallback((planet: PlanetData | null) => {
    setHoveredPlanet(planet);
  }, []);

  const handleToggleRealPositions = useCallback(() => {
    setUseRealPositions((prev) => !prev);
  }, []);

  const formatClock = (date: Date) =>
    date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const formatDate = (date: Date) =>
    date.toLocaleDateString("ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const handleCockpitGo = useCallback((dest: CockpitDest) => {
    if (dest.kind === "system") {
      setSelectedPlanet(null);
      setShowSun(false);
      setScreen("solar");
      return;
    }
    if (dest.kind === "planet") {
      setShowSun(false);
      setSelectedPlanet(dest.planet);
      setScreen("solar");
      return;
    }
    if (dest.kind === "sun") {
      setSelectedPlanet(null);
      setShowSun(true);
      setScreen("solar");
      return;
    }
    setScreen(dest.kind);
  }, []);

  const backToCockpit = useCallback(() => {
    setSelectedPlanet(null);
    setShowSun(false);
    setScreen("cockpit");
  }, []);

  /** Ваня не рассказывает сам — он подсказывает, где прочитать. */
  const vanyaSpeech = useCallback(
    (side: "up" | "right") => {
      const where = side === "up" ? "в карточке выше" : "в карточке справа";
      if (showSun) {
        return `Здесь всё о самом Солнце — прочитай ${where}.`;
      }
      return `Здесь всё о планете ${selectedPlanet?.nameRu ?? ""} — прочитай ${where}.`;
    },
    [showSun, selectedPlanet]
  );

  if (screen === "hangar") {
    return <TechHangar onClose={backToCockpit} />;
  }

  if (screen === "quest") {
    return (
      <QuestPanel
        onClose={backToCockpit}
        onProgress={(passed) =>
          setProgress((prev) => {
            if (prev.quest >= passed) return prev;
            const next: ProgressState = { ...prev, quest: passed };
            saveProgress(next);
            return next;
          })
        }
      />
    );
  }

  if (screen === "astrolabe") {
    return <Astrolabe onClose={backToCockpit} />;
  }

  if (screen === "events") {
    return <EventsPanel onClose={backToCockpit} />;
  }

  if (screen === "galaxy") {
    return <GalaxyExplorer onClose={backToCockpit} />;
  }

  if (screen === "map") {
    return (
      <SpaceMap
        onClose={backToCockpit}
        onConstellations={() =>
          setProgress((prev) => {
            const next: ProgressState = { ...prev, constellations: prev.constellations + 1 };
            saveProgress(next);
            return next;
          })
        }
      />
    );
  }

  if (screen === "cockpit") {
    return (
      <Cockpit
        onGo={handleCockpitGo}
        rank={currentRank(progress)}
        audio={audio}
        onToggleAudio={toggleAudio}
      />
    );
  }

  if (screen === "games") {
    if (activeLevel) {
      return (
        <MiniGame
          level={activeLevel}
          onExit={() => setActiveLevel(null)}
          onComplete={(lvl, stars) => {
            setProgress((prev) => {
              const next: ProgressState = {
                ...prev,
                levels: { ...prev.levels, [lvl.index]: Math.max(prev.levels[lvl.index] ?? 0, stars) },
                facts: prev.facts + 1,
              };
              saveProgress(next);
              return next;
            });
            setToast("Награда и новый факт записаны в журнал");
          }}
        />
      );
    }
    return (
      <GamesHub
        progress={progress.levels}
        onClose={backToCockpit}
        onPlay={(lvl) => setActiveLevel(lvl)}
        onRewards={() => setScreen("rewards")}
        xp={totalXp(progress)}
        rank={currentRank(progress)}
        earned={ACHIEVEMENTS.filter((a) => a.check(progress)).length}
        total={ACHIEVEMENTS.length}
      />
    );
  }

  if (screen === "rewards") {
    return (
      <Rewards
        progress={progress}
        onClose={() => {
          setActiveLevel(null);
          backToCockpit();
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0a0f16]">
      <SolarSystem3D
        isPlaying={isPlaying}
        speed={speed}
        selectedPlanet={selectedPlanet}
        onSelectPlanet={handleSelectPlanet}
        hoveredPlanet={hoveredPlanet}
        onHoverPlanet={handleHoverPlanet}
        useRealPositions={useRealPositions}
        currentDate={currentDate}
        seekDate={seekDate}
      />

      {/* Clock - Top Left */}
      <div className="absolute top-4 left-4 z-10 glass-panel px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="text-2xl">🕐</div>
          <div>
            <p className="text-lg font-mono font-bold text-white tracking-wider">{formatClock(shownDate)}</p>
            <p className="text-xs text-stone-400">{formatDate(shownDate)}</p>
          </div>
        </div>
        {useRealPositions && (
          <p className="text-[10px] text-amber-300 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            {dayOffset === 0 ? "Реальные позиции планет" : `Перемотка: ${dayOffset > 0 ? "+" : ""}${dayOffset} дн.`}
          </p>
        )}
      </div>

      <div className="absolute left-4 top-40 z-20 hidden md:block">
        <TimeSlider
          value={shownDate}
          onChange={handleSeekDate}
          onReset={handleResetDate}
          enabled={useRealPositions}
          today={currentDate}
          dayOffset={dayOffset}
        />
      </div>

      {/* Back to cockpit */}
      <button
        type="button"
        onClick={backToCockpit}
        className="absolute bottom-24 left-4 z-30 glass-panel flex items-center gap-2 px-3 py-2 text-xs text-stone-200 transition hover:bg-white/10 md:bottom-4"
        aria-label="Вернуться в кабину"
      >
        <span className="text-base">🚪</span>
        <span className="hidden sm:inline">В кабину</span>
      </button>

      {/* Header */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
        <h1 className="text-2xl md:text-3xl font-bold text-white/90 tracking-wide text-center">
          ☀️ Солнечная система
        </h1>
        <p className="text-center text-xs text-stone-400 mt-1">
          Нажмите на планету для получения информации
        </p>
      </div>

      {/* Mode buttons - Top Right */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={() => setScreen("galaxy")}
          className="glass-panel px-4 py-3 flex items-center gap-2 hover:bg-white/10 transition-all group cursor-pointer border-amber-400/30"
        >
          <span className="text-xl group-hover:animate-pulse">🚀</span>
          <div className="text-left">
            <p className="text-sm font-medium text-white">Корабль по галактике</p>
            <p className="text-[10px] text-amber-300/80">Летай и открывай планеты</p>
          </div>
        </button>

        <button
          onClick={() => setScreen("map")}
          className="glass-panel px-4 py-3 flex items-center gap-2 hover:bg-white/10 transition-all group cursor-pointer"
        >
          <span className="text-xl group-hover:animate-pulse">🔭</span>
          <div className="text-left">
            <p className="text-sm font-medium text-white">Карта космоса</p>
            <p className="text-[10px] text-stone-400">Созвездия и звёзды</p>
          </div>
        </button>

        <button
          onClick={() => setScreen("events")}
          className="glass-panel px-4 py-3 flex items-center gap-2 hover:bg-white/10 transition-all group cursor-pointer border-amber-400/30"
        >
          <span className="text-xl group-hover:animate-pulse">☄️</span>
          <div className="text-left">
            <p className="text-sm font-medium text-white">События и кометы</p>
            <p className="text-[10px] text-amber-300/80">Метеоры, затмения, кометы</p>
          </div>
        </button>

        <button
          onClick={handleToggleRealPositions}
          className={`glass-panel px-4 py-2 flex items-center gap-2 transition-all cursor-pointer ${
            useRealPositions ? "border-amber-400/50" : ""
          }`}
        >
          <span className="text-lg">🌍</span>
          <div className="text-left">
            <p className="text-xs font-medium text-white">{useRealPositions ? "Реальные позиции" : "Анимация"}</p>
          </div>
          <div className={`relative w-9 h-5 rounded-full transition-colors ${useRealPositions ? "bg-amber-400" : "bg-stone-600"}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${useRealPositions ? "left-[18px]" : "left-0.5"}`} />
          </div>
        </button>
      </div>

      {/* Planet list sidebar */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex flex-col gap-2">
        <button
          onClick={() => {
            setSelectedPlanet(null);
            setShowSun(true);
          }}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
            showSun ? "bg-amber-400/20 border border-amber-300/40" : "bg-white/5 border border-transparent hover:bg-white/10"
          }`}
        >
          <div className="w-4 h-4 rounded-full flex-shrink-0 bg-[radial-gradient(circle_at_35%_35%,#FDB813,#FF8C00)]" />
          <span className="text-xs text-amber-100 whitespace-nowrap">Солнце</span>
        </button>
        {PLANETS.map((planet) => (
          <button
            key={planet.name}
            onClick={() => handleSelectPlanet(selectedPlanet === planet ? null : planet)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
              selectedPlanet === planet
                ? "bg-white/15 border border-white/20"
                : "bg-white/5 border border-transparent hover:bg-white/10 hover:border-white/10"
            }`}
            title={planet.nameRu}
          >
            <div
              className="w-4 h-4 rounded-full flex-shrink-0"
              style={{ background: `radial-gradient(circle at 35% 35%, ${planet.gradient[0]}, ${planet.gradient[1]})` }}
            />
            <span className="text-xs text-stone-300 whitespace-nowrap">{planet.nameRu}</span>
          </button>
        ))}
      </div>

      {showSun && (
        <div className="absolute top-20 right-4 z-20">
          <SunInfo onClose={() => setShowSun(false)} />
        </div>
      )}

      {selectedPlanet && !showSun && (
        <div className="absolute top-20 right-4 z-20">
          <PlanetInfo planet={selectedPlanet} onClose={() => setSelectedPlanet(null)} />
        </div>
      )}

      {/* Ваня появляется вместе с окнами информации */}
      {(showSun || selectedPlanet) && (
        <>
          {/* мобильный: внизу слева, карточка сверху */}
          <div className="pointer-events-none absolute bottom-24 left-2 z-10 md:hidden">
            <Vanya mood="talk" size={104} speech={vanyaSpeech("up")} />
          </div>
          {/* десктоп: выглядывает из-за левого края карточки */}
          <div className="pointer-events-none absolute top-20 right-[20.5rem] z-10 hidden md:block">
            <Vanya mood="talk" size={124} speech={vanyaSpeech("right")} />
          </div>
        </>
      )}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
        <Controls isPlaying={isPlaying} onTogglePlay={handleTogglePlay} speed={speed} onSpeedChange={handleSpeedChange} />
      </div>

      {/* Mobile planet list */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 md:hidden">
        <div className="glass-panel px-3 py-2 flex items-center gap-1 overflow-x-auto max-w-[90vw]">
          <button
            onClick={() => {
              setSelectedPlanet(null);
              setShowSun(true);
            }}
            className={`flex-shrink-0 flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-all ${
              showSun ? "bg-amber-400/20" : "hover:bg-white/10"
            }`}
          >
            <div className="w-4 h-4 rounded-full bg-[radial-gradient(circle_at_35%_35%,#FDB813,#FF8C00)]" />
            <span className="text-[10px] text-amber-100">Солнце</span>
          </button>
          {PLANETS.map((planet) => (
            <button
              key={planet.name}
              onClick={() => handleSelectPlanet(selectedPlanet === planet ? null : planet)}
              className={`flex-shrink-0 flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-all ${
                selectedPlanet === planet ? "bg-white/15" : "hover:bg-white/10"
              }`}
              title={planet.nameRu}
            >
              <div
                className="w-4 h-4 rounded-full"
                style={{ background: `radial-gradient(circle at 35% 35%, ${planet.gradient[0]}, ${planet.gradient[1]})` }}
              />
              <span className="text-[10px] text-stone-400">{planet.nameRu}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
