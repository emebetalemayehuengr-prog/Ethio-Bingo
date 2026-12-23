import React, { useMemo, useRef, useState } from "react";
import { useWallet } from "../../../hooks/useWallet";
import {
  casinoApi,
  CasinoApiError,
  createIdempotencyKey,
  type PlinkoDropResponse,
} from "../../../lib/casinoApi";
import { playFx } from "../../../lib/soundFx";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../../../types";
import { BetAmountControl, CasinoGameShell } from "./CasinoGameShell";

type Props = {
  game: CasinoGame;
  history: CasinoRoundLog[];
  onRoundComplete: () => void;
  onBack: () => void;
};

const PAYOUT_TABLES: Record<8 | 12, Record<"low" | "medium" | "high", number[]>> = {
  8: {
    low: [4.5, 2, 1.1, 0.9, 0.5, 0.9, 1.1, 2, 4.5],
    medium: [11, 3, 1.3, 0.6, 0.4, 0.6, 1.3, 3, 11],
    high: [24, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 24],
  },
  12: {
    low: [8, 3, 1.6, 1.3, 1.1, 0.9, 0.5, 0.9, 1.1, 1.3, 1.6, 3, 8],
    medium: [22, 7, 3, 1.6, 1.1, 0.6, 0.3, 0.6, 1.1, 1.6, 3, 7, 22],
    high: [45, 14, 5, 2, 0.8, 0.3, 0.2, 0.3, 0.8, 2, 5, 14, 45],
  },
};

export function PlinkoGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [rows, setRows] = useState<8 | 12>(8);
  const [risk, setRisk] = useState<"low" | "medium" | "high">("medium");
  const [dropping, setDropping] = useState(false);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [hitBucket, setHitBucket] = useState<number | null>(null);
  const [result, setResult] = useState<PlinkoDropResponse | null>(null);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const multipliers = useMemo(() => PAYOUT_TABLES[rows][risk], [rows, risk]);
  const svgW = 360;
  const svgH = 260;
  const topY = 24;
  const boardH = 192;
  const stepY = boardH / rows;
  const pegGap = rows === 8 ? 30 : 22;

  const handleDrop = async () => {
    setError(null);
    if (!Number.isFinite(betAmount) || betAmount < game.min_bet) {
      setError(`Minimum bet is ${currency} ${game.min_bet.toFixed(2)}.`);
      return;
    }
    if (betAmount > balance) {
      setError("Insufficient balance.");
      return;
    }
    setDropping(true);
    setHitBucket(null);
    playFx("click");
    try {
      const res = await casinoApi.dropPlinko(betAmount, rows, risk, createIdempotencyKey());
      setRoundId(res.round_id);
      setProof(res.provably_fair);

      // Animate golden ball step-by-step along server-authoritative path
      let step = 0;
      let offset = 0;
      setBallPos({ x: svgW / 2, y: 12 });

      const advance = () => {
        if (step >= res.path.length) {
          setHitBucket(res.bucket_index);
          setResult(res);
          syncServerBalance(res.new_balance);
          setDropping(false);
          playFx(res.payout >= res.bet_amount ? "win" : "loss");
          onRoundComplete();
          return;
        }
        offset += res.path[step] === "R" ? 0.5 : -0.5;
        step += 1;
        setBallPos({
          x: svgW / 2 + offset * pegGap,
          y: topY + step * stepY,
        });
        playFx("peg", step);
        timerRef.current = window.setTimeout(advance, rows === 8 ? 85 : 62);
      };

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(advance, 80);
    } catch (err) {
      setDropping(false);
      setError(err instanceof CasinoApiError ? err.message : "Plinko drop failed.");
    }
  };

  return (
    <CasinoGameShell
      game={game}
      currency={currency}
      balance={balance}
      roundId={roundId}
      proof={proof}
      error={error}
      history={history}
      onBack={onBack}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-3.5">
        {/* Peg Board */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-gradient-to-b from-[#171230] to-[#0b1221] p-4 shadow-sm space-y-2">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-[440px] mx-auto block">
            {/* Pegs */}
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: r + 3 }).map((_, c) => {
                const x = svgW / 2 + (c - (r + 2) / 2) * pegGap;
                const y = topY + r * stepY;
                return (
                  <circle
                    key={`${r}-${c}`}
                    cx={x}
                    cy={y}
                    r={rows === 8 ? 3.8 : 3}
                    fill="#fde047"
                    opacity="0.9"
                  />
                );
              }),
            )}

            {/* Buckets */}
            {multipliers.map((mult, idx) => {
              const count = multipliers.length;
              const bw = pegGap - 2;
              const x = svgW / 2 + (idx - (count - 1) / 2) * pegGap - bw / 2;
              const y = topY + rows * stepY + 8;
              const isHit = hitBucket === idx;
              const bg =
                mult >= 10
                  ? "#ec4899"
                  : mult >= 2
                    ? "#f59e0b"
                    : mult >= 1
                      ? "#eab308"
                      : "#334155";
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={isHit ? y + 3 : y}
                    width={bw}
                    height={22}
                    rx={5}
                    fill={bg}
                    stroke={isHit ? "#ffffff" : "rgba(255,255,255,0.2)"}
                    strokeWidth={isHit ? 2 : 0.8}
                  />
                  <text
                    x={x + bw / 2}
                    y={(isHit ? y + 3 : y) + 14}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={rows === 8 ? 9 : 7.5}
                    fontWeight="900"
                  >
                    {mult}x
                  </text>
                </g>
              );
            })}

            {/* Animated Ball */}
            {ballPos && (
              <circle
                cx={ballPos.x}
                cy={ballPos.y}
                r={6.5}
                fill="#F5B82E"
                stroke="#ffffff"
                strokeWidth="1.5"
                style={{
                  transition: "cx 0.08s ease-out, cy 0.08s ease-in",
                  filter: "drop-shadow(0 0 8px rgba(245,184,46,0.9))",
                }}
              />
            )}
          </svg>

          <div className="min-h-[24px] text-center text-xs font-bold tabular-nums">
            {result ? (
              <span
                className={
                  result.payout >= result.bet_amount ? "text-emerald-400" : "text-slate-300"
                }
              >
                Landed in {result.multiplier.toFixed(2)}× · Payout {currency}{" "}
                {result.payout.toFixed(2)}
              </span>
            ) : (
              <span className="text-slate-400">
                Drop a golden ball across {rows} rows ({risk} risk).
              </span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            <BetAmountControl
              value={betAmount}
              onChange={setBetAmount}
              disabled={dropping}
              maxBet={game.max_bet}
              balance={balance}
              currency={currency}
            />

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Risk</div>
              <div className="grid grid-cols-3 gap-2">
                {(["low", "medium", "high"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={dropping}
                    onClick={() => setRisk(r)}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold capitalize transition disabled:opacity-50 ${
                      risk === r
                        ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                        : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Rows</div>
              <div className="grid grid-cols-2 gap-2">
                {([8, 12] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={dropping}
                    onClick={() => setRows(n)}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold transition disabled:opacity-50 ${
                      rows === n
                        ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                        : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {n} Rows
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={dropping}
            onClick={() => void handleDrop()}
            className="w-full min-h-[52px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-base font-black shadow-sm transition active:scale-[0.98] disabled:opacity-60"
          >
            {dropping ? "Dropping..." : `Drop Ball · ${currency} ${betAmount.toFixed(2)}`}
          </button>
        </div>
      </div>
    </CasinoGameShell>
  );
}
