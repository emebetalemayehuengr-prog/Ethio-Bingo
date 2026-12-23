import React, { useState } from "react";
import { useWallet } from "../../../hooks/useWallet";
import {
  casinoApi,
  CasinoApiError,
  createIdempotencyKey,
  type RouletteBetType,
  type RouletteSpinResponse,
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

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

function pocketColor(n: number): "green" | "red" | "black" {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

export function RouletteGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [betType, setBetType] = useState<RouletteBetType>("red");
  const [betNumber, setBetNumber] = useState<number>(7);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<RouletteSpinResponse | null>(null);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSpin = async () => {
    setError(null);
    if (!Number.isFinite(betAmount) || betAmount < game.min_bet) {
      setError(`Minimum bet is ${currency} ${game.min_bet.toFixed(2)}.`);
      return;
    }
    if (betAmount > balance) {
      setError("Insufficient balance.");
      return;
    }
    setSpinning(true);
    playFx("tick");
    try {
      const res = await casinoApi.spinRoulette(
        betAmount,
        betType,
        betType === "number" ? betNumber : null,
        createIdempotencyKey(),
      );
      const idx = WHEEL_ORDER.indexOf(res.winning_number);
      const anglePerPocket = 360 / WHEEL_ORDER.length;
      const targetAngle = 360 * 4 + (360 - idx * anglePerPocket);
      setRotation((prev) => prev - (prev % 360) + targetAngle);

      setTimeout(() => {
        setResult(res);
        setRoundId(res.round_id);
        setProof(res.provably_fair);
        syncServerBalance(res.new_balance);
        setSpinning(false);
        playFx(res.outcome === "win" ? "win" : "loss");
        onRoundComplete();
      }, 1100);
    } catch (err) {
      setSpinning(false);
      setError(err instanceof CasinoApiError ? err.message : "Roulette spin failed.");
    }
  };

  const quickBets: Array<{ type: RouletteBetType; label: string; mult: string }> = [
    { type: "red", label: "Red", mult: "2×" },
    { type: "black", label: "Black", mult: "2×" },
    { type: "even", label: "Even", mult: "2×" },
    { type: "odd", label: "Odd", mult: "2×" },
    { type: "low", label: "1–18", mult: "2×" },
    { type: "high", label: "19–36", mult: "2×" },
    { type: "dozen1", label: "1st 12", mult: "3×" },
    { type: "dozen2", label: "2nd 12", mult: "3×" },
    { type: "dozen3", label: "3rd 12", mult: "3×" },
  ];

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
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-3.5">
        {/* Wheel Panel */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-gradient-to-b from-[#0e3f27] to-[#082517] p-5 flex flex-col items-center justify-center gap-4 shadow-sm">
          <div className="relative w-56 h-56 sm:w-64 sm:h-64">
            {/* Pointer */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-[#F5B82E]" />
            <svg
              viewBox="0 0 220 220"
              className="w-full h-full drop-shadow-xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 1.05s cubic-bezier(0.18, 0.85, 0.25, 1)" : "none",
              }}
            >
              <circle cx="110" cy="110" r="106" fill="#5b2d0c" stroke="#F5B82E" strokeWidth="4" />
              {WHEEL_ORDER.map((num, idx) => {
                const startA = ((idx * 360) / WHEEL_ORDER.length - 90 - 360 / 74) * (Math.PI / 180);
                const endA = (((idx + 1) * 360) / WHEEL_ORDER.length - 90 - 360 / 74) * (Math.PI / 180);
                const x1 = 110 + Math.cos(startA) * 96;
                const y1 = 110 + Math.sin(startA) * 96;
                const x2 = 110 + Math.cos(endA) * 96;
                const y2 = 110 + Math.sin(endA) * 96;
                const fill = num === 0 ? "#16a34a" : RED_NUMBERS.has(num) ? "#dc2626" : "#0f172a";
                return (
                  <path
                    key={num}
                    d={`M110,110 L${x1},${y1} A96,96 0 0,1 ${x2},${y2} Z`}
                    fill={fill}
                    stroke="#d4af37"
                    strokeWidth="0.8"
                  />
                );
              })}
              <circle cx="110" cy="110" r="60" fill="#3f1e08" stroke="#F5B82E" strokeWidth="2.5" />
              <line x1="84" y1="110" x2="136" y2="110" stroke="#F5B82E" strokeWidth="4" strokeLinecap="round" />
              <line x1="110" y1="84" x2="110" y2="136" stroke="#F5B82E" strokeWidth="4" strokeLinecap="round" />
              <circle cx="110" cy="110" r="10" fill="#fef08a" />
            </svg>
          </div>

          <div className="min-h-[40px] flex items-center justify-center gap-2 text-center">
            {result ? (
              <>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full font-black text-white border-2 border-white/60 tabular-nums ${
                    result.winning_color === "green"
                      ? "bg-emerald-600"
                      : result.winning_color === "red"
                        ? "bg-rose-600"
                        : "bg-slate-900"
                  }`}
                >
                  {result.winning_number}
                </span>
                <div className="text-left leading-tight">
                  <div
                    className={`text-sm font-black ${
                      result.outcome === "win" ? "text-emerald-300" : "text-slate-200"
                    }`}
                  >
                    {result.outcome === "win"
                      ? `Won +${currency} ${result.payout.toFixed(2)}`
                      : `Landed on ${result.winning_color.toUpperCase()} ${result.winning_number}`}
                  </div>
                </div>
              </>
            ) : (
              <span className="text-xs font-semibold text-emerald-100/80">
                Choose a bet type and spin the European single-zero wheel.
              </span>
            )}
          </div>
        </div>

        {/* Bet Board */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 space-y-4 shadow-sm">
          <BetAmountControl
            value={betAmount}
            onChange={setBetAmount}
            disabled={spinning}
            maxBet={game.max_bet}
            balance={balance}
            currency={currency}
          />

          <div className="grid grid-cols-3 gap-2">
            {quickBets.map((qb) => {
              const active = betType === qb.type;
              return (
                <button
                  key={qb.type}
                  type="button"
                  disabled={spinning}
                  onClick={() => setBetType(qb.type)}
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition flex flex-col items-center justify-center ${
                    active
                      ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                      : qb.type === "red"
                        ? "border-rose-500/40 bg-rose-600/15 text-rose-700 dark:text-rose-300"
                        : qb.type === "black"
                          ? "border-slate-500/40 bg-slate-900/20 dark:bg-slate-950/70 text-slate-800 dark:text-slate-100"
                          : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <span>{qb.label}</span>
                  <span className="text-[10px] opacity-75">{qb.mult}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={spinning}
              onClick={() => setBetType("number")}
              className={`w-full min-h-[40px] rounded-xl border text-xs font-bold transition ${
                betType === "number"
                  ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                  : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-200"
              }`}
            >
              Straight Number (36×) · #{betNumber}
            </button>
            {betType === "number" && (
              <div className="grid grid-cols-10 gap-1 max-h-32 overflow-y-auto p-1 rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558]">
                {Array.from({ length: 37 }).map((_, n) => {
                  const col = pocketColor(n);
                  const active = betNumber === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setBetNumber(n)}
                      className={`h-7 rounded text-[10px] font-black text-white tabular-nums ${
                        col === "green" ? "bg-emerald-600" : col === "red" ? "bg-rose-600" : "bg-slate-800"
                      } ${active ? "ring-2 ring-[#F5B82E]" : "opacity-80 hover:opacity-100"}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin()}
            className="w-full min-h-[52px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-base font-black shadow-sm transition active:scale-[0.98] disabled:opacity-60"
          >
            {spinning ? "Spinning..." : `Spin Wheel · ${currency} ${betAmount.toFixed(2)}`}
          </button>
        </div>
      </div>
    </CasinoGameShell>
  );
}
