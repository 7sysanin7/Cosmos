import { useId } from "react";

/**
 * Иллюстрации созвездий: рисованные силуэты, которые «подсвечиваются»
 * позади звёздной схемы. Стиль — тушь по звёздному атласу, без фотографий.
 */

interface ArtProps {
  name: string;
  active: boolean;
  className?: string;
  box?: { left: number; top: number; width: number; height: number };
}

const STROKE = "#c89b6c";
const FILL = "rgba(232,163,61,0.10)";

function Orion({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.22)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <circle cx="30" cy="40" r="5" />
        <path d="M33 44 L46 48 L52 44 L58 40" fill="none" />
        <path d="M40 52 L58 52" fill="none" />
        <path d="M40 52 L36 76 M58 52 L64 70" fill="none" />
        <path d="M33 44 L26 58 M58 40 L72 34" fill="none" />
        <path d="M46 44 L56 34 M54 44 L62 30" fill="none" />
      </g>
    </svg>
  );
}

function UrsaMajor({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <path d="M18 62 L30 58 L38 44 L34 30 L44 22 L56 26 L62 40 L52 50 L40 52 Z" />
        <circle cx="24" cy="40" r="3" />
        <path d="M18 62 L10 74 M30 58 L26 74" fill="none" />
      </g>
    </svg>
  );
}

function Cassiopeia({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <path d="M30 34 L38 48 L46 34 L54 48 L62 34 L58 62 L34 62 Z" />
        <circle cx="46" cy="26" r="6" />
        <path d="M34 62 L30 78 M58 62 L62 78" fill="none" />
        <path d="M46 26 L50 18 L56 20 L52 28" fill="none" />
      </g>
    </svg>
  );
}

function Scorpius({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <path d="M24 26 C 34 32, 40 44, 44 56 C 48 68, 58 74, 70 70 C 80 66, 82 54, 74 48" fill="none" strokeWidth="1.6" />
        <path d="M24 26 L14 18 M24 26 L16 34" fill="none" />
        <path d="M70 70 L82 80" fill="none" />
      </g>
    </svg>
  );
}

function Leo({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <path d="M30 34 C 44 28, 58 34, 62 46 C 66 58, 58 72, 44 72 C 30 72, 22 60, 24 48 Z" />
        <path d="M30 34 L24 22 L36 26" fill="none" />
        <path d="M62 46 L74 44" fill="none" />
        <circle cx="40" cy="46" r="2.5" fill={STROKE} />
      </g>
    </svg>
  );
}

function Cygnus({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <ellipse cx="50" cy="56" rx="22" ry="12" />
        <path d="M48 36 C 54 24, 62 18, 68 14" fill="none" strokeWidth="1.6" />
        <path d="M68 14 L76 10 L74 18" fill="none" />
        <path d="M40 60 C 30 66, 24 74, 20 82" fill="none" />
        <path d="M50 44 L46 30" fill="none" />
      </g>
    </svg>
  );
}

function Lyra({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <path d="M34 22 L44 18 L54 22 L50 34 L38 34 Z" />
        <path d="M38 34 L34 70 M50 34 L52 70" fill="none" />
        <path d="M34 70 C 40 78, 50 78, 52 70" fill="none" />
        <path d="M34 22 L52 70" fill="none" strokeWidth="0.8" opacity="0.7" />
      </g>
    </svg>
  );
}

function Gemini({ id }: { id: string; active: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor="rgba(232,163,61,0.20)" />
          <stop offset="100%" stopColor="rgba(232,163,61,0)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${id})`} />
      <g fill={FILL} stroke={STROKE} strokeWidth="1.1" strokeLinejoin="round" opacity="0.55">
        <circle cx="38" cy="26" r="5" />
        <circle cx="62" cy="26" r="5" />
        <path d="M38 31 L40 56 L34 76 M62 31 L60 56 L66 76" fill="none" />
        <path d="M40 56 L60 56" fill="none" opacity="0.7" />
        <path d="M38 40 L26 50 M62 40 L74 50" fill="none" />
      </g>
    </svg>
  );
}

const ART: Record<string, (p: { id: string; active: boolean }) => JSX.Element> = {
  Orion,
  "Ursa Major": UrsaMajor,
  Cassiopeia,
  Scorpius,
  Leo,
  Cygnus,
  Lyra,
  Gemini,
};

export default function ConstellationArt({ name, active, className = "", box }: ArtProps) {
  const uid = useId().replace(/:/g, "");
  const Shape = ART[name];
  if (!Shape) return null;

  return (
    <div
      className={`pointer-events-none absolute transition-opacity duration-300 ${className}`}
      style={{
        ...(box
          ? {
              left: `${box.left}%`,
              top: `${box.top}%`,
              width: `${box.width}%`,
              height: `${box.height}%`,
            }
          : { inset: 0 }),
        opacity: active ? 1 : 0.72,
        filter: active ? "drop-shadow(0 0 14px rgba(232,163,61,0.55))" : "drop-shadow(0 0 6px rgba(200,155,108,0.25))",
        transition: "opacity 300ms ease, filter 300ms ease",
      }}
    >
      <Shape id={`art-${uid}`} active={active} />
    </div>
  );
}

export function hasConstellationArt(name: string): boolean {
  return Boolean(ART[name]);
}
