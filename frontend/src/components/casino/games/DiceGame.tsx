import React, { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { useWallet } from "../../../hooks/useWallet";
import {
  casinoApi,
  CasinoApiError,
  createIdempotencyKey,
  type DiceRollResponse,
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

export function DiceGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [target, setTarget] = useState(50);
  const [direction, setDirection] = useState<"over" | "under">("over");
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<DiceRollResponse | null>(null);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    const winChance = direction === "over" ? 100 - target : target;
    const clampedChance = Math.max(2, Math.min(98, winChance));
    const multiplier = Math.round((97 / clampedChance) * 100) / 100;
    const profit = Math.round(betAmount * (multiplier - 1) * 100) / 100;
    return { winChance: clampedChance, multiplier, profit };
  }, [target, direction, betAmount]);

  const handleRoll = async () => {
    setError(null);
    if (!Number.isFinite(betAmount) || betAmount < game.min_bet) {
      setError(`Minimum bet is ${currency} ${game.min_bet.toFixed(2)}.`);
      return;
    }
    if (betAmount > balance) {
      setError("Insufficient balance.");
      return;
    }
    setRolling(true);
    playFx("tick");
    try {
      const res = await casinoApi.rollDice(betAmount, target, direction, createIdempotencyKey());
      setResult(res);
      setRoundId(res.round_id);
      setProof(res.provably_fair);
      syncServerBalance(res.new_balance);
      playFx(res.outcome === "win" ? "win" : "loss");
      onRoundComplete();
    } catch (err) {
      setError(err instanceof CasinoApiError ? err.message : "Dice roll failed.");
    } finally {
      setRolling(false);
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
        {/* Slider Board */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-5 flex flex-col justify-between gap-6 shadow-sm">
          <div className="text-center">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {result ? "Rolled Result" : "Target Roll"}
            </div>
            <div
              className={`text-5xl sm:text-6xl font-black tabular-nums mt-1 ${
                result
                  ? result.outcome === "win"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {result ? result.rolled_number.toFixed(2) : target.toFixed(0)}
            </div>
            {result && (
              <div
                className={`text-xs font-bold mt-1 tabular-nums ${
                  result.outcome === "win"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-500 dark:text-rose-400"
                }`}
              >
                {result.outcome === "win"
                  ? `Won +${currency} ${result.payout.toFixed(2)} (${result.multiplier.toFixed(2)}×)`
                  : `Missed (${result.direction === "over" ? `>${result.target}` : `<${result.target}`})`}
              </div>
            )}
          </div>

          {/* Range Track */}
          <div className="space-y-2">
            <div className="relative h-9 rounded-full bg-slate-200 dark:bg-[#0E1628] border border-slate-300 dark:border-[#243558] p-1 flex items-center">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${target}%`,
                  background: direction === "under" ? "#10b981" : "#f43f5e",
                }}
              />
              <div
                className="h-full rounded-full flex-1 transition-all"
                style={{
                  background: direction === "over" ? "#10b981" : "#f43f5e",
                }}
              />
              {result && (
                <div
                  className="pointer-events-none absolute -top-2 -translate-x-1/2 rounded-md bg-white text-[#0B1221] border border-slate-300 px-1.5 py-0.5 text-[10px] font-black shadow tabular-nums"
                  style={{ left: `${Math.min(97, Math.max(3, result.rolled_number))}%` }}
                >
                  {result.rolled_number.toFixed(1)}
                </div>
              )}
              <input
                type="range"
                min={2}
                max={98}
                step={1}
                value={target}
                disabled={rolling}
                onChange={(e) => setTarget(Number(e.target.value))}
                aria-label="Target number"
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
              <div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-7 w-7 rounded-full bg-[#F5B82E] border-2 border-white shadow"
                style={{ left: `${target}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2.5 text-center">
              <div className="text-[10px] uppercase font-bold text-slate-400">Multiplier</div>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                {preview.multiplier.toFixed(2)}×
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2.5 text-center">
              <div className="text-[10px] uppercase font-bold text-slate-400">Win Chance</div>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                {preview.winChance}%
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2.5 text-center">
              <div className="text-[10px] uppercase font-bold text-slate-400">Est. Profit</div>
              <div className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{preview.profit.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            <BetAmountControl
              value={betAmount}
              onChange={setBetAmount}
              disabled={rolling}
              maxBet={game.max_bet}
              balance={balance}
              currency={currency}
            />

            <button
              type="button"
              disabled={rolling}
              onClick={() => setDirection((d) => (d === "over" ? "under" : "over"))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 hover:border-[#F5B82E] transition"
            >
              <ArrowLeftRight className="h-4 w-4 text-[#d99b16] dark:text-[#F5B82E]" />
              Roll {direction === "over" ? `Over ${target}` : `Under ${target}`}
            </button>
          </div>

          <button
            type="button"
            disabled={rolling}
            onClick={() => void handleRoll()}
            className="w-full min-h-[52px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-base font-black shadow-sm transition active:scale-[0.98] disabled:opacity-60"
          >
            {rolling ? "Rolling..." : `Roll Dice · ${currency} ${betAmount.toFixed(2)}`}
          </button>
        </div>
      </div>
    </CasinoGameShell>
  );
}
