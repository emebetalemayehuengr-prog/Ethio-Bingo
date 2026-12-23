import React from "react";

type ArtworkProps = {
  className?: string;
};

export function CrashArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cr-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f1b33" />
          <stop offset="55%" stopColor="#1b1430" />
          <stop offset="100%" stopColor="#2a1126" />
        </linearGradient>
        <radialGradient id="cr-glow" cx="72%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#0f1b33" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cr-curve" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fb7185" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="cr-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cr-plane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff4d5a" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#cr-bg)" />
      <rect width="320" height="200" fill="url(#cr-glow)" />
      {/* Subtle stars */}
      <circle cx="38" cy="34" r="1.4" fill="#e2e8f0" opacity="0.6" />
      <circle cx="94" cy="22" r="1.1" fill="#e2e8f0" opacity="0.45" />
      <circle cx="242" cy="32" r="1.5" fill="#fde68a" opacity="0.65" />
      <circle cx="282" cy="64" r="1.2" fill="#e2e8f0" opacity="0.45" />
      <circle cx="152" cy="18" r="1" fill="#e2e8f0" opacity="0.5" />
      {/* Saturn planet */}
      <g transform="translate(64 46)" opacity="0.42">
        <ellipse cx="0" cy="0" rx="22" ry="5" fill="none" stroke="#94a3b8" strokeWidth="1.8" transform="rotate(-14)" />
        <circle cx="0" cy="0" r="10" fill="#334155" />
      </g>
      {/* Rising curve area */}
      <path d="M18 182 Q 130 168 232 92 L 232 182 Z" fill="url(#cr-area)" />
      <path d="M18 182 Q 130 168 232 92" fill="none" stroke="url(#cr-curve)" strokeWidth="5" strokeLinecap="round" />
      <path d="M214 96 L 238 86 L 230 112" fill="none" stroke="#fb7185" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Stylized Aviator prop plane */}
      <g transform="translate(152 86) rotate(-18)">
        <path d="M-84 8 Q -35 0 0 0" stroke="#fb7185" strokeWidth="3" strokeOpacity="0.6" fill="none" strokeLinecap="round" />
        {/* Tail fin */}
        <path d="M-64 -6 L-44 -28 L-34 -8 Z" fill="#dc2626" />
        <path d="M-68 2 L-48 -6 L-48 8 Z" fill="#991b1b" />
        {/* Fuselage */}
        <path d="M-56 0 C -36 -18, 22 -18, 56 -6 C 64 -2, 66 8, 54 12 C 18 22, -32 16, -56 4 Z" fill="url(#cr-plane)" stroke="#fca5a5" strokeWidth="1" strokeOpacity="0.4" />
        {/* Cockpit */}
        <path d="M-10 -12 C 4 -22, 22 -20, 30 -10 L 16 -4 L -10 -5 Z" fill="#38bdf8" opacity="0.82" />
        <path d="M-2 -14 C 6 -19, 16 -18, 22 -11" stroke="#e0f2fe" strokeWidth="1.5" fill="none" opacity="0.8" />
        {/* Wing */}
        <path d="M-22 4 L 22 4 L 4 19 L -36 15 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1" />
        {/* Star */}
        <polygon points="-24,1 -21,6 -16,6 -20,9 -18,14 -24,11 -29,14 -27,9 -31,6 -26,6" fill="#fef3c7" opacity="0.95" />
        {/* Propeller hub + blur */}
        <ellipse cx="64" cy="2" rx="4" ry="26" fill="#e2e8f0" opacity="0.32" />
        <ellipse cx="64" cy="2" rx="2.5" ry="18" fill="#ffffff" opacity="0.48" />
        <circle cx="62" cy="2" r="5" fill="#1f2937" stroke="#f8fafc" strokeWidth="1.2" />
      </g>
      {/* 3.42x highlight */}
      <text
        x="212"
        y="156"
        textAnchor="middle"
        fill="#fb7185"
        fontSize="30"
        fontWeight="900"
        style={{ filter: "drop-shadow(0 2px 10px rgba(244,63,94,0.65))" }}
      >
        3.42x
      </text>
    </svg>
  );
}

export function SlotsArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="sl-bg" cx="50%" cy="48%" r="72%">
          <stop offset="0%" stopColor="#b91c1c" />
          <stop offset="52%" stopColor="#5f0d12" />
          <stop offset="100%" stopColor="#1b0709" />
        </radialGradient>
        <linearGradient id="sl-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="sl-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#dc2626" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#sl-bg)" />
      {/* Flames behind cabinet */}
      <path d="M24 176 Q 48 92 86 112 Q 112 36 160 66 Q 204 28 232 108 Q 272 86 296 176 Z" fill="url(#sl-flame)" opacity="0.45" />
      {/* Gold frame */}
      <rect x="44" y="42" width="194" height="114" rx="16" fill="url(#sl-gold)" />
      <rect x="51" y="49" width="180" height="100" rx="12" fill="#220a0d" stroke="#fde047" strokeWidth="1.5" />
      {/* 3 Reels */}
      {[59, 117, 175].map((x, idx) => (
        <g key={x}>
          <rect x={x} y="57" width="50" height="84" rx="8" fill="#180b12" stroke="#f5b82e" strokeWidth="1" strokeOpacity="0.45" />
          {idx === 1 ? (
            <>
              <rect x={x + 4} y="82" width="42" height="34" rx="6" fill="#7c2d12" stroke="#fde047" strokeWidth="1.5" />
              <text x={x + 25} y="106" textAnchor="middle" fill="#fef08a" fontSize="14" fontWeight="900">
                WILD
              </text>
            </>
          ) : (
            <text x={x + 25} y="114" textAnchor="middle" fill="#ef4444" fontSize="48" fontWeight="900" fontStyle="italic" stroke="#fef08a" strokeWidth="2" style={{ paintOrder: "stroke" }}>
              7
            </text>
          )}
        </g>
      ))}
      {/* Bonus 5x side reel */}
      <rect x="246" y="48" width="42" height="102" rx="10" fill="#450a0a" stroke="url(#sl-gold)" strokeWidth="3" />
      <rect x="251" y="84" width="32" height="28" rx="6" fill="url(#sl-gold)" />
      <text x="267" y="104" textAnchor="middle" fill="#3b0a0a" fontSize="16" fontWeight="900">5×</text>
      <text x="267" y="72" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800" opacity="0.55">4×</text>
      <text x="267" y="132" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800" opacity="0.55">3×</text>
      {/* Top logo badge */}
      <rect x="78" y="16" width="164" height="30" rx="10" fill="#450a0a" stroke="url(#sl-gold)" strokeWidth="2.4" />
      <text x="160" y="36" textAnchor="middle" fill="url(#sl-gold)" fontSize="15" fontWeight="900" fontStyle="italic" letterSpacing="0.8">
        MULTI HOT 5
      </text>
      {/* Glowing payline */}
      <line x1="54" y1="99" x2="228" y2="99" stroke="#facc15" strokeWidth="3" opacity="0.7" />
    </svg>
  );
}

export function RouletteArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="rl-felt" cx="55%" cy="55%" r="80%">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="70%" stopColor="#0f5132" />
          <stop offset="100%" stopColor="#052e16" />
        </radialGradient>
        <radialGradient id="rl-wood" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="70%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </radialGradient>
        <linearGradient id="rl-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#rl-felt)" />
      {/* Table grid lines */}
      <g stroke="#d1fae5" strokeOpacity="0.22" strokeWidth="1.2">
        <line x1="170" y1="196" x2="318" y2="108" />
        <line x1="210" y1="198" x2="320" y2="132" />
        <line x1="120" y1="184" x2="300" y2="78" />
        <line x1="230" y1="100" x2="320" y2="165" />
      </g>
      {/* Roulette wheel angled oval */}
      <g transform="translate(150 96)">
        <ellipse cx="0" cy="14" rx="112" ry="62" fill="#000" opacity="0.4" />
        <ellipse cx="0" cy="0" rx="112" ry="60" fill="url(#rl-wood)" stroke="#d97706" strokeWidth="2.5" />
        <ellipse cx="0" cy="-2" rx="92" ry="48" fill="#1f2937" stroke="#f59e0b" strokeWidth="1.5" />
        {/* Wheel pockets */}
        {Array.from({ length: 18 }).map((_, i) => {
          const a1 = (i * 20 * Math.PI) / 180;
          const a2 = ((i + 1) * 20 * Math.PI) / 180;
          const x1 = Math.cos(a1) * 86;
          const y1 = Math.sin(a1) * 44 - 2;
          const x2 = Math.cos(a2) * 86;
          const y2 = Math.sin(a2) * 44 - 2;
          const x3 = Math.cos(a2) * 56;
          const y3 = Math.sin(a2) * 28 - 2;
          const x4 = Math.cos(a1) * 56;
          const y4 = Math.sin(a1) * 28 - 2;
          const fill = i === 0 ? "#16a34a" : i % 2 === 0 ? "#dc2626" : "#111827";
          return <polygon key={i} points={`${x1},${y1} ${x2},${y2} ${x3},${y3} ${x4},${y4}`} fill={fill} stroke="#d4af37" strokeWidth="0.8" />;
        })}
        <ellipse cx="0" cy="-2" rx="56" ry="28" fill="#3f2718" stroke="#fbbf24" strokeWidth="1.4" />
        {/* Brass turret */}
        <line x1="-26" y1="-4" x2="26" y2="-4" stroke="url(#rl-brass)" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="-22" x2="0" y2="14" stroke="url(#rl-brass)" strokeWidth="5" strokeLinecap="round" />
        <rect x="-5" y="-32" width="10" height="30" rx="4" fill="url(#rl-brass)" />
        <circle cx="0" cy="-32" r="8" fill="url(#rl-brass)" />
        {/* Ball */}
        <circle cx="48" cy="-30" r="4.5" fill="#ffffff" style={{ filter: "drop-shadow(0 0 6px #fff)" }} />
      </g>
      {/* Casino chips */}
      {[
        { x: 46, y: 158, c: "#dc2626" },
        { x: 84, y: 170, c: "#2563eb" },
        { x: 122, y: 174, c: "#111827" },
      ].map((s) => (
        <g key={s.x}>
          {[0, 6, 12, 18].map((dy) => (
            <g key={dy}>
              <ellipse cx={s.x} cy={s.y - dy} rx="18" ry="8" fill={s.c} stroke="#f8fafc" strokeWidth="1.8" strokeDasharray="5 4" />
              <ellipse cx={s.x} cy={s.y - dy} rx="11" ry="4.5" fill="none" stroke="#fde68a" strokeWidth="0.8" opacity="0.7" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export function MinesArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="mn-bg" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#1e294a" />
          <stop offset="100%" stopColor="#0b1222" />
        </radialGradient>
        <linearGradient id="mn-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#mn-bg)" />
      {/* 3x3 glowing grid */}
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => {
          const isCenter = r === 1 && c === 1;
          const x = 94 + c * 46;
          const y = 34 + r * 46;
          return (
            <rect
              key={`${r}-${c}`}
              x={x}
              y={y}
              width="40"
              height="40"
              rx="8"
              fill={isCenter ? "#1e3a5f" : "#152038"}
              stroke={isCenter ? "#fde047" : "#334e7c"}
              strokeWidth={isCenter ? "2.4" : "1.4"}
              opacity={isCenter ? 1 : 0.85}
            />
          );
        }),
      )}
      {/* Glowing Diamond in center */}
      <g transform="translate(160 100)" style={{ filter: "drop-shadow(0 0 12px rgba(56,189,248,0.9))" }}>
        <polygon points="0,-16 14,-4 0,16 -14,-4" fill="url(#mn-gem)" stroke="#e0f2fe" strokeWidth="1" />
        <polygon points="0,-16 6,-4 0,16 -6,-4" fill="#bae6fd" opacity="0.45" />
      </g>
      {/* Neon purple bomb */}
      <g transform="translate(232 134)" style={{ filter: "drop-shadow(0 0 10px rgba(192,132,252,0.85))" }}>
        <circle cx="0" cy="0" r="24" fill="#1e1b4b" stroke="#c084fc" strokeWidth="2.4" />
        <rect x="-6" y="-28" width="12" height="8" rx="2" fill="#312e81" stroke="#c084fc" strokeWidth="1.6" />
        <path d="M0 -28 Q 10 -44 22 -38" fill="none" stroke="#f59e0b" strokeWidth="2.4" />
        <circle cx="23" cy="-38" r="4" fill="#fef08a" />
      </g>
      {/* Neon gold bomb outline left */}
      <g transform="translate(82 78)" opacity="0.72" style={{ filter: "drop-shadow(0 0 8px rgba(251,191,36,0.65))" }}>
        <circle cx="0" cy="0" r="18" fill="none" stroke="#fbbf24" strokeWidth="2" />
        <path d="M0 -18 Q 8 -30 16 -24" fill="none" stroke="#fbbf24" strokeWidth="2" />
        <circle cx="17" cy="-24" r="3" fill="#fef08a" />
      </g>
    </svg>
  );
}

export function DiceArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="dc-bg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#3c265a" />
          <stop offset="58%" stopColor="#1b1b3a" />
          <stop offset="100%" stopColor="#0d1326" />
        </radialGradient>
        <linearGradient id="dc-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#dc-bg)" />
      {/* Sparkles */}
      <g fill="#fef08a" opacity="0.85">
        <path d="M96 58 L98 66 L106 68 L98 70 L96 78 L94 70 L86 68 L94 66 Z" />
        <path d="M206 138 L208 145 L215 147 L208 149 L206 156 L204 149 L197 147 L204 145 Z" />
        <circle cx="192" cy="40" r="2.2" />
        <circle cx="94" cy="148" r="1.8" />
      </g>
      {/* Left die */}
      <g transform="translate(116 112) rotate(-14)" style={{ filter: "drop-shadow(0 0 14px rgba(245,184,46,0.55))" }}>
        <rect x="-34" y="-34" width="68" height="68" rx="14" fill="#2e1f3d" stroke="url(#dc-gold)" strokeWidth="4" />
        {[
          [-16, -16], [16, -16], [0, 0], [-16, 16], [16, 16],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="6.2" fill="url(#dc-gold)" />
        ))}
      </g>
      {/* Right die */}
      <g transform="translate(198 92) rotate(12)" style={{ filter: "drop-shadow(0 0 16px rgba(245,184,46,0.65))" }}>
        <rect x="-32" y="-32" width="64" height="64" rx="13" fill="#291c3a" stroke="url(#dc-gold)" strokeWidth="4" />
        {[
          [-14, -14], [14, -14], [-14, 0], [14, 0], [-14, 14], [14, 14],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="5.6" fill="url(#dc-gold)" />
        ))}
      </g>
    </svg>
  );
}

export function PlinkoArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="pk-bg" cx="50%" cy="48%" r="70%">
          <stop offset="0%" stopColor="#3f1a47" />
          <stop offset="65%" stopColor="#1d1330" />
          <stop offset="100%" stopColor="#0d1324" />
        </radialGradient>
        <linearGradient id="pk-neon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#pk-bg)" />
      {/* Neon triangle frame */}
      <polygon
        points="160,26 254,148 66,148"
        fill="rgba(236,72,153,0.08)"
        stroke="url(#pk-neon)"
        strokeWidth="3.5"
        style={{ filter: "drop-shadow(0 0 10px rgba(244,114,182,0.75))" }}
      />
      {/* Pegs */}
      {[0, 1, 2, 3, 4].map((row) =>
        Array.from({ length: row + 2 }).map((_, col) => {
          const x = 160 + (col - (row + 1) / 2) * 28;
          const y = 54 + row * 20;
          return <circle key={`${row}-${col}`} cx={x} cy={y} r="3.4" fill="#fef08a" opacity="0.95" />;
        }),
      )}
      {/* Ball trails */}
      <path d="M160 22 Q 178 62 150 96" stroke="#fde047" strokeWidth="4" strokeLinecap="round" opacity="0.55" fill="none" />
      <path d="M188 84 Q 204 110 176 132" stroke="#f472b6" strokeWidth="4" strokeLinecap="round" opacity="0.5" fill="none" />
      <circle cx="160" cy="22" r="6.5" fill="#fde047" style={{ filter: "drop-shadow(0 0 8px #fde047)" }} />
      <circle cx="150" cy="96" r="6" fill="#fb923c" />
      <circle cx="192" cy="108" r="6" fill="#f472b6" />
      {/* Multiplier buckets */}
      {[
        { label: "x2", x: 74, c: "#ec4899" },
        { label: "x3", x: 112, c: "#f59e0b" },
        { label: "x5", x: 146, c: "#ef4444" },
        { label: "x1", x: 180, c: "#f59e0b" },
        { label: "x2", x: 214, c: "#ec4899" },
      ].map((b) => (
        <g key={b.x}>
          <rect x={b.x} y="152" width="32" height="22" rx="5" fill={b.c} fillOpacity="0.88" stroke="#fbcfe8" strokeWidth="1" />
          <text x={b.x + 16} y="167" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">
            {b.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function JuicyFruitsArtwork({ className = "w-full h-full" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="jfa-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070d2e" />
          <stop offset="55%" stopColor="#0d1847" />
          <stop offset="100%" stopColor="#080c24" />
        </linearGradient>
        <radialGradient id="jfa-sun" cx="50%" cy="42%" r="45%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#f97316" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#0d1847" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="jfa-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#jfa-sky)" />
      <rect width="320" height="200" fill="url(#jfa-sun)" />
      {/* Starry bokeh */}
      {[[32, 24], [86, 18], [244, 22], [286, 48], [28, 162], [292, 166], [190, 14]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 1.5 : 1} fill="#e0e7ff" opacity="0.55" />
      ))}
      {/* Gold 5x3 reel frame */}
      <rect x="26" y="64" width="268" height="114" rx="12" fill="#060c26" stroke="url(#jfa-gold)" strokeWidth="3.2" />
      {[78, 132, 186, 240].map((x) => (
        <line key={x} x1={x} y1="67" x2={x} y2="175" stroke="#1e3a8a" strokeWidth="1.2" opacity="0.65" />
      ))}
      {/* Featured center icons */}
      <rect x="139" y="101" width="40" height="40" rx="9" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
      <polygon points="159,107 163,117 173,118 165,125 168,135 159,129 150,135 153,125 145,118 155,117" fill="#facc15" stroke="#be123c" strokeWidth="1.2" />
      {/* Red 7 left */}
      <text x="52" y="136" textAnchor="middle" fill="#ef4444" fontSize="34" fontWeight="900" fontStyle="italic" stroke="#fef08a" strokeWidth="1.8" style={{ paintOrder: "stroke" }}>7</text>
      {/* BAR right */}
      <rect x="247" y="110" width="40" height="22" rx="5" fill="#312e81" stroke="#facc15" strokeWidth="2" />
      <text x="267" y="125" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="900">BAR</text>
      {/* Glossy fruits */}
      <circle cx="105" cy="92" r="14" fill="#f97316" />
      <circle cx="105" cy="148" r="13" fill="#c026d3" />
      <circle cx="213" cy="92" r="14" fill="#e11d48" />
      <circle cx="213" cy="148" r="13" fill="#facc15" />
      <circle cx="52" cy="90" r="12" fill="#16a34a" />
      <circle cx="267" cy="152" r="12" fill="#16a34a" />
      <circle cx="159" cy="84" r="10" fill="#fb923c" />
      <circle cx="159" cy="157" r="10" fill="#a855f7" />
      {/* Title banner */}
      <text x="108" y="54" textAnchor="middle" fill="#ef4444" fontSize="32" fontWeight="900" stroke="#fef08a" strokeWidth="2.6" style={{ paintOrder: "stroke", filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.75))" }}>
        Juicy
      </text>
      <text x="218" y="54" textAnchor="middle" fill="#fbbf24" fontSize="19" fontWeight="900" fontStyle="italic" stroke="#7c2d12" strokeWidth="2" style={{ paintOrder: "stroke" }}>
        Sunshine Rich
      </text>
    </svg>
  );
}

export function CasinoGameArtwork({ gameId, className }: { gameId: string; className?: string }) {
  switch (gameId) {
    case "juicy-fruits-sunshine-rich":
      return <JuicyFruitsArtwork className={className} />;
    case "crash-aviator":
      return <CrashArtwork className={className} />;
    case "spin-and-win":
      return <SlotsArtwork className={className} />;
    case "roulette-live":
      return <RouletteArtwork className={className} />;
    case "mines":
      return <MinesArtwork className={className} />;
    case "dice-roll":
      return <DiceArtwork className={className} />;
    case "plinko":
      return <PlinkoArtwork className={className} />;
    default:
      return <SlotsArtwork className={className} />;
  }
}

export function BingoBallsDecor({ className = "" }: ArtworkProps) {
  return (
    <svg viewBox="0 0 120 96" className={className} aria-hidden="true">
      <g opacity="0.58">
        <circle cx="54" cy="24" r="16" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
        <circle cx="54" cy="24" r="9" fill="#f8fafc" opacity="0.8" />
        <text x="54" y="28" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="900">16</text>

        <circle cx="94" cy="38" r="17" fill="#312e81" stroke="#6366f1" strokeWidth="1.5" />
        <circle cx="94" cy="38" r="9" fill="#e2e8f0" opacity="0.82" />
        <text x="94" y="42" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="900">8</text>

        <circle cx="88" cy="76" r="15" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="88" cy="76" r="8" fill="#e2e8f0" opacity="0.78" />
        <text x="88" y="80" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="900">7</text>
      </g>
    </svg>
  );
}
