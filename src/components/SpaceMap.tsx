import { useState, useRef, useCallback, useMemo } from "react";
import { BRIGHT_STARS, CONSTELLATIONS, Star } from "../data/spaceMap";
import { ZODIAC, ZodiacSign } from "../data/zodiac";
import { horoscopeFor } from "../data/zodiacHoroscope";
import Vanya from "./Vanya";
import ConstellationArt from "./ConstellationArt";

type ViewMode = "constellations" | "zodiac";

interface TooltipInfo {
  x: number;
  y: number;
  content: React.ReactNode;
}

const TABS: { id: ViewMode; label: string; icon: string }[] = [
  { id: "constellations", label: "Созвездия", icon: "✦" },
  { id: "zodiac", label: "Зодиак", icon: "♋" },
];

/** Палитра атласа: тёплая латунь и янтарь вместо холодного синего неона. */
const PALETTE = {
  bg: "#0a0f16",
  plate: "#131c26",
  text: "#f2ede3",
  soft: "#b8afa2",
  muted: "#8a8378",
  accent: "#e8a33d",
  brass: "#c89b6c",
};

function starHue(name: string): string {
  if (name === "Betelgeuse" || name === "Antares" || name === "Aldebaran") return "#ff8a5c";
  if (name === "Rigel" || name === "Spica" || name === "Deneb") return "#bcd6ff";
  if (name === "Vega" || name === "Sirius" || name === "Fomalhaut") return "#eef4ff";
  if (name === "Arcturus" || name === "Capella" || name === "Pollux") return "#ffd27a";
  return "#fff6e6";
}

export default function SpaceMap({ onClose }: { onClose: () => void }) {
  const [viewMode, setViewMode] = useState<ViewMode>("constellations");
  const [selectedStar, setSelectedStar] = useState<Star | null>(null);
  const [selectedZodiac, setSelectedZodiac] = useState<ZodiacSign | null>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const [hoveredConstellation, setHoveredConstellation] = useState<string | null>(null);
  const [selectedConstellation, setSelectedConstellation] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const stars = useMemo(() => {
    const list = [];
    for (let i = 0; i < 520; i++) {
      list.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 1.6 + 0.3,
        opacity: Math.random() * 0.45 + 0.18,
        warm: Math.random() > 0.75,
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

  const getStarColor = (star: Star) => (star.hasExoplanet ? "#9ad97f" : starHue(star.name));

  const zodiacRing = useMemo(() => buildZodiacRing(), []);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" style={{ background: PALETTE.bg }}>
      {/* Небо атласа: мягкие туманности и координатная сетка */}
      <div className="pointer-events-none absolute inset-0 sky-drift">
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 50% 42%, #16202b 0%, #0c131a 52%, #070b11 100%)" }}
        />
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(200,155,108,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(200,155,108,0.5) 1px, transparent 1px)",
            backgroundSize: "84px 84px",
          }}
        />
        {stars.map((star, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              background: star.warm ? "#ffe0b0" : "#f2ede3",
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
                  {/* Рисунок созвездия: подсвечивается при наведении */}
                  <ConstellationArt
                    name={constellation.name}
                    active={isHovered}
                    box={constellationArtStyle(constellation)}
                  />
                  <svg className="pointer-events-none absolute inset-0 h-full w-full">
                    <defs>
                      <filter id={`glow-${constellation.name}`} x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation={isHovered ? 3 : 1.5} result="b" />
                        <feMerge>
                          <feMergeNode in="b" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    {constellation.lines.map(([from, to], i) => (
                      <line
                        key={i}
                        x1={`${constellation.stars[from][0]}%`}
                        y1={`${constellation.stars[from][1]}%`}
                        x2={`${constellation.stars[to][0]}%`}
                        y2={`${constellation.stars[to][1]}%`}
                        stroke={isHovered ? "rgba(232,163,61,0.9)" : "rgba(200,155,108,0.38)"}
                        strokeWidth={isHovered ? 2 : 1.1}
                        strokeLinecap="round"
                        strokeDasharray="200"
                        strokeDashoffset={isHovered ? 0 : 200}
                        style={{ transition: "stroke-dashoffset 600ms ease-out, stroke 200ms" }}
                      />
                    ))}
                  </svg>
                  {constellation.stars.map(([x, y], i) => (
                    <div
                      key={i}
                      className={`constellation-star group/star absolute cursor-pointer rounded-full transition-all duration-200 hover:scale-125 ${
                        selectedConstellation === constellation.name ? "scale-110" : ""
                      }`}
                      style={{
                        left: `${x}%`,
                        top: `${y}%`,
                        width: isHovered ? 15 : 8,
                        height: isHovered ? 15 : 8,
                        transform: "translate(-50%, -50%)",
                        animationDelay: `${(i * 0.43 + constellation.name.length * 0.17) % 3.2}s`,
                        background: isHovered
                          ? "radial-gradient(circle, #fff8dc 0%, #e8a33d 70%)"
                          : "radial-gradient(circle, #fff6e0 0%, #d8b98a 75%)",
                        boxShadow: isHovered
                          ? "0 0 18px rgba(232,163,61,0.95), 0 0 6px #fff8dc"
                          : "0 0 6px rgba(200,155,108,0.5)",
                      }}
                      onMouseEnter={() => setHoveredConstellation(constellation.name)}
                      onMouseLeave={() => setHoveredConstellation(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedConstellation(
                          selectedConstellation === constellation.name ? null : constellation.name
                        );
                      }}
                    />
                  ))}
                  <div
                    className="pointer-events-none absolute"
                    style={{
                      left: `${constellation.stars[0][0]}%`,
                      top: `${Math.max(14, constellation.stars[0][1] - 7)}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <div
                      className={`text-center transition-opacity ${isHovered ? "opacity-100" : "opacity-75"}`}
                    >
                      <span className="text-xl drop-shadow-[0_0_6px_rgba(232,163,61,0.5)]">{constellation.icon}</span>
                      <p
                        className="mt-0.5 whitespace-nowrap text-[11px] font-semibold"
                        style={{
                          color: isHovered ? PALETTE.accent : PALETTE.soft,
                          textShadow: "0 0 3px #070b11, 0 0 4px #070b11",
                        }}
                      >
                        {constellation.nameRu}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

          {viewMode === "zodiac" && (
            <svg className="absolute inset-0 h-full w-full">
              <ellipse
                cx="50%"
                cy="50%"
                rx="34%"
                ry="34%"
                fill="none"
                stroke="rgba(200,155,108,0.28)"
                strokeWidth="1.5"
                strokeDasharray="3 9"
              />
              <ellipse cx="50%" cy="50%" rx="33%" ry="33%" fill="none" stroke="rgba(200,155,108,0.3)" strokeWidth="1" />
              <ellipse cx="50%" cy="50%" rx="35%" ry="35%" fill="none" stroke="rgba(200,155,108,0.16)" strokeWidth="1" />
              {zodiacRing.map(({ sign, cx, cy, points }) => {
                const isSelected = selectedZodiac?.id === sign.id;
                return (
                  <g key={sign.id}>
                    {sign.lines.map(([from, to], i) => (
                      <line
                        key={i}
                        x1={`${cx + (points[from][0] - 0.5) * 9}%`}
                        y1={`${cy + (points[from][1] - 0.5) * 9}%`}
                        x2={`${cx + (points[to][0] - 0.5) * 9}%`}
                        y2={`${cy + (points[to][1] - 0.5) * 9}%`}
                        stroke={isSelected ? "rgba(232,163,61,0.95)" : "rgba(200,155,108,0.42)"}
                        strokeWidth={isSelected ? 1.8 : 1}
                      />
                    ))}
                    {points.map(([px, py], i) => (
                      <circle
                        key={i}
                        cx={`${cx + (px - 0.5) * 9}%`}
                        cy={`${cy + (py - 0.5) * 9}%`}
                        r={isSelected ? 3 : 2}
                        fill={isSelected ? "#ffe6a8" : "#f2ede3"}
                      />
                    ))}
                  </g>
                );
              })}
            </svg>
          )}

          {viewMode === "zodiac" &&
            zodiacRing.map(({ sign, cx, cy }) => {
              const isSelected = selectedZodiac?.id === sign.id;
              return (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => setSelectedZodiac(isSelected ? null : sign)}
                  className={`absolute flex flex-col items-center rounded-full border px-2 py-0.5 text-[11px] transition ${
                    isSelected
                      ? "border-[#e8a33d] bg-[#e8a33d]/20 text-[#ffe6a8]"
                      : "border-[#c89b6c]/30 bg-[#0e151d]/85 text-[#f2ede3] hover:border-[#e8a33d]"
                  }`}
                  style={{ left: `${cx}%`, top: `${cy + 6}%`, transform: "translate(-50%, 0)" }}
                  aria-label={`Созвездие ${sign.nameRu}`}
                  aria-pressed={isSelected}
                >
                  {sign.symbol} {sign.nameRu}
                </button>
              );
            })}

          {viewMode === "constellations" &&
            BRIGHT_STARS.map((star) => {
              const size = getStarSize(star.magnitude);
              const color = getStarColor(star);
              const isSelected = selectedStar?.name === star.name;
              return (
                <div
                  key={star.name}
                  className="group absolute cursor-pointer"
                  style={{ left: `${star.x}%`, top: `${star.y}%`, transform: "translate(-50%, -50%)" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStar(star);
                  }}
                  onMouseEnter={(e) => {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setTooltip({
                      x: rect.left + rect.width / 2,
                      y: rect.top,
                      content: (
                        <div className="text-center">
                          <p className="font-bold" style={{ color: PALETTE.text }}>
                            {star.nameRu}
                          </p>
                          <p className="text-[11px]" style={{ color: PALETTE.muted }}>
                            {star.name}
                          </p>
                          {star.hasExoplanet && (
                            <p className="mt-1 text-[11px] text-[#9ad97f]">🪐 Есть экзопланеты!</p>
                          )}
                        </div>
                      ),
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <div
                    className="rounded-full transition-transform duration-200 group-hover:scale-150"
                    style={{
                      width: size * 2,
                      height: size * 2,
                      backgroundColor: color,
                      boxShadow: `0 0 ${size * 1.8}px ${color}, 0 0 ${size * 3.6}px ${color}55`,
                    }}
                  />
                  {star.hasExoplanet && (
                    <div className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#9ad97f] animate-pulse" />
                  )}
                  {(isSelected || star.magnitude < 1) && (
                    <p
                      className="absolute left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-[10px]"
                      style={{ color: PALETTE.soft, textShadow: "0 0 3px #070b11, 0 0 4px #070b11" }}
                    >
                      {star.nameRu}
                    </p>
                  )}
                </div>
              );
            })}

        </div>
      </div>

      {tooltip && (
        <div
          className="atlas-panel pointer-events-none fixed z-[100] px-3 py-2"
          style={{ left: tooltip.x, top: tooltip.y - 10, transform: "translate(-50%, -100%)" }}
        >
          {tooltip.content}
        </div>
      )}

      {/* Заголовок пластины */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 text-center">
        <p className="atlas-eyebrow">атлас неба</p>
        <h2 className="atlas-heading mt-0.5 text-xl font-bold md:text-2xl" style={{ color: PALETTE.text }}>
          Карта космоса
        </h2>
        <p className="mt-0.5 text-[11px]" style={{ color: PALETTE.muted }}>
          Прокрутка — масштаб · перетаскивание — сдвиг · клик — подробности
        </p>
      </div>

      <div className="absolute left-1/2 top-20 z-30 flex max-w-[94vw] flex-wrap justify-center gap-2 -translate-x-1/2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setViewMode(tab.id);
              setSelectedStar(null);
              setSelectedZodiac(null);
            }}
            aria-pressed={viewMode === tab.id}
            className={`rounded border px-3.5 py-1.5 text-[12px] font-medium transition ${
              viewMode === tab.id
                ? "border-[#e8a33d] bg-[#e8a33d]/20 text-[#ffe6a8]"
                : "border-[#c89b6c]/30 bg-[#0e151d] text-[#b8afa2] hover:border-[#e8a33d] hover:text-[#f2ede3]"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <button onClick={onClose} className="control-btn absolute right-4 top-4 z-30" aria-label="Закрыть карту">
        ✕
      </button>

      <div className="absolute right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-2">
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
        <div className="atlas-panel absolute bottom-6 left-4 z-30 max-w-sm p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: getStarColor(selectedStar), boxShadow: `0 0 8px ${getStarColor(selectedStar)}` }}
              />
              <h3 className="atlas-heading text-lg font-bold" style={{ color: PALETTE.text }}>
                {selectedStar.nameRu}
              </h3>
            </div>
            <button
              onClick={() => setSelectedStar(null)}
              className="text-[#8a8378] hover:text-[#f2ede3]"
              aria-label="Закрыть карточку звезды"
            >
              ✕
            </button>
          </div>
          <p className="mb-2 text-[11px]" style={{ color: PALETTE.muted }}>
            {selectedStar.name} {selectedStar.constellation && `• ${selectedStar.constellation}`}
          </p>
          <p className="text-[13px] leading-5" style={{ color: PALETTE.soft }}>
            {selectedStar.info}
          </p>
          {selectedStar.hasExoplanet && selectedStar.exoplanetInfo && (
            <div className="mt-3 rounded border border-[#7fb069]/40 bg-[#7fb069]/10 p-2">
              <p className="text-[11px] font-medium text-[#c9e8bd]">🪐 Экзопланеты:</p>
              <p className="mt-1 text-[11px] text-[#9ad97f]">{selectedStar.exoplanetInfo}</p>
            </div>
          )}
        </div>
      )}

      {selectedZodiac && viewMode === "zodiac" && (
        <div className="atlas-panel absolute bottom-6 left-4 z-30 max-w-sm p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{selectedZodiac.symbol}</span>
              <div>
                <h3 className="atlas-heading text-lg font-bold" style={{ color: PALETTE.text }}>
                  {selectedZodiac.nameRu}
                </h3>
                <p className="text-[10px]" style={{ color: PALETTE.muted }}>
                  {selectedZodiac.dates} · {selectedZodiac.brightStar}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedZodiac(null)}
              className="text-[#8a8378] hover:text-[#f2ede3]"
              aria-label="Закрыть карточку знака"
            >
              ✕
            </button>
          </div>
          <p className="text-[14px] leading-6" style={{ color: PALETTE.soft }}>
            {selectedZodiac.myth}
          </p>
          <p className="mt-2 text-[13px] leading-6" style={{ color: PALETTE.accent }}>
            💡 {selectedZodiac.fact}
          </p>

          {(() => {
            const h = horoscopeFor(selectedZodiac.id);
            if (!h) return null;
            return (
              <div className="mt-3 rounded border border-[#c89b6c]/30 bg-[#0e151d]/80 p-3">
                <p className="atlas-eyebrow">характер знака</p>
                <p className="atlas-heading mt-1 text-[16px] font-bold" style={{ color: PALETTE.text }}>
                  {h.type}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {h.traits.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#c89b6c]/40 bg-[#e8a33d]/10 px-2.5 py-1 text-[13px]"
                      style={{ color: PALETTE.accent }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-2.5 text-[14px] leading-6" style={{ color: PALETTE.soft }}>
                  {h.strong}
                </p>
                <p className="mt-2 text-[14px] leading-6" style={{ color: PALETTE.text }}>
                  <span className="font-semibold" style={{ color: PALETTE.accent }}>
                    Тебе хорошо даётся:{" "}
                  </span>
                  {h.goodAt}
                </p>
              </div>
            );
          })()}

          <p className="mt-2.5 text-[12px] leading-5" style={{ color: PALETTE.muted }}>
            Созвездия зодиака — 12 участков неба, через которые проходит Солнце за год. Гороскоп — древняя традиция,
            а не наука: астрономия изучает звёзды измерениями.
          </p>
        </div>
      )}

      {viewMode === "constellations" && (hoveredConstellation || selectedConstellation) && (
        <div className="atlas-panel absolute bottom-6 left-4 z-30 max-w-sm p-4">
          {(() => {
            const key = selectedConstellation ?? hoveredConstellation;
            const c = CONSTELLATIONS.find((x) => x.name === key);
            if (!c) return null;
            const isPinned = selectedConstellation === c.name;
            const starNames = BRIGHT_STARS.filter((s) => s.constellation === c.nameRu);
            return (
              <>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl drop-shadow-[0_0_8px_rgba(232,163,61,0.6)]">{c.icon}</span>
                    <div>
                      <h3 className="atlas-heading text-xl font-bold" style={{ color: PALETTE.text }}>
                        {c.nameRu}
                      </h3>
                      <p className="text-[12px]" style={{ color: PALETTE.muted }}>
                        {c.name} · звёзд на схеме: {c.stars.length}
                      </p>
                    </div>
                  </div>
                  {isPinned && (
                    <button
                      onClick={() => setSelectedConstellation(null)}
                      className="text-[#8a8378] transition hover:text-[#f2ede3]"
                      aria-label="Снять выбор созвездия"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <p className="text-[14px] leading-6" style={{ color: PALETTE.soft }}>
                  {c.description}
                </p>

                <div className="mt-3 rounded border border-[#c89b6c]/30 bg-[#0e151d]/80 p-2.5">
                  <p className="atlas-eyebrow">что заметить</p>
                  <p className="mt-1 text-[14px] leading-6" style={{ color: PALETTE.accent }}>
                    💡 {c.funFact}
                  </p>
                  {starNames.length > 0 && (
                    <p className="mt-2 text-[13px] leading-5" style={{ color: PALETTE.soft }}>
                      Яркие звёзды:{" "}
                      <span style={{ color: PALETTE.text }}>{starNames.map((s) => s.nameRu).join(", ")}</span>
                    </p>
                  )}
                </div>

                <p className="mt-2 text-[12px] leading-4" style={{ color: PALETTE.muted }}>
                  {isPinned
                    ? "Наведи на другую фигуру, чтобы сравнить."
                    : "Нажми на звезду, чтобы закрепить карточку."}
                </p>
              </>
            );
          })()}
        </div>
      )}

      {/* Ваня на карте */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20 hidden lg:block">
        <Vanya
          mood="talk"
          size={104}
          speech="Смотрю на небо вместе с тобой! Нажми на звезду — расскажу, что это за свет."
        />
      </div>
    </div>
  );
}

function constellationArtStyle(c: { stars: [number, number][] }) {
  const xs = c.stars.map((s) => s[0]);
  const ys = c.stars.map((s) => s[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const padX = Math.max(3, (maxX - minX) * 0.35);
  const padY = Math.max(3, (maxY - minY) * 0.45);
  const left = Math.max(0, minX - padX);
  const top = Math.max(0, minY - padY);
  return {
    left,
    top,
    width: Math.min(100 - left, maxX - minX + padX * 2),
    height: Math.min(100 - top, maxY - minY + padY * 2),
  };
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
    return { sign, cx, cy, points };
  });
}
