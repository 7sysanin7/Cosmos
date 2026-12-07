import { useEffect, useState } from "react";
import { VanyaMood } from "../data/vanya";

interface VanyaProps {
  mood?: VanyaMood;
  size?: number;
  speech?: string | null;
  onDismiss?: () => void;
  className?: string;
  flip?: boolean;
}

/**
 * Ваня — мультяшный аниматор: SVG с покадровым «ходом» (пиксель-арт-подобные позы),
 * морганием, покачиванием и открытием рта при речи.
 */
export default function Vanya({
  mood = "idle",
  size = 140,
  speech = null,
  onDismiss,
  className = "",
  flip = false,
}: VanyaProps) {
  const [frame, setFrame] = useState(0);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setFrame((f) => (f + 1) % 4), 380);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      setBlink(true);
      setTimeout(() => {
        if (alive) setBlink(false);
      }, 140);
      setTimeout(loop, 2600 + Math.random() * 2400);
    };
    const t = setTimeout(loop, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);

  const bob = mood === "happy" ? [0, -6, 0, -3][frame] : mood === "talk" ? [0, -1, 1, 0][frame] : [0, 1, 0, -1][frame];
  const armSwing = mood === "talk" ? [-8, 4, 12, 4][frame] : mood === "happy" ? [-20, 10, -20, 10][frame] : [0, 2, 0, -2][frame];
  const mouthOpen = mood === "talk" ? [6, 2, 7, 3][frame] : mood === "happy" ? 7 : 3;
  const eyeY = blink ? 47 : 44;
  const eyeH = blink ? 2 : 8;

  return (
    <div className={`pointer-events-none flex flex-col items-center ${className}`}>
      {speech && (
        <div className="pointer-events-auto mb-2 max-w-[280px] rounded-2xl rounded-bl-sm border-2 border-[#2c4a6b] bg-[#fdf7ea] px-3 py-2 text-[12px] leading-snug text-[#1d3557] shadow-[0_4px_0_rgba(0,0,0,0.25)]">
          {speech}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="mt-1 block text-[10px] font-semibold text-[#e07a2f] underline"
            >
              Понятно
            </button>
          )}
        </div>
      )}

      <svg
        width={size}
        height={size * 1.45}
        viewBox="0 0 100 145"
        role="img"
        aria-label="Ваня, юный космонавт"
        style={{ transform: flip ? "scaleX(-1)" : undefined, overflow: "visible" }}
      >
        <ellipse cx="50" cy="140" rx="26" ry="4" fill="rgba(0,0,0,0.35)" />

        <g style={{ transform: `translateY(${bob}px)`, transition: "transform 120ms steps(2)" }}>
          {/* ранец скафандра */}
          <rect x="30" y="62" width="40" height="34" rx="12" fill="#d97b3a" stroke="#1d3557" strokeWidth="3" />

          {/* ноги */}
          <rect x="36" y="106" width="11" height="26" rx="5" fill="#f2f0ea" stroke="#1d3557" strokeWidth="3" />
          <rect x="53" y="106" width="11" height="26" rx="5" fill="#f2f0ea" stroke="#1d3557" strokeWidth="3" />
          <rect x="32" y="127" width="16" height="9" rx="4" fill="#e07a2f" stroke="#1d3557" strokeWidth="3" />
          <rect x="52" y="127" width="16" height="9" rx="4" fill="#e07a2f" stroke="#1d3557" strokeWidth="3" />

          {/* руки */}
          <g style={{ transform: `rotate(${armSwing}deg)`, transformOrigin: "32px 72px" }}>
            <rect x="20" y="70" width="11" height="30" rx="5" fill="#f2f0ea" stroke="#1d3557" strokeWidth="3" />
            <circle cx="25" cy="102" r="6.5" fill="#e07a2f" stroke="#1d3557" strokeWidth="3" />
          </g>
          <g style={{ transform: `rotate(${-armSwing}deg)`, transformOrigin: "68px 72px" }}>
            <rect x="69" y="70" width="11" height="30" rx="5" fill="#f2f0ea" stroke="#1d3557" strokeWidth="3" />
            <circle cx="75" cy="102" r="6.5" fill="#e07a2f" stroke="#1d3557" strokeWidth="3" />
          </g>

          {/* туловище */}
          <rect x="31" y="58" width="38" height="50" rx="14" fill="#f2f0ea" stroke="#1d3557" strokeWidth="3" />
          <rect x="42" y="74" width="16" height="12" rx="3" fill="#3aa0d8" stroke="#1d3557" strokeWidth="2.5" />
          <circle cx="46" cy="80" r="1.8" fill="#7fd0ff" />
          <circle cx="54" cy="80" r="1.8" fill="#7fd0ff" />

          {/* шлем */}
          <circle cx="50" cy="36" r="25" fill="#ffffff" stroke="#1d3557" strokeWidth="3.5" />
          <circle cx="50" cy="38" r="19" fill="#bfe3f7" stroke="#1d3557" strokeWidth="3" />
          <path d="M37 30 Q44 22 56 25" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />

          {/* лицо */}
          <ellipse cx="50" cy="40" rx="13" ry="12" fill="#ffd7b3" />
          <rect x="43.5" y={eyeY} width="5" height={eyeH} rx="2.5" fill="#1d3557" />
          <rect x="52" y={eyeY} width="5" height={eyeH} rx="2.5" fill="#1d3557" />
          <ellipse cx="44" cy="49" rx="2.6" ry="1.8" fill="#f08a7a" opacity="0.65" />
          <ellipse cx="56" cy="49" rx="2.6" ry="1.8" fill="#f08a7a" opacity="0.65" />
          <path
            d={`M45 52 Q50 ${52 + mouthOpen} 55 52`}
            stroke="#1d3557"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
    </div>
  );
}
