import React from "react";
import type { SlotSymbol } from "../../../lib/casinoApi";

type SymbolProps = {
  symbol: SlotSymbol;
  className?: string;
};

export function MultiHotSymbol({ symbol, className = "w-full h-full" }: SymbolProps) {
  switch (symbol) {
    case "CHERRY":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Cherry">
          <defs>
            <radialGradient id="mh-ch-1" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#ff6b81" />
              <stop offset="48%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
            <radialGradient id="mh-ch-2" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="45%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#4c0519" />
            </radialGradient>
            <linearGradient id="mh-leaf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <path d="M56 14 Q 68 10 78 24 Q 64 32 54 22 Z" fill="url(#mh-leaf)" stroke="#14532d" strokeWidth="1.5" />
          <path d="M54 18 Q 34 30 30 56" fill="none" stroke="#16a34a" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M54 18 Q 62 34 68 58" fill="none" stroke="#15803d" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="32" cy="68" r="20" fill="url(#mh-ch-1)" stroke="#4c0519" strokeWidth="1.8" />
          <ellipse cx="25" cy="59" rx="6" ry="4" fill="#fff" opacity="0.58" transform="rotate(-28 25 59)" />
          <circle cx="67" cy="70" r="20" fill="url(#mh-ch-2)" stroke="#4c0519" strokeWidth="1.8" />
          <ellipse cx="60" cy="61" rx="6" ry="4" fill="#fff" opacity="0.52" transform="rotate(-28 60 61)" />
        </svg>
      );

    case "LEMON":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Lemon">
          <defs>
            <radialGradient id="mh-lem" cx="34%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="42%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#a16207" />
            </radialGradient>
            <linearGradient id="mh-lem-leaf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#166534" />
            </linearGradient>
          </defs>
          <path d="M64 26 Q 82 14 86 30 Q 76 42 62 32 Z" fill="url(#mh-lem-leaf)" stroke="#14532d" strokeWidth="1.5" />
          <g transform="rotate(-22 50 52)">
            <ellipse cx="50" cy="52" rx="34" ry="24" fill="url(#mh-lem)" stroke="#713f12" strokeWidth="2" />
            <circle cx="15" cy="52" r="5" fill="#eab308" stroke="#713f12" strokeWidth="1.4" />
            <circle cx="85" cy="52" r="5" fill="#ca8a04" stroke="#713f12" strokeWidth="1.4" />
            <ellipse cx="38" cy="41" rx="14" ry="5" fill="#ffffff" opacity="0.48" />
          </g>
        </svg>
      );

    case "ORANGE":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Orange">
          <defs>
            <radialGradient id="mh-org" cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fed7aa" />
              <stop offset="36%" stopColor="#fb923c" />
              <stop offset="78%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#7c2d12" />
            </radialGradient>
          </defs>
          <path d="M52 22 Q 70 8 76 22 Q 66 34 50 28 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          <rect x="47" y="14" width="6" height="14" rx="2" fill="#78350f" />
          <circle cx="50" cy="56" r="32" fill="url(#mh-org)" stroke="#7c2d12" strokeWidth="2" />
          <ellipse cx="38" cy="40" rx="12" ry="7" fill="#ffffff" opacity="0.42" transform="rotate(-24 38 40)" />
          {[
            [62, 50], [70, 62], [58, 70], [42, 74], [30, 62], [66, 74],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="1.4" fill="#7c2d12" opacity="0.32" />
          ))}
        </svg>
      );

    case "PLUM":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Plum">
          <defs>
            <radialGradient id="mh-plm" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#e879f9" />
              <stop offset="40%" stopColor="#9333ea" />
              <stop offset="85%" stopColor="#581c87" />
              <stop offset="100%" stopColor="#2e1065" />
            </radialGradient>
          </defs>
          <path d="M50 26 Q 70 10 78 24 Q 68 38 50 30 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          <path d="M48 16 Q 48 24 49 30" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="50" cy="58" rx="30" ry="31" fill="url(#mh-plm)" stroke="#3b0764" strokeWidth="2" />
          <path d="M50 30 Q 44 58 50 86" stroke="#3b0764" strokeWidth="2" fill="none" opacity="0.35" />
          <ellipse cx="36" cy="44" rx="9" ry="13" fill="#ffffff" opacity="0.34" transform="rotate(-16 36 44)" />
        </svg>
      );

    case "GRAPES":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Grapes">
          <defs>
            <radialGradient id="mh-grp" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="48%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#3b0764" />
            </radialGradient>
          </defs>
          <path d="M48 24 Q 66 8 76 20 Q 64 34 48 26 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          <path d="M50 12 Q 48 20 50 30" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
          {[
            [36, 38], [50, 36], [64, 38],
            [29, 52], [43, 52], [57, 52], [71, 52],
            [36, 66], [50, 66], [64, 66],
            [43, 79], [57, 79],
            [50, 89],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="10.2" fill="url(#mh-grp)" stroke="#2e1065" strokeWidth="1.4" />
              <circle cx={cx - 3} cy={cy - 3.2} r="2.6" fill="#fff" opacity="0.48" />
            </g>
          ))}
        </svg>
      );

    case "WATERMELON":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Watermelon">
          <defs>
            <linearGradient id="mh-wm-r" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <g transform="rotate(-14 50 56)">
            <path d="M12 46 Q 50 98 88 46 Z" fill="#15803d" stroke="#052e16" strokeWidth="2" />
            <path d="M18 46 Q 50 88 82 46 Z" fill="#dcfce7" />
            <path d="M22 46 Q 50 81 78 46 Z" fill="url(#mh-wm-r)" />
            {[
              [38, 55], [50, 60], [62, 55], [44, 67], [56, 67],
            ].map(([cx, cy], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx="2" ry="3.4" fill="#0f172a" />
            ))}
            <line x1="22" y1="46" x2="78" y2="46" stroke="#fecdd3" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          </g>
        </svg>
      );

    case "BELL":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Golden Bell">
          <defs>
            <linearGradient id="mh-bell" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="40%" stopColor="#facc15" />
              <stop offset="78%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="18" r="6" fill="url(#mh-bell)" stroke="#78350f" strokeWidth="1.8" />
          <path
            d="M50 22 C 30 22, 26 42, 22 60 C 20 68, 14 72, 16 76 L 84 76 C 86 72, 80 68, 78 60 C 74 42, 70 22, 50 22 Z"
            fill="url(#mh-bell)"
            stroke="#78350f"
            strokeWidth="2.2"
          />
          <circle cx="50" cy="79" r="9" fill="#b45309" stroke="#fef08a" strokeWidth="1.8" />
          <path d="M35 32 Q 30 50 28 66" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.48" fill="none" />
        </svg>
      );

    case "DOLLAR":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Dollar Scatter">
          <defs>
            <linearGradient id="mh-dlr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="mh-dlr-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#052e16" />
            </radialGradient>
          </defs>
          <polygon
            points="50,8 61,32 88,35 68,54 74,82 50,68 26,82 32,54 12,35 39,32"
            fill="url(#mh-dlr-bg)"
            stroke="url(#mh-dlr)"
            strokeWidth="3.5"
          />
          <text
            x="50"
            y="63"
            textAnchor="middle"
            fill="url(#mh-dlr)"
            fontSize="44"
            fontWeight="900"
            stroke="#451a03"
            strokeWidth="2"
          >
            $
          </text>
        </svg>
      );

    case "SEVEN":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Lucky 7">
          <defs>
            <linearGradient id="mh-7" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <linearGradient id="mh-7-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <text
            x="52"
            y="80"
            textAnchor="middle"
            fontSize="82"
            fontWeight="900"
            fontStyle="italic"
            fill="url(#mh-7)"
            stroke="url(#mh-7-gold)"
            strokeWidth="5"
            style={{ paintOrder: "stroke", filter: "drop-shadow(0 3px 8px rgba(220,38,38,0.65))" }}
          >
            7
          </text>
          <path d="M28 24 L68 24" stroke="#fecaca" strokeWidth="3.2" strokeLinecap="round" opacity="0.65" />
        </svg>
      );

    case "WILD":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-label="Wild">
          <defs>
            <linearGradient id="mh-flame" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#b91c1c" />
              <stop offset="45%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
            <linearGradient id="mh-wild-txt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          {/* Fiery crown backdrop */}
          <path
            d="M50 8 C64 26 78 30 78 52 C82 44 86 46 84 62 C82 82 68 92 50 92 C32 92 18 82 16 62 C14 46 18 44 22 52 C22 30 36 26 50 8 Z"
            fill="url(#mh-flame)"
            stroke="#fde047"
            strokeWidth="2"
            style={{ filter: "drop-shadow(0 0 8px rgba(249,115,22,0.85))" }}
          />
          <rect x="8" y="38" width="84" height="30" rx="8" fill="#450a0a" stroke="#fde047" strokeWidth="2.8" />
          <text
            x="50"
            y="60"
            textAnchor="middle"
            fill="url(#mh-wild-txt)"
            fontSize="23"
            fontWeight="900"
            letterSpacing="1.5"
          >
            WILD
          </text>
        </svg>
      );
  }
}
