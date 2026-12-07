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
        <defs>
          {/* материал скафандра: мягкий блик слева, тень справа */}
          <linearGradient id="suitGrad" x1="0.2" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#eef2f6" />
            <stop offset="100%" stopColor="#b9c6d3" />
          </linearGradient>
          <linearGradient id="suitShade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.0" />
            <stop offset="70%" stopColor="#7d8fa3" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#4a5b6d" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="packGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f2f5f8" />
            <stop offset="100%" stopColor="#9aa9ba" />
          </linearGradient>
          <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9a52" />
            <stop offset="55%" stopColor="#e07a2f" />
            <stop offset="100%" stopColor="#a4501a" />
          </linearGradient>
          {/* стекло шлема: полупрозрачное, с отражением неба */}
          <radialGradient id="visorGrad" cx="0.38" cy="0.3" r="0.85">
            <stop offset="0%" stopColor="#d9f2ff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#8ec7e8" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#3a6c8f" stopOpacity="0.88" />
          </radialGradient>
          <linearGradient id="visorGlare" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="skinGrad" x1="0.2" y1="0.1" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ffe0c4" />
            <stop offset="65%" stopColor="#f3c39a" />
            <stop offset="100%" stopColor="#d99e73" />
          </linearGradient>
          <linearGradient id="helmetShell" x1="0.15" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e3eaf1" />
            <stop offset="100%" stopColor="#a9b8c7" />
          </linearGradient>
          <radialGradient id="contactShadow">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="50" cy="141" rx="28" ry="5.5" fill="url(#contactShadow)" />

        <g style={{ transform: `translateY(${bob}px)`, transition: "transform 120ms steps(2)" }}>
          {/* ранец системы жизнеобеспечения */}
          <rect x="28" y="58" width="44" height="40" rx="9" fill="url(#packGrad)" stroke="#6b7d90" strokeWidth="1.6" />
          <rect x="32" y="62" width="36" height="6" rx="3" fill="#8d9dad" opacity="0.7" />
          <rect x="33" y="84" width="12" height="9" rx="2" fill="#5b7c93" opacity="0.8" />
          <rect x="55" y="84" width="12" height="9" rx="2" fill="#5b7c93" opacity="0.8" />

          {/* ноги: мягкие штанины с коленом */}
          <path d="M37 104 Q36 118 37 128 L46 128 Q46 116 46 104 Z" fill="url(#suitGrad)" stroke="#8496a8" strokeWidth="1.5" />
          <path d="M54 104 Q54 116 54 128 L63 128 Q64 118 63 104 Z" fill="url(#suitGrad)" stroke="#8496a8" strokeWidth="1.5" />
          <path d="M46 104 Q46 116 46 128 L54 128 Q54 116 54 104 Z" fill="#8d9dad" opacity="0.28" />
          {/* ботинки */}
          <path d="M35 127 Q35 123 39 123 L46 123 L46 132 Q46 135 43 135 L37 135 Q34 135 34 132 Z" fill="url(#gloveGrad)" stroke="#7d3d12" strokeWidth="1.4" />
          <path d="M54 123 L61 123 Q65 123 65 127 L65 132 Q65 135 62 135 L56 135 Q54 135 54 132 Z" fill="url(#gloveGrad)" stroke="#7d3d12" strokeWidth="1.4" />

          {/* руки */}
          <g style={{ transform: `rotate(${armSwing}deg)`, transformOrigin: "33px 70px" }}>
            <path d="M28 66 Q23 76 23 88 L32 90 Q33 78 36 69 Z" fill="url(#suitGrad)" stroke="#8496a8" strokeWidth="1.5" />
            <path d="M23 88 Q23 92 26 93 L31 94 Q33 91 32 88 Z" fill="#c3cfda" />
            <circle cx="27" cy="99" r="7" fill="url(#gloveGrad)" stroke="#7d3d12" strokeWidth="1.4" />
            <ellipse cx="25" cy="96.5" rx="2.2" ry="1.6" fill="#ffffff" opacity="0.35" />
          </g>
          <g style={{ transform: `rotate(${-armSwing}deg)`, transformOrigin: "67px 70px" }}>
            <path d="M72 66 Q77 76 77 88 L68 90 Q67 78 64 69 Z" fill="url(#suitGrad)" stroke="#8496a8" strokeWidth="1.5" />
            <path d="M77 88 Q77 92 74 93 L69 94 Q67 91 68 88 Z" fill="#c3cfda" />
            <circle cx="73" cy="99" r="7" fill="url(#gloveGrad)" stroke="#7d3d12" strokeWidth="1.4" />
            <ellipse cx="71" cy="96.5" rx="2.2" ry="1.6" fill="#ffffff" opacity="0.35" />
          </g>

          {/* торс скафандра: объёмный, с боковой тенью */}
          <path
            d="M33 56 Q50 50 67 56 L70 84 Q70 104 50 104 Q30 104 30 84 Z"
            fill="url(#suitGrad)"
            stroke="#8496a8"
            strokeWidth="1.6"
          />
          <path
            d="M33 56 Q50 50 67 56 L70 84 Q70 104 50 104 Q30 104 30 84 Z"
            fill="url(#suitShade)"
          />
          {/* грудная панель управления */}
          <rect x="40" y="72" width="20" height="15" rx="3" fill="#3d5470" stroke="#26374a" strokeWidth="1.4" />
          <rect x="42.5" y="74.5" width="15" height="7" rx="1.5" fill="#6fd3ff" opacity="0.85" />
          <circle cx="45" cy="83.5" r="1.6" fill="#7ef0b0" />
          <circle cx="50" cy="83.5" r="1.6" fill="#ffd166" />
          <circle cx="55" cy="83.5" r="1.6" fill="#ff8fa3" />
          {/* шланг жизнеобеспечения */}
          <path d="M66 78 Q74 70 76 62" stroke="#8d9dad" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M34 78 Q26 70 24 62" stroke="#8d9dad" strokeWidth="3.4" fill="none" strokeLinecap="round" />

          {/* воротник-кольцо шлема */}
          <ellipse cx="50" cy="56" rx="17" ry="6" fill="#c3cfda" stroke="#7d8fa3" strokeWidth="1.4" />

          {/* шлем: объёмный купол */}
          <circle cx="50" cy="35" r="24" fill="url(#helmetShell)" stroke="#7d8fa3" strokeWidth="1.8" />
          <circle cx="50" cy="36" r="19.5" fill="#1b2a3a" opacity="0.9" />
          <circle cx="50" cy="36" r="19.5" fill="url(#visorGrad)" />

          {/* лицо за стеклом */}
          <ellipse cx="50" cy="39" rx="12.5" ry="11.5" fill="url(#skinGrad)" />
          {/* волосы */}
          <path d="M38 34 Q41 27 50 27 Q59 27 62 34 Q57 31 50 31 Q43 31 38 34 Z" fill="#5a3a24" />
          {/* глаза */}
          <ellipse cx="45" cy={eyeY + 1} rx="2.6" ry={eyeH / 2} fill="#2b3a4a" />
          <ellipse cx="55" cy={eyeY + 1} rx="2.6" ry={eyeH / 2} fill="#2b3a4a" />
          {!blink && (
            <>
              <circle cx="45.6" cy={eyeY} r="0.9" fill="#ffffff" opacity="0.85" />
              <circle cx="55.6" cy={eyeY} r="0.9" fill="#ffffff" opacity="0.85" />
            </>
          )}
          {/* нос и румянец */}
          <path d="M50 43 Q52 45 50 46.5" stroke="#d99e73" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <ellipse cx="42" cy="47" rx="3" ry="2" fill="#f08a7a" opacity="0.35" />
          <ellipse cx="58" cy="47" rx="3" ry="2" fill="#f08a7a" opacity="0.35" />
          {/* рот */}
          <path
            d={`M46 50 Q50 ${50 + mouthOpen * 0.75} 54 50`}
            stroke="#8a4a3a"
            strokeWidth="1.7"
            strokeLinecap="round"
            fill={mouthOpen > 4 ? "#b1584a" : "none"}
          />

          {/* блик на стекле шлема — главный признак «стекла» */}
          <path d="M36 28 Q42 20 54 20" stroke="url(#visorGlare)" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M34 40 Q35 32 39 27" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.55" />
          <circle cx="62" cy="26" r="2.2" fill="#ffffff" opacity="0.5" />
        </g>
      </svg>
    </div>
  );
}
