import React, { useId } from "react";
import type { JuicySymbol } from "../../../lib/casinoApi";

type SymbolProps = {
  symbol: JuicySymbol;
  value?: number;
  className?: string;
  compact?: boolean;
};

function fmtSunAmount(value: number): string {
  if (value >= 100) return value.toFixed(0);
  if (Number.isInteger(value)) return `${value}`;
  return value.toFixed(2);
}

export function JuicyFruitSymbol({
  symbol,
  value,
  className = "w-full h-full block",
  compact = false,
}: SymbolProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `jf-${name}-${uid}`;

  switch (symbol) {
    case "BAR":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="BAR">
          <defs>
            <linearGradient id={id("bar-gold")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="48%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={id("bar-bg")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4338ca" />
              <stop offset="50%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect
            x="6"
            y="25"
            width="88"
            height="50"
            rx="10"
            fill={`url(#${id("bar-gold")})`}
            style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.55))" }}
          />
          <rect
            x="11"
            y="30"
            width="78"
            height="40"
            rx="7"
            fill={`url(#${id("bar-bg")})`}
            stroke="#fef08a"
            strokeWidth="1.2"
          />
          <rect x="13" y="32" width="74" height="12" rx="4" fill="#818cf8" opacity="0.22" />
          <text
            x="50"
            y="60"
            textAnchor="middle"
            fontSize="29"
            fontWeight="900"
            letterSpacing="1"
            fill={`url(#${id("bar-gold")})`}
            stroke="#1e1b4b"
            strokeWidth="1.4"
            style={{ paintOrder: "stroke" }}
          >
            BAR
          </text>
        </svg>
      );

    case "SEVEN":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Lucky 7">
          <defs>
            <linearGradient id={id("7-red")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="35%" stopColor="#ef4444" />
              <stop offset="75%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <linearGradient id={id("7-rim")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path
            d="M12 36 Q 16 20 26 20 L 34 20"
            fill="none"
            stroke={`url(#${id("7-rim")})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M74 82 Q 86 64 88 46"
            fill="none"
            stroke={`url(#${id("7-red")})`}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M22 18 L 78 18 L 78 30 L 46 86 L 27 86 L 56 32 L 32 32 L 26 42 L 15 42 Z"
            fill={`url(#${id("7-red")})`}
            stroke={`url(#${id("7-rim")})`}
            strokeWidth="3.5"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 4px 8px rgba(220,38,38,0.55))" }}
          />
          <path d="M27 23 L 71 23 L 71 27 L 27 27 Z" fill="#fecaca" opacity="0.65" />
          <path d="M59 31 L 34 80" stroke="#fca5a5" strokeWidth="3" strokeLinecap="round" opacity="0.48" />
          <circle cx="74" cy="22" r="2.2" fill="#fff" />
          <circle cx="30" cy="78" r="2" fill="#fef08a" />
        </svg>
      );

    case "WATERMELON":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Watermelon">
          <defs>
            <radialGradient id={id("wm-body")} cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="45%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#064e3b" />
            </radialGradient>
            <linearGradient id={id("wm-flesh")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
          </defs>
          <circle cx="58" cy="48" r="31" fill={`url(#${id("wm-body")})`} stroke="#052e16" strokeWidth="1.6" />
          <path d="M44 20 Q 34 48 44 76" stroke="#052e16" strokeWidth="4" opacity="0.48" fill="none" />
          <path d="M58 17 Q 50 48 58 79" stroke="#052e16" strokeWidth="4.2" opacity="0.48" fill="none" />
          <path d="M72 21 Q 68 48 72 75" stroke="#052e16" strokeWidth="3.8" opacity="0.42" fill="none" />
          <ellipse cx="49" cy="34" rx="8" ry="5" fill="#fff" opacity="0.34" transform="rotate(-28 49 34)" />
          <g transform="translate(-2 6)">
            <path d="M10 68 Q 30 92 56 68 L 32 30 Z" fill="#15803d" stroke="#052e16" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M14 65 Q 31 85 52 65 L 32 33 Z" fill="#dcfce7" />
            <path d="M17 63 Q 31 80 48 63 L 32 36 Z" fill={`url(#${id("wm-flesh")})`} />
            {[[28, 52], [35, 52], [25, 62], [32, 61], [39, 62]].map(([cx, cy], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx="1.7" ry="2.8" fill="#111827" />
            ))}
          </g>
        </svg>
      );

    case "GRAPES":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Grapes">
          <defs>
            <radialGradient id={id("grp")} cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#f0abfc" />
              <stop offset="40%" stopColor="#c026d3" />
              <stop offset="85%" stopColor="#701a75" />
              <stop offset="100%" stopColor="#3b0764" />
            </radialGradient>
            <linearGradient id={id("grp-leaf")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a3e635" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <path d="M46 28 Q 22 10 18 30 Q 32 42 48 32 Z" fill={`url(#${id("grp-leaf")})`} stroke="#14532d" strokeWidth="1.4" />
          <path d="M52 24 Q 70 8 78 24 Q 62 34 50 28 Z" fill={`url(#${id("grp-leaf")})`} stroke="#14532d" strokeWidth="1.4" />
          <path d="M48 12 Q 48 20 50 30" stroke="#15803d" strokeWidth="4" strokeLinecap="round" fill="none" />
          {[
            [34, 42], [49, 39], [64, 42],
            [26, 55], [41, 55], [56, 55], [72, 55],
            [33, 68], [48, 68], [63, 68],
            [40, 80], [56, 80],
            [48, 89],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="10.4" fill={`url(#${id("grp")})`} stroke="#3b0764" strokeWidth="1.2" />
              <circle cx={cx - 3.2} cy={cy - 3.4} r="2.7" fill="#fff" opacity="0.62" />
            </g>
          ))}
        </svg>
      );

    case "PLUM":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Plum">
          <defs>
            <radialGradient id={id("plm")} cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="40%" stopColor="#6d28d9" />
              <stop offset="85%" stopColor="#3730a3" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </radialGradient>
            <linearGradient id={id("plm-slice")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <path d="M40 30 Q 18 14 14 34 Q 28 46 42 36 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <path d="M44 14 Q 44 26 42 34" stroke="#15803d" strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="42" cy="56" rx="28" ry="29" fill={`url(#${id("plm")})`} stroke="#1e1b4b" strokeWidth="1.5" />
          <ellipse cx="31" cy="43" rx="9" ry="12" fill="#e0e7ff" opacity="0.35" transform="rotate(-18 31 43)" />
          <g transform="translate(8 6)">
            <path d="M40 76 Q 68 88 82 54 Q 54 44 40 76 Z" fill="#4c1d95" stroke="#1e1b4b" strokeWidth="1.4" />
            <path d="M42 73 Q 66 82 78 55 Q 55 48 42 73 Z" fill={`url(#${id("plm-slice")})`} />
            <ellipse cx="58" cy="64" rx="7" ry="4" fill="#d97706" opacity="0.6" transform="rotate(-24 58 64)" />
          </g>
        </svg>
      );

    case "ORANGE":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Orange">
          <defs>
            <radialGradient id={id("org")} cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="32%" stopColor="#fb923c" />
              <stop offset="80%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#9a3412" />
            </radialGradient>
          </defs>
          <path d="M42 26 Q 22 10 18 28 Q 30 38 44 30 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <circle cx="42" cy="52" r="29" fill={`url(#${id("org")})`} stroke="#7c2d12" strokeWidth="1.6" />
          <ellipse cx="31" cy="39" rx="10" ry="6" fill="#fff" opacity="0.46" transform="rotate(-25 31 39)" />
          <g transform="translate(8 8)">
            <path d="M42 76 Q 74 86 84 48 L 58 46 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="1.4" />
            <path d="M45 73 Q 72 80 80 51 L 58 49 Z" fill="#ffedd5" />
            <path d="M47 71 Q 70 76 76 53 L 58 51 Z" fill="#fb923c" />
            <line x1="58" y1="51" x2="60" y2="71" stroke="#ffedd5" strokeWidth="1.8" />
            <line x1="58" y1="51" x2="70" y2="66" stroke="#ffedd5" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case "LEMON":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Lemon">
          <defs>
            <radialGradient id={id("lem")} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fefce8" />
              <stop offset="38%" stopColor="#fde047" />
              <stop offset="84%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </radialGradient>
          </defs>
          <path d="M58 28 Q 76 12 82 28 Q 68 40 56 32 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <g transform="rotate(-22 44 52)">
            <ellipse cx="44" cy="52" rx="31" ry="22" fill={`url(#${id("lem")})`} stroke="#713f12" strokeWidth="1.6" />
            <circle cx="13" cy="52" r="4.5" fill="#eab308" stroke="#713f12" strokeWidth="1.2" />
            <circle cx="75" cy="52" r="4.5" fill="#ca8a04" stroke="#713f12" strokeWidth="1.2" />
            <ellipse cx="34" cy="42" rx="12" ry="4.5" fill="#fff" opacity="0.56" />
          </g>
          <g transform="translate(8 10)">
            <path d="M40 74 Q 70 84 82 48 L 56 46 Z" fill="#eab308" stroke="#713f12" strokeWidth="1.4" />
            <path d="M43 71 Q 68 78 78 51 L 56 49 Z" fill="#fef9c3" />
            <path d="M46 69 Q 66 74 74 53 L 56 51 Z" fill="#fde047" />
            <line x1="56" y1="51" x2="58" y2="69" stroke="#fef9c3" strokeWidth="1.7" />
            <line x1="56" y1="51" x2="68" y2="64" stroke="#fef9c3" strokeWidth="1.7" />
          </g>
        </svg>
      );

    case "CHERRY":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Cherry">
          <defs>
            <radialGradient id={id("ch-a")} cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="38%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
            <radialGradient id={id("ch-b")} cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="40%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#4c0519" />
            </radialGradient>
          </defs>
          <path d="M52 16 Q 32 6 20 22 Q 36 32 54 22 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <path d="M56 16 Q 40 30 34 56" fill="none" stroke="#16a34a" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M56 16 Q 66 30 68 54" fill="none" stroke="#15803d" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="66" cy="58" r="19" fill={`url(#${id("ch-b")})`} stroke="#4c0519" strokeWidth="1.5" />
          <ellipse cx="59" cy="49" rx="5.5" ry="3.5" fill="#fff" opacity="0.52" transform="rotate(-24 59 49)" />
          <circle cx="38" cy="68" r="21" fill={`url(#${id("ch-a")})`} stroke="#4c0519" strokeWidth="1.5" />
          <ellipse cx="30" cy="58" rx="6.5" ry="4" fill="#fff" opacity="0.62" transform="rotate(-26 30 58)" />
        </svg>
      );

    case "SCATTER":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Scatter Ice Star">
          <defs>
            <linearGradient id={id("ice")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="45%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id={id("star-g")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="16"
            fill={`url(#${id("ice")})`}
            stroke="#f0f9ff"
            strokeWidth="3"
            style={{ filter: "drop-shadow(0 0 10px rgba(56,189,248,0.8))" }}
          />
          <rect x="20" y="20" width="60" height="60" rx="12" fill="#0c4a6e" opacity="0.32" />
          <path d="M22 26 Q 40 20 74 26 L 68 38 Q 40 32 24 38 Z" fill="#ffffff" opacity="0.48" />
          <polygon
            points="50,22 59,41 80,43 64,57 69,78 50,67 31,78 36,57 20,43 41,41"
            fill={`url(#${id("star-g")})`}
            stroke="#fef9c3"
            strokeWidth="2.2"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.5))" }}
          />
          <polygon points="50,22 50,54 59,41" fill="#fffbeb" opacity="0.55" />
          <circle cx="28" cy="24" r="3" fill="#fff" opacity="0.85" />
        </svg>
      );

    case "WILD":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Wild Sun">
          <defs>
            <radialGradient id={id("wild-orb")} cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="48%" stopColor="#facc15" />
              <stop offset="78%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={id("wild-lbl")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="46" fill={`url(#${id("wild-orb")})`} />
          <circle cx="50" cy="50" r="34" fill="#fb923c" stroke="#fef08a" strokeWidth="2.5" opacity="0.92" />
          <circle cx="50" cy="50" r="28" fill="#fef08a" opacity="0.52" />
          <text
            x="50"
            y="59"
            textAnchor="middle"
            fontSize="26"
            fontWeight="900"
            letterSpacing="0.8"
            fill={`url(#${id("wild-lbl")})`}
            stroke="#450a0a"
            strokeWidth="4.5"
            style={{ paintOrder: "stroke", filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }}
          >
            WILD
          </text>
        </svg>
      );

    case "CASH_SUN":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Cash Sun">
          <defs>
            <radialGradient id={id("cs-orb")} cx="46%" cy="42%" r="52%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="40%" stopColor="#f97316" />
              <stop offset="78%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id("cs-orb")})`} />
          <circle cx="50" cy="50" r="33" fill={`url(#${id("cs-orb")})`} stroke="#fef08a" strokeWidth="2" />
          {value !== undefined && (
            <text
              x="50"
              y={compact ? 57 : 56}
              textAnchor="middle"
              fontSize={value >= 100 ? 18 : 22}
              fontWeight="900"
              fill="#fffbeb"
              stroke="#7c2d12"
              strokeWidth="4"
              style={{ paintOrder: "stroke" }}
            >
              {fmtSunAmount(value)}
            </text>
          )}
        </svg>
      );

    case "ADD_SUN":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Add Sun">
          <defs>
            <radialGradient id={id("as-orb")} cx="50%" cy="45%" r="52%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="78%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id("as-orb")})`} />
          <circle cx="50" cy="50" r="32" fill="#fef08a" stroke="#ffffff" strokeWidth="2.5" opacity="0.92" />
          <text
            x="50"
            y="57"
            textAnchor="middle"
            fontSize={value !== undefined && value >= 100 ? 16 : 19}
            fontWeight="900"
            fill="#78350f"
          >
            {value !== undefined ? `+${fmtSunAmount(value)}` : "ADD"}
          </text>
        </svg>
      );

    case "COLLECT_SUN":
      return (
        <svg viewBox="0 0 100 100" width="100%" height="100%" className={className} aria-label="Collect Sun Eclipse">
          <defs>
            <radialGradient id={id("col-corona")} cx="50%" cy="50%" r="50%">
              <stop offset="60%" stopColor="#facc15" />
              <stop offset="78%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id("col-corona")})`} />
          <circle cx="50" cy="50" r="31" fill="#05070c" stroke="#fef08a" strokeWidth="3.2" />
          <text
            x="50"
            y={value !== undefined ? 56 : 54}
            textAnchor="middle"
            fontSize={value !== undefined ? 18 : 13}
            fontWeight="900"
            fill="#fef08a"
          >
            {value !== undefined ? fmtSunAmount(value) : "COLLECT"}
          </text>
        </svg>
      );
  }
}
