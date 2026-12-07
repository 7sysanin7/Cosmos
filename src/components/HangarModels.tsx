interface ModelProps {
  className?: string;
}

/*
  Общие плоскости и металлы для моделей ангара.
  Каждый id уникален внутри отдельной SVG, поэтому градиенты
  объявляются локально в компоненте модели.
*/
function MetalDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-hull`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="26%" stopColor="#dbe4ef" />
        <stop offset="62%" stopColor="#a9b8ca" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="45%" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="100%" stopColor="#0b1a2b" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4d7fd1" />
        <stop offset="45%" stopColor="#1e3a8a" />
        <stop offset="100%" stopColor="#16265c" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="45%" stopColor="#f0b429" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.85" />
        <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-earth`} cx="0.42" cy="0.28" r="0.9">
        <stop offset="0%" stopColor="#5ba7e8" />
        <stop offset="48%" stopColor="#1d5fa8" />
        <stop offset="100%" stopColor="#0a2murky" />
        <stop offset="100%" stopColor="#0a2340" />
      </radialGradient>
      {/*
        Солнечная панель: голубая сетка ячеек. Узор рисуется один раз
        и повторяется на всех панелях станции.
      */}
      <pattern id={`${id}-cells`} width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill={`url(#${id}-panel)`} />
        <path d="M0 0H10M0 5H10M0 10H10M0 0V10M5 0V10M10 0V10" stroke="#8fb4f0" strokeWidth="0.45" opacity="0.6" />
      </pattern>
    </defs>
  );
}

/** МКС: ферма, восемь крыльев, модули России, Европы, Японии и Канадарм. */
export function IssModel({ className }: ModelProps) {
  const id = "iss";
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="МКС">
      <MetalDefs id={id} />

      {/* Земля снизу: тонкая дуга горизонта */}
      <circle cx="260" cy="470" r="250" fill={`url(#${id}-earth)`} opacity="0.5" />
      <path d="M8 292 Q140 246 268 274 T512 258" fill="none" stroke="#67e8f9" strokeWidth="1.4" opacity="0.55" />
      <path d="M40 300 Q160 258 300 284 T512 268" fill="none" stroke="#38bdf8" strokeWidth="0.8" opacity="0.22" />

      {/* тень крыльев на Земле — усиливает ощущение высоты */}
      <ellipse cx="260" cy="300" rx="170" ry="12" fill="#0b1a2b" opacity="0.18" />

      {/* основная ферма */}
      <rect x="30" y="150" width="460" height="9" rx="4" fill="#b7c3d4" stroke="#5b6b7f" strokeWidth="1" />
      <rect x="30" y="150" width="460" height="3" rx="1.5" fill="#f1f5f9" opacity="0.8" />
      {Array.from({ length: 23 }).map((_, i) => (
        <line key={i} x1={40 + i * 20} y1="150" x2={52 + i * 20} y2="159" stroke="#5b6b7f" strokeWidth="0.9" opacity="0.7" />
      ))}

      {/* солнечные крылья: четыре пары, перспективное сужение */}
      {[
        { x: 42, w: 86, op: 1 },
        { x: 132, w: 80, op: 0.92 },
        { x: 308, w: 80, op: 0.92 },
        { x: 392, w: 86, op: 1 },
      ].map((p, i) => (
        <g key={i} opacity={p.op}>
          <path d={`M${p.x} 92 h${p.w} l-6 14 h${-(p.w - 12)} z`} fill={`url(#${id}-cells)`} stroke="#0f2140" strokeWidth="1.2" />
          <path d={`M${p.x} 150 h${p.w} l6 14 h${-(p.w + 12)} z`} fill={`url(#${id}-cells)`} stroke="#0f2140" strokeWidth="1.2" />
          {/* мачта, соединяющая панель с фермой */}
          <line x1={p.x + p.w / 2} y1="106" x2={p.x + p.w / 2} y2="150" stroke="#9fb0c4" strokeWidth="2.2" />
          <line x1={p.x + p.w / 2} y1="150" x2={p.x + p.w / 2} y2="164" stroke="#9fb0c4" strokeWidth="2.2" />
          {/* блик на панели */}
          <path d={`M${p.x + 6} 92 L${p.x + 30} 92 L${p.x + 12} 106 L${p.x} 106 Z`} fill="#ffffff" opacity="0.16" />
        </g>
      ))}

      {/* центральный модуль-узел (США) */}
      <g>
        <ellipse cx="260" cy="154" rx="62" ry="17" fill={`url(#${id}-shade)`} />
        <rect x="204" y="132" width="112" height="44" rx="18" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.4" />
        <rect x="204" y="132" width="112" height="14" rx="7" fill="#ffffff" opacity="0.45" />
        {[224, 244, 264, 284].map((x) => (
          <line key={x} x1={x} y1="134" x2={x} y2="174" stroke="#7d8ea3" strokeWidth="0.9" opacity="0.65" />
        ))}
        <circle cx="260" cy="154" r="7.5" fill="#38bdf8" stroke="#0b2740" strokeWidth="1.2" />
        <circle cx="257.5" cy="151.5" r="2.4" fill="#e0f7ff" opacity="0.85" />
      </g>

      {/* российский сегмент: два модуля справа-снизу */}
      <g>
        <rect x="232" y="176" width="20" height="34" rx="7" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <rect x="268" y="176" width="20" height="34" rx="7" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <circle cx="242" cy="214" r="11" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <circle cx="278" cy="214" r="11" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <rect x="236" y="222" width="48" height="18" rx="6" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <rect x="240" y="226" width="40" height="4" rx="2" fill="#ffffff" opacity="0.35" />
      </g>

      {/* японский модуль «Кибо» и европейский «Коламбус» слева */}
      <g>
        <rect x="160" y="128" width="40" height="26" rx="8" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <rect x="164" y="132" width="32" height="5" rx="2.5" fill="#ffffff" opacity="0.4" />
        <rect x="112" y="163" width="44" height="22" rx="7" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.2" />
        <rect x="116" y="167" width="36" height="4" rx="2" fill="#ffffff" opacity="0.35" />
      </g>

      {/* Канадарм: рука-манипулятор */}
      <g stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M318 152 L352 126 L392 142" />
        <path d="M392 142 L418 118" strokeWidth="4" />
      </g>
      <circle cx="352" cy="126" r="6" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
      <circle cx="392" cy="142" r="5" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
      <circle cx="418" cy="118" r="3.6" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />

      {/* солнечные батареи российского сегмента — вертикальные */}
      <rect x="196" y="196" width="12" height="46" rx="2" fill={`url(#${id}-cells)`} stroke="#0f2140" strokeWidth="1" />
      <rect x="312" y="196" width="12" height="46" rx="2" fill={`url(#${id}-cells)`} stroke="#0f2140" strokeWidth="1" />

      {/* подпись объекта */}
      <text x="260" y="42" textAnchor="middle" fill="#e2f2ff" fontSize="15" fontWeight="700" letterSpacing="1.5">
        МКС
      </text>
      <text x="260" y="60" textAnchor="middle" fill="#93c5fd" fontSize="10">
        орбита 420 км · 90 минут на виток
      </text>
      <line x1="260" y1="68" x2="260" y2="96" stroke="#7dd3fc" strokeWidth="1" strokeDasharray="3 4" opacity="0.5" />
    </svg>
  );
}

/** Спейс Шаттл в полёте: корпус с плитками, крылья, хвостовое оперение. */
export function ShuttleModel({ className }: ModelProps) {
  const id = "shuttle";
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="Спейс Шаттл">
      <MetalDefs id={id} />

      <circle cx="300" cy="470" r="240" fill={`url(#${id}-earth)`} opacity="0.45" />
      <path d="M20 288 Q170 250 320 276 T510 262" fill="none" stroke="#67e8f9" strokeWidth="1.3" opacity="0.45" />

      {/* хвостовая струя двигателей */}
      <ellipse cx="152" cy="166" rx="46" ry="22" fill={`url(#${id}-glow)`} />
      <path d="M150 156 Q112 160 86 168 Q112 176 150 176 Z" fill="#fde68a" opacity="0.75" />
      <path d="M150 160 Q122 164 104 168 Q122 172 150 172 Z" fill="#fff7d6" opacity="0.9" />

      {/* вертикальный стабилизатор */}
      <path d="M300 108 L372 66 L392 70 L372 128 Z" fill={`url(#${id}-hull)`} stroke="#4b5c70" strokeWidth="1.4" />
      <path d="M306 106 L366 72 L374 74 L358 118 Z" fill="#ffffff" opacity="0.2" />

      {/* нижнее крыло (дальнее) */}
      <path d="M300 168 L214 232 L330 214 L392 176 Z" fill={`url(#${id}-hull)`} stroke="#4b5c70" strokeWidth="1.2" opacity="0.85" />

      {/* фюзеляж: нос, кабина, грузовой отсек */}
      <path
        d="M150 150
           C176 132 214 126 266 128
           L372 138
           C392 141 396 172 374 178
           L266 190
           C214 194 176 188 150 172
           Z"
        fill={`url(#${id}-hull)`}
        stroke="#4b5c70"
        strokeWidth="1.6"
      />
      {/* белая верхняя панель и тёмное днище */}
      <path d="M152 148 C184 132 226 127 274 129 L372 138 C388 141 392 158 386 164 L274 152 C226 148 184 150 152 160 Z" fill="#f8fafc" opacity="0.85" />
      <path d="M156 172 C186 186 228 189 272 187 L370 176 C384 173 386 168 380 166 L272 176 C228 180 186 174 158 160 Z" fill="#1f2937" opacity="0.55" />

      {/* кабина: тёмное остекление */}
      <path d="M206 133 C222 128 244 127 258 129 L258 148 C242 147 224 148 212 151 Z" fill="#0f2740" stroke="#1e3a5f" strokeWidth="1" />
      <path d="M212 134 C224 131 240 130 252 131 L250 139 C238 138 224 139 216 141 Z" fill="#5eead4" opacity="0.35" />

      {/* теплозащитные плитки на носу */}
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={158 + i * 5} y1={152 - i * 1.4} x2={156 + i * 5} y2={170 - i * 1.4} stroke="#94a3b8" strokeWidth="0.6" opacity="0.55" />
      ))}

      {/* грузовой отсек: створки */}
      <path d="M268 130 L370 140" stroke="#8fa2b6" strokeWidth="1.2" />
      <path d="M266 188 L372 177" stroke="#8fa2b6" strokeWidth="1.2" />

      {/* двигатели и сопла */}
      <rect x="374" y="140" width="16" height="34" rx="5" fill="#334155" stroke="#1e293b" strokeWidth="1" />
      {[147, 158, 169].map((y) => (
        <ellipse key={y} cx="392" cy={y} rx="5" ry="4" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
      ))}

      {/* ближнее крыло */}
      <path d="M300 178 L232 250 L372 214 L400 182 Z" fill={`url(#${id}-hull)`} stroke="#4b5c70" strokeWidth="1.5" />
      <path d="M306 182 L252 234 L356 208 L382 186 Z" fill="#ffffff" opacity="0.22" />
      <path d="M300 178 L232 250" stroke="#0f172a" strokeWidth="2.2" opacity="0.5" />

      {/* подпись */}
      <text x="266" y="36" textAnchor="middle" fill="#e2f2ff" fontSize="15" fontWeight="700" letterSpacing="1.2">
        SPACE SHUTTLE
      </text>
      <text x="266" y="54" textAnchor="middle" fill="#93c5fd" fontSize="10">
        взлетал как ракета, садился как планер
      </text>
    </svg>
  );
}

/** Ракета «Союз»: ступени, боковые блоки, спасательная капсула. */
export function SoyuzModel({ className }: ModelProps) {
  const id = "soyuz";
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="Ракета Союз">
      <MetalDefs id={id} />

      {/* стартовая площадка и дым */}
      <ellipse cx="260" cy="292" rx="150" ry="18" fill="#1e293b" opacity="0.55" />
      <ellipse cx="260" cy="288" rx="120" ry="14" fill="#94a3b8" opacity="0.16" />
      <ellipse cx="214" cy="276" rx="54" ry="20" fill="#cbd5e1" opacity="0.14" />
      <ellipse cx="308" cy="278" rx="50" ry="18" fill="#cbd5e1" opacity="0.12" />

      {/* пламя из сопел */}
      <ellipse cx="260" cy="266" rx="46" ry="26" fill={`url(#${id}-glow)`} />
      <path d="M238 240 Q244 282 260 306 Q276 282 282 240 Z" fill="#fbbf24" opacity="0.85" />
      <path d="M246 240 Q250 272 260 292 Q270 272 274 240 Z" fill="#fff7d6" opacity="0.95" />

      {/* боковые блоки первой ступени */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path
            d={`M${260 + s * 26} 132
                L${260 + s * 44} 176
                L${260 + s * 44} 236
                L${260 + s * 26} 240 Z`}
            fill={`url(#${id}-hull)`}
            stroke="#5b6b7f"
            strokeWidth="1.3"
          />
          <path
            d={`M${260 + s * 26} 132 L${260 + s * 44} 176 L${260 + s * 34} 176 L${260 + s * 20} 140 Z`}
            fill="#ffffff"
            opacity="0.32"
          />
          <ellipse cx={260 + s * 35} cy="240" rx="9" ry="4" fill="#0f172a" stroke="#475569" strokeWidth="0.9" />
          <line x1={260 + s * 30} y1="176" x2={260 + s * 42} y2="176" stroke="#8fa2b6" strokeWidth="0.8" />
          <line x1={260 + s * 30} y1="206" x2={260 + s * 43} y2="206" stroke="#8fa2b6" strokeWidth="0.8" />
        </g>
      ))}

      {/* центральный блок */}
      <path d="M244 96 L276 96 L284 236 L236 236 Z" fill={`url(#${id}-hull)`} stroke="#5b6b7f" strokeWidth="1.5" />
      <path d="M250 96 L262 96 L266 236 L252 236 Z" fill="#f8fafc" opacity="0.55" />
      {/* полоса «Роскосмоса» */}
      <rect x="238" y="188" width="44" height="10" fill={`url(#${id}-gold)`} opacity="0.85" />
      {/* обтекатель и спасательная капсула */}
      <path d="M260 30 C274 46 282 70 282 96 L238 96 C238 70 246 46 260 30 Z" fill={`url(#${id}-hull)`} stroke="#5b6b7f" strokeWidth="1.4" />
      <path d="M260 36 C270 50 276 72 276 92 L262 92 C264 70 262 50 260 36 Z" fill="#ffffff" opacity="0.3" />
      <path d="M252 74 L268 74 L268 96 L252 96 Z" fill="#e11d48" opacity="0.55" />
      {/* иллюминатор спускаемого аппарата */}
      <circle cx="260" cy="86" r="5" fill="#38bdf8" stroke="#0f2743" strokeWidth="1.2" />

      {/* решётчатые стабилизаторы внизу */}
      <path d="M236 214 L206 246 L236 242 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
      <path d="M284 214 L314 246 L284 242 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1" />

      {/* подпись */}
      <text x="260" y="20" textAnchor="middle" fill="#fee2e2" fontSize="15" fontWeight="700" letterSpacing="1.4">
        СОЮЗ-2
      </text>
      {/* выноска ступеней */}
      <line x1="330" y1="176" x2="386" y2="158" stroke="rgba(203,213,225,0.55)" strokeWidth="1" />
      <text x="390" y="161" fill="rgba(226,232,240,0.85)" fontSize="9">
        1-я ступень
      </text>
      <line x1="330" y1="206" x2="386" y2="196" stroke="rgba(203,213,225,0.55)" strokeWidth="1" />
      <text x="390" y="199" fill="rgba(226,232,240,0.85)" fontSize="9">
        керосин + кислород
      </text>
      <line x1="286" y1="112" x2="386" y2="120" stroke="rgba(203,213,225,0.55)" strokeWidth="1" />
      <text x="390" y="123" fill="rgba(226,232,240,0.85)" fontSize="9">
        спасательная капсула
      </text>
    </svg>
  );
}

/** Спутник-1: сфера с антеннами над планетой. */
export function SputnikModel({ className }: ModelProps) {
  const id = "sputnik";
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="Спутник-1">
      <MetalDefs id={id} />

      <circle cx="260" cy="480" r="270" fill={`url(#${id}-earth)`} opacity="0.5" />
      <path d="M4 296 Q140 250 272 278 T516 262" fill="none" stroke="#67e8f9" strokeWidth="1.4" opacity="0.5" />

      {/* радиоволны — «бип-бип» */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} opacity={0.5 - i * 0.1}>
          <circle cx="260" cy="156" r={92 + i * 30} fill="none" stroke="#fde68a" strokeWidth="1" strokeDasharray="4 9" />
        </g>
      ))}

      {/* антенны: четыре «уса» позади сферы */}
      <g stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round">
        <line x1="204" y1="132" x2="128" y2="76" />
        <line x1="200" y1="164" x2="120" y2="150" />
        <line x1="204" y1="188" x2="136" y2="238" />
      </g>
      <g stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" opacity="0.65">
        <line x1="316" y1="132" x2="392" y2="76" />
        <line x1="320" y1="164" x2="400" y2="150" />
        <line x1="316" y1="188" x2="384" y2="238" />
      </g>

      {/* сфера с полированным металлом */}
      <circle cx="260" cy="160" r="62" fill={`url(#${id}-hull)`} stroke="#4b5c70" strokeWidth="1.8" />
      <ellipse cx="260" cy="160" rx="62" ry="62" fill={`url(#${id}-shade)`} opacity="0.55" />
      {/* отражение: светлая полоса и тёмный низ */}
      <path d="M212 128 A62 62 0 0 1 300 122" fill="none" stroke="#ffffff" strokeWidth="7" opacity="0.35" strokeLinecap="round" />
      <ellipse cx="238" cy="132" rx="15" ry="9" fill="#ffffff" opacity="0.45" transform="rotate(-24 238 132)" />
      {/* шов корпуса */}
      <ellipse cx="260" cy="160" rx="62" ry="18" fill="none" stroke="#8798ab" strokeWidth="0.9" opacity="0.7" />

      {/* подпись */}
      <text x="260" y="46" textAnchor="middle" fill="#fef3c7" fontSize="15" fontWeight="700" letterSpacing="1.2">
        СПУТНИК-1
      </text>
      <text x="260" y="66" textAnchor="middle" fill="#fcd34d" fontSize="10">
        4 октября 1957 · «бип-бип»
      </text>
    </svg>
  );
}

/** Скафандр для выхода в открытый космос: шлем с золотым забралом, рюкзак. */
export function SuitModel({ className }: ModelProps) {
  const id = "suit";
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="Скафандр">
      <MetalDefs id={id} />

      {/* звёздный фон вокруг фигуры */}
      {Array.from({ length: 26 }).map((_, i) => (
        <circle
          key={i}
          cx={(i * 71) % 520}
          cy={(i * 43) % 320}
          r={i % 5 === 0 ? 1.4 : 0.8}
          fill="#fff"
          opacity={0.14 + ((i * 17) % 40) / 100}
        />
      ))}

      {/* страховочный трос */}
      <path d="M336 132 C392 120 430 168 452 208" fill="none" stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
      <circle cx="452" cy="208" r="5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.4" />

      {/* рюкзак жизнеобеспечения */}
      <rect x="196" y="86" width="56" height="112" rx="12" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.6" />
      <rect x="204" y="96" width="40" height="12" rx="4" fill="#ffffff" opacity="0.45" />
      <rect x="204" y="116" width="40" height="9" rx="3" fill="#94a3b8" opacity="0.55" />
      <rect x="204" y="132" width="40" height="9" rx="3" fill="#94a3b8" opacity="0.55" />
      <circle cx="212" cy="172" r="6" fill="#34d399" opacity="0.85" />

      {/* ноги */}
      <path d="M238 176 L232 258 L244 258 L250 178 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.4" />
      <path d="M272 176 L278 258 L290 258 L284 178 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.4" />
      {/* шарниры коленей */}
      <circle cx="239" cy="214" r="7" fill="none" stroke="#93a4b8" strokeWidth="2" strokeDasharray="2 2" />
      <circle cx="281" cy="214" r="7" fill="none" stroke="#93a4b8" strokeWidth="2" strokeDasharray="2 2" />
      {/* ботинки */}
      <path d="M228 256 L246 256 L250 274 L224 274 Z" fill="#4b5c70" stroke="#2f3d4f" strokeWidth="1.2" />
      <path d="M274 256 L292 256 L296 274 L270 274 Z" fill="#4b5c70" stroke="#2f3d4f" strokeWidth="1.2" />
      <line x1="226" y1="270" x2="250" y2="270" stroke="#1f2937" strokeWidth="2" />
      <line x1="272" y1="270" x2="296" y2="270" stroke="#1f2937" strokeWidth="2" />

      {/* торс */}
      <path d="M212 92 Q260 82 308 92 L316 168 Q260 184 204 168 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.8" />
      <path d="M212 92 Q260 82 308 92 L310 112 Q260 102 210 112 Z" fill="#ffffff" opacity="0.5" />
      {/* пульт на груди */}
      <rect x="238" y="132" width="44" height="28" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="249" cy="142" r="3" fill="#34d399" />
      <circle cx="260" cy="142" r="3" fill="#fbbf24" />
      <circle cx="271" cy="142" r="3" fill="#60a5fa" />
      <rect x="246" y="150" width="28" height="6" rx="2" fill="#0f172a" />

      {/* руки со шлангами */}
      <path d="M212 100 L186 138 L176 190 L196 194 L206 142 L222 108 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.4" />
      <path d="M308 100 L334 138 L344 190 L324 194 L314 142 L298 108 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.4" />
      <circle cx="186" cy="140" r="8" fill="none" stroke="#93a4b8" strokeWidth="2" strokeDasharray="2 2" />
      <circle cx="334" cy="140" r="8" fill="none" stroke="#93a4b8" strokeWidth="2" strokeDasharray="2 2" />
      {/* перчатки */}
      <path d="M172 188 q10 -4 22 0 l2 20 q-13 7 -26 1 z" fill="#dfe7f2" stroke="#64748b" strokeWidth="1.3" />
      <path d="M326 188 q10 -4 22 0 l2 21 q-13 6 -26 -1 z" fill="#dfe7f2" stroke="#64748b" strokeWidth="1.3" />

      {/* кольцо шлема и шлем */}
      <ellipse cx="260" cy="92" rx="40" ry="12" fill="#94a3b8" stroke="#54677d" strokeWidth="1.4" />
      <path d="M220 88 C220 52 234 30 260 30 C286 30 300 52 300 88 Z" fill={`url(#${id}-hull)`} stroke="#54677d" strokeWidth="1.8" />
      {/* золотое забрало */}
      <path d="M228 84 C230 56 242 40 260 40 C278 40 290 56 292 84 Z" fill={`url(#${id}-gold)`} stroke="#92400e" strokeWidth="1.4" />
      <path d="M234 82 C236 60 246 47 259 46 C252 56 246 68 244 82 Z" fill="#fffbe8" opacity="0.7" />
      {/* отражение в забрале */}
      <ellipse cx="250" cy="62" rx="8" ry="5" fill="#ffffff" opacity="0.5" transform="rotate(-28 250 62)" />
      {/* обод и фонарь */}
      <path d="M252 34 h16 v7 h-16 Z" fill="#e2e8f0" stroke="#54677d" strokeWidth="1" />
    </svg>
  );
}
