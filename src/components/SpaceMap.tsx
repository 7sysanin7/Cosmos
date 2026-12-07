import { useState, useRef, useCallback, useMemo } from "react";
import { BRIGHT_STARS, CONSTELLATIONS, DEEP_SPACE_OBJECTS, Star } from "../data/spaceMap";
import { ZODIAC, ZodiacSign } from "../data/zodiac";

type ViewMode = "constellations" | "zodiac" | "deepSpace";

interface TooltipInfo {
  x: number;
  y: number;
  content: React.ReactNode;
}

const TABS: { id: ViewMode; label: string; icon: string }[] = [
  { id: "constellations", label: "Созвездия", icon: "⭐" },
  { id: "zodiac", label: "Зодиак", icon: "♈" },
  { id: "deepSpace", label: "Глубокий космос", icon: "🌌" },
];

export default function SpaceMap({ onClose }: { onClose: () => void }) {
  const [viewMode, setViewMode] = useState<ViewMode>("constellations");
  const [selectedStar, setSelectedStar] = useState<Star | null>(null);
  const [selectedZodiac, setSelectedZodiac] = useState<ZodiacSign | null>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const [hoveredConstellation, setHoveredConstellation] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const stars = useMemo(() => {
    const list = [];
    for (let i = 0; i < 420; i++) {
      list.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 1.5 + 0.3,
        opacity: Math.random() * 0.5 + 0.2,
      });
    }
    return list;
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.12 : 0.12;
    setZoom((z) => Math.max(0.6, Math.min(3.2, z + delta)));
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 0) {
        setIsDragging(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      }
    },
    [pan]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) {
        setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      }
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const getStarSize = (magnitude: number) => {
    if (magnitude < 0) return 6;
    if (magnitude < 1) return 5;
    if (magnitude < 2) return 4;
    if (magnitude < 3) return 3;
    return 2;
  };

  const getStarColor = (star: Star) => {
    if (star.name === "Betelgeuse" || star.name === "Antares" || star.name === "Aldebaran") return "#ff6644";
    if (star.name === "Rigel" || star.name === "Spica" || star.name === "Deneb") return "#aaccff";
    if (star.name === "Vega" || star.name === "Sirius" || star.name === "Fomalhaut") return "#ddeeff";
    if (star.name === "Arcturus" || star.name === "Capella" || star.name === "Pollux") return "#ffcc66";
    if (star.hasExoplanet) return "#88ff88";
    return "#ffffff";
  };


  const zodiacRing = useMemo(() => buildZodiacRing(), []);

  return (
    <div className="fixed inset-0 z-50 bg-[#050510] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
        {stars.map((star, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>

      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="absolute inset-0 transition-transform duration-100"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {viewMode === "constellations" &&
            CONSTELLATIONS.map((constellation) => {
              const isHovered = hoveredConstellation === constellation.name;
              return (
                <div key={constellation.name}>
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    {constellation.lines.map(([from, to], i) => (
                      <line
                        key={i}
                        x1={`${constellation.stars[from][0]}%`}
                        y1={`${constellation.stars[from][1]}%`}
                        x2={`${constellation.stars[to][0]}%`}
                        y2={`${constellation.stars[to][1]}%`}
                        stroke={isHovered ? "rgba(100, 180, 255, 0.65)" : "rgba(100, 180, 255, 0.22)"}
                        strokeWidth={isHovered ? "2" : "1"}
                      />
                    ))}
                  </svg>
                  {constellation.stars.map(([x, y], i) => (
                    <div
                      key={i}
                      className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-blue-200 shadow-lg shadow-blue-400/50 cursor-pointer hover:scale-150 transition-transform"
                      style={{ left: `${x}%`, top: `${y}%` }}
                      onMouseEnter={() => setHoveredConstellation(constellation.name)}
                      onMouseLeave={() => setHoveredConstellation(null)}
                    />
                  ))}
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: `${constellation.stars[0][0]}%`,
                      top: `${constellation.stars[0][1] - 8}%`,
                      transform: "translateX(-50%)",
                    }}
                  >
                    <div className={`text-center transition-opacity ${isHovered ? "opacity-100" : "opacity-70"}`}>
                      <span className="text-2xl">{constellation.icon}</span>
                      <p className="text-xs text-blue-200 font-medium whitespace-nowrap mt-1">{constellation.nameRu}</p>
                    </div>
                  </div>
                </div>
              );
            })}

          {viewMode === "zodiac" && (
            <svg className="absolute inset-0 w-full h-full">
              <ellipse
                cx="50%"
                cy="50%"
                rx="34%"
                ry="34%"
                fill="none"
                stroke="rgba(129,140,248,0.18)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              {zodiacRing.map(({ sign, cx, cy, points, isSelected }) => (
                <g key={sign.id}>
                  {sign.lines.map(([from, to], i) => (
                    <line
                      key={i}
                      x1={`${cx + (points[from][0] - 0.5) * 9}%`}
                      y1={`${cy + (points[from][1] - 0.5) * 9}%`}
                      x2={`${cx + (points[to][0] - 0.5) * 9}%`}
                      y2={`${cy + (points[to][1] - 0.5) * 9}%`}
                      stroke={isSelected ? "rgba(165,180,252,0.95)" : "rgba(140,160,255,0.45)"}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                  ))}
                  {points.map(([px, py], i) => (
                    <circle
                      key={i}
                      cx={`${cx + (px - 0.5) * 9}%`}
                      cy={`${cy + (py - 0.5) * 9}%`}
                      r={isSelected ? 3 : 2}
                      fill={isSelected ? "#e0e7ff" : "#b9c2ff"}
                    />
                  ))}
                </g>
              ))}
            </svg>
          )}

          {viewMode === "zodiac" &&
            zodiacRing.map(({ sign, cx, cy }) => (
              <button
                key={sign.id}
                type="button"
                onClick={() => setSelectedZodiac(selectedZodiac?.id === sign.id ? null : sign)}
                className="absolute flex flex-col items-center"
                style={{ left: `${cx}%`, top: `${cy + 6}%`, transform: "translate(-50%, 0)" }}
                aria-label={`Созвездие ${sign.nameRu}`}
              >
                <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] text-amber-100 backdrop-blur">
                  {sign.symbol} {sign.nameRu}
                </span>
              </button>
            ))}

          {viewMode === "constellations" &&
            BRIGHT_STARS.map((star) => {
              const size = getStarSize(star.magnitude);
              const color = getStarColor(star);
              const isSelected = selectedStar?.name === star.name;
              return (
                <div
                  key={star.name}
                  className="absolute cursor-pointer group"
                  style={{ left: `${star.x}%`, top: `${star.y}%`, transform: "translate(-50%, -50%)" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStar(star);
                  }}
                  onMouseEnter={(e) => {
                    const rect = (e.target as HTMLElement).getBoundingClientRect();
                    setTooltip({
                      x: rect.left + rect.width / 2,
                      y: rect.top,
                      content: (
                        <div className="text-center">
                          <p className="font-bold text-white">{star.nameRu}</p>
                          <p className="text-xs text-stone-400">{star.name}</p>
                          {star.hasExoplanet && <p className="text-xs text-green-400 mt-1">🪐 Есть экзопланеты!</p>}
                        </div>
                      ),
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <div
                    className="rounded-full transition-all duration-200 group-hover:scale-150"
                    style={{
                      width: size * 2,
                      height: size * 2,
                      backgroundColor: color,
                      boxShadow: `0 0 ${size * 2}px ${color}, 0 0 ${size * 4}px ${color}44`,
                    }}
                  />
                  {star.hasExoplanet && (
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  )}
                  {(isSelected || star.magnitude < 1) && (
                    <p className="absolute top-full left-1/2 -translate-x-1/2 mt-1 text-[10px] text-stone-300 whitespace-nowrap">
                      {star.nameRu}
                    </p>
                  )}
                </div>
              );
            })}

          {viewMode === "deepSpace" &&
            DEEP_SPACE_OBJECTS.map((obj) => (
              <div
                key={obj.name}
                className="absolute cursor-pointer group"
                style={{ left: `${obj.x}%`, top: `${obj.y}%`, transform: "translate(-50%, -50%)" }}
                onMouseEnter={(e) => {
                  const rect = (e.target as HTMLElement).getBoundingClientRect();
                  setTooltip({
                    x: rect.left + rect.width / 2,
                    y: rect.top,
                    content: (
                      <div className="text-center max-w-48">
                        <p className="text-lg">{obj.icon}</p>
                        <p className="font-bold text-white">{obj.name}</p>
                        <p className="text-xs text-stone-400">{obj.nameEn}</p>
                        <p className="text-xs text-blue-300 mt-1">{obj.info}</p>
                      </div>
                    ),
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              >
                <div className="text-2xl animate-pulse">{obj.icon}</div>
                <p className="text-[10px] text-stone-300 text-center whitespace-nowrap mt-1">{obj.name}</p>
              </div>
            ))}
        </div>
      </div>

      {tooltip && (
        <div
          className="fixed z-[100] pointer-events-none glass-panel px-3 py-2"
          style={{
            left: tooltip.x,
            top: tooltip.y - 10,
            transform: "translate(-50%, -100%)",
          }}
        >
          {tooltip.content}
        </div>
      )}

      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 text-center">
        <h2 className="text-2xl font-bold text-white">🔭 Карта космоса</h2>
        <p className="text-xs text-stone-400 mt-1">Прокрутка для масштаба • Перетаскивание для навигации</p>
      </div>

      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex flex-wrap justify-center gap-2 max-w-[94vw]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setViewMode(tab.id);
              setSelectedStar(null);
              setSelectedZodiac(null);
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              viewMode === tab.id
                ? "bg-amber-600/40 text-amber-200 border border-amber-400/50"
                : "bg-white/5 text-stone-400 border border-white/10 hover:bg-white/10"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <button onClick={onClose} className="absolute top-4 right-4 z-30 control-btn" aria-label="Закрыть">
        ✕
      </button>

      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2">
        <button onClick={() => setZoom((z) => Math.min(3.2, z + 0.3))} className="control-btn" aria-label="Приблизить">
          +
        </button>
        <button onClick={() => setZoom((z) => Math.max(0.6, z - 0.3))} className="control-btn" aria-label="Отдалить">
          −
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="control-btn text-xs"
          aria-label="Сбросить масштаб"
        >
          ⟲
        </button>
      </div>

      {selectedStar && viewMode === "constellations" && (
        <div className="absolute bottom-20 left-4 z-30 glass-panel p-4 max-w-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: getStarColor(selectedStar), boxShadow: `0 0 8px ${getStarColor(selectedStar)}` }}
              />
              <h3 className="text-lg font-bold text-white">{selectedStar.nameRu}</h3>
            </div>
            <button onClick={() => setSelectedStar(null)} className="text-stone-400 hover:text-white" aria-label="Закрыть">
              ✕
            </button>
          </div>
          <p className="text-xs text-stone-500 mb-2">
            {selectedStar.name} {selectedStar.constellation && `• ${selectedStar.constellation}`}
          </p>
          <p className="text-sm text-stone-300">{selectedStar.info}</p>
          {selectedStar.hasExoplanet && selectedStar.exoplanetInfo && (
            <div className="mt-3 p-2 bg-green-900/20 border border-green-700/30 rounded-lg">
              <p className="text-xs text-green-400 font-medium">🪐 Экзопланеты:</p>
              <p className="text-xs text-green-300 mt-1">{selectedStar.exoplanetInfo}</p>
            </div>
          )}
        </div>
      )}

      {selectedZodiac && viewMode === "zodiac" && (
        <div className="absolute bottom-20 left-4 z-30 glass-panel p-4 max-w-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{selectedZodiac.symbol}</span>
              <div>
                <h3 className="text-lg font-bold text-white">{selectedZodiac.nameRu}</h3>
                <p className="text-[10px] text-stone-500">
                  {selectedZodiac.dates} · {selectedZodiac.brightStar}
                </p>
              </div>
            </div>
            <button onClick={() => setSelectedZodiac(null)} className="text-stone-400 hover:text-white" aria-label="Закрыть">
              ✕
            </button>
          </div>
          <p className="text-[12px] leading-5 text-stone-300">{selectedZodiac.myth}</p>
          <p className="mt-2 text-[11px] leading-5 text-amber-200">💡 {selectedZodiac.fact}</p>
          <p className="mt-2 text-[10px] text-stone-500">
            Созвездия зодиака — это 12 участков неба, через которые проходит Солнце за год. Гороскоп — древняя традиция, а не наука:
            астрономия изучает звёзды измерениями.
          </p>
        </div>
      )}


      {viewMode === "constellations" && hoveredConstellation && (
        <div className="absolute bottom-20 left-4 z-30 glass-panel p-4 max-w-xs">
          {(() => {
            const c = CONSTELLATIONS.find((x) => x.name === hoveredConstellation);
            if (!c) return null;
            return (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{c.icon}</span>
                  <h3 className="text-lg font-bold text-white">{c.nameRu}</h3>
                </div>
                <p className="text-sm text-stone-300">{c.description}</p>
                <p className="text-xs text-amber-300 mt-2">💡 {c.funFact}</p>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

function buildZodiacRing() {
  return ZODIAC.map((sign, i) => {
    const angle = (i / ZODIAC.length) * Math.PI * 2 - Math.PI / 2;
    const cx = 50 + Math.cos(angle) * 33;
    const cy = 50 + Math.sin(angle) * 33;
    const xs = sign.stars.map((s) => s[0]);
    const ys = sign.stars.map((s) => s[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const points = sign.stars.map(([x, y]) => [
      (x - minX) / (maxX - minX || 1),
      (y - minY) / (maxY - minY || 1),
    ] as [number, number]);
    return { sign, cx, cy, points, isSelected: false };
  });
}
