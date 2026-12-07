import { FULL_CONSTELLATIONS, FullConstellation, detailsFor, ART_CONSTELLATIONS } from "../data/constellations";
import ConstellationArt from "./ConstellationArt";

const ART_NAME: Record<string, string> = {
  Ori: "Orion",
  UMa: "Ursa Major",
  Cas: "Cassiopeia",
  Sco: "Scorpius",
  Leo: "Leo",
  Cyg: "Cygnus",
  Lyr: "Lyra",
  Gem: "Gemini",
};

interface Props {
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}

export default function ConstellationsLayer({ hoveredId, selectedId, onHover, onSelect }: Props) {
  return (
    <div className="absolute inset-0">
      {/* Силуэты самых известных созвездий */}
      {FULL_CONSTELLATIONS.filter((c) => ART_CONSTELLATIONS.has(c.id)).map((c) => {
        const active = hoveredId === c.id || selectedId === c.id;
        return (
          <ConstellationArt
            key={`art-${c.id}`}
            name={ART_NAME[c.id]}
            active={active}
            box={boxFor(c)}
          />
        );
      })}

      {/* Линии всех созвездий одним SVG — заметно быстрее, чем 89 отдельных */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {FULL_CONSTELLATIONS.map((c) => {
          const active = hoveredId === c.id || selectedId === c.id;
          return (
            <g key={c.id}>
              {c.lines.map(([from, to], i) => {
                const a = c.stars[from];
                const b = c.stars[to];
                if (!a || !b) return null;
                return (
                  <line
                    key={`${c.id}-${i}`}
                    x1={`${a[0]}%`}
                    y1={`${a[1]}%`}
                    x2={`${b[0]}%`}
                    y2={`${b[1]}%`}
                    stroke={active ? "rgba(232,163,61,0.92)" : "rgba(200,155,108,0.26)"}
                    strokeWidth={active ? 2.1 : 0.85}
                    strokeLinecap="round"
                    style={{ transition: "stroke 200ms, stroke-width 200ms" }}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Звёзды созвездий */}
      {FULL_CONSTELLATIONS.map((c) => {
        const active = hoveredId === c.id || selectedId === c.id;
        return (
          <div key={c.id}>
            {c.stars.map(([x, y], i) => (
              <div
                key={`${c.id}-${i}`}
                className="constellation-star absolute cursor-pointer rounded-full transition-all duration-200 hover:scale-125"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: active ? 12 : 6,
                  height: active ? 12 : 6,
                  transform: "translate(-50%, -50%)",
                  animationDelay: `${(i * 0.37 + c.nameRu.length * 0.13) % 3.2}s`,
                  background: active
                    ? "radial-gradient(circle, #fff8dc 0%, #e8a33d 70%)"
                    : "radial-gradient(circle, #fff6e0 0%, #c9ac86 78%)",
                  boxShadow: active
                    ? "0 0 16px rgba(232,163,61,0.95), 0 0 6px #fff8dc"
                    : "0 0 4px rgba(200,155,108,0.42)",
                }}
                onMouseEnter={() => onHover(c.id)}
                onMouseLeave={() => onHover(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(selectedId === c.id ? null : c.id);
                }}
              />
            ))}
          </div>
        );
      })}

      {/* Названия: показываем только известные и активные, чтобы не было каши */}
      {FULL_CONSTELLATIONS.filter((c) => c.rank <= 25 || c.id === hoveredId || c.id === selectedId).map((c) => {
        const active = hoveredId === c.id || selectedId === c.id;
        const [cx, cy] = centroid(c);
        return (
          <div
            key={`label-${c.id}`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap select-none"
            style={{
              left: `${cx}%`,
              top: `${cy}%`,
              opacity: active ? 1 : 0.72,
              transition: "opacity 200ms",
              zIndex: active ? 4 : 1,
            }}
          >
            <span
              className="font-semibold"
              style={{
                fontSize: active ? 14 : 11,
                color: active ? "#ffd88a" : "#b8afa2",
                textShadow: "0 0 3px #070b11, 0 0 4px #070b11, 0 1px 0 #070b11",
              }}
            >
              {c.nameRu}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function boxFor(c: FullConstellation) {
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

function centroid(c: FullConstellation): [number, number] {
  const xs = c.stars.map((s) => s[0]);
  const ys = c.stars.map((s) => s[1]);
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const cy = Math.max(10, ys.reduce((a, b) => a + b, 0) / ys.length - 6);
  return [cx, cy];
}

export function detailForConstellation(id: string) {
  const c = FULL_CONSTELLATIONS.find((x) => x.id === id);
  if (!c) return null;
  const d = detailsFor(c.id, c.stars.length);
  return { c, ...d };
}
