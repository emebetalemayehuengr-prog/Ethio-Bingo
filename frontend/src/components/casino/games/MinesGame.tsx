import React, { useState } from "react";
import { Bomb, Gem } from "lucide-react";
import { useWallet } from "../../../hooks/useWallet";
import { casinoApi, CasinoApiError, createIdempotencyKey } from "../../../lib/casinoApi";
import { playFx } from "../../../lib/soundFx";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../../../types";
import { BetAmountControl, CasinoGameShell } from "./CasinoGameShell";

type Props = {
  game: CasinoGame;
  history: CasinoRoundLog[];
  onRoundComplete: () => void;
  onBack: () => void;
};

type Status = "idle" | "active" | "cashed_out" | "busted";

export function MinesGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [minesCount, setMinesCount] = useState(3);
  const [status, setStatus] = useState<Status>("idle");
  const [roundId, setRoundId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [minePositions, setMinePositions] = useState<number[]>([]);
  const [currentMult, setCurrentMult] = useState(1.0);
  const [nextMult, setNextMult] = useState(1.0);
  const [potentialPayout, setPotentialPayout] = useState(0);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleStart = async () => {
    setError(null);
    if (!Number.isFinite(betAmount) || betAmount < game.min_bet) {
      setError(`Minimum bet is ${currency} ${game.min_bet.toFixed(2)}.`);
      return;
    }
    if (betAmount > balance) {
      setError("Insufficient balance.");
      return;
    }
    setBusy(true);
    playFx("click");
    try {
      const res = await casinoApi.startMines(betAmount, minesCount, createIdempotencyKey());
      syncServerBalance(res.new_balance);
      setRoundId(res.round_id);
      setRevealed([]);
      setMinePositions([]);
      setCurrentMult(res.current_multiplier);
      setNextMult(res.next_multiplier);
      setPotentialPayout(res.potential_payout);
      setProof(res.provably_fair);
      setStatus("active");
    } catch (err) {
      setError(err instanceof CasinoApiError ? err.message : "Failed to start Mines.");
    } finally {
      setBusy(false);
    }
  };

  const handleReveal = async (tileIndex: number) => {
    if (status !== "active" || !roundId || busy || revealed.includes(tileIndex)) return;
    setError(null);
    setBusy(true);
    try {
      const res = await casinoApi.revealMinesTile(roundId, tileIndex, createIdempotencyKey());
      syncServerBalance(res.new_balance);
      setRevealed(res.revealed_tiles);
      setProof(res.provably_fair);
      if (res.mine_positions) setMinePositions(res.mine_positions);

      if (res.status === "busted") {
        setStatus("busted");
        setCurrentMult(0);
        setPotentialPayout(0);
        playFx("boom");
        onRoundComplete();
      } else if (res.status === "cashed_out") {
        setStatus("cashed_out");
        setCurrentMult(res.multiplier);
        setPotentialPayout(res.payout);
        playFx("win");
        onRoundComplete();
      } else {
        setCurrentMult(res.current_multiplier ?? res.multiplier);
        setNextMult(res.next_multiplier ?? res.multiplier);
        setPotentialPayout(res.potential_payout ?? 0);
        playFx("gem");
      }
    } catch (err) {
      setError(err instanceof CasinoApiError ? err.message : "Reveal failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCashout = async () => {
    if (status !== "active" || !roundId || revealed.length === 0 || busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await casinoApi.cashoutMines(roundId, createIdempotencyKey());
      syncServerBalance(res.new_balance);
      setMinePositions(res.mine_positions);
      setCurrentMult(res.multiplier);
      setPotentialPayout(res.payout);
      setProof(res.provably_fair);
      setStatus("cashed_out");
      playFx("win");
      onRoundComplete();
    } catch (err) {
      setError(err instanceof CasinoApiError ? err.message : "Cashout failed.");
    } finally {
      setBusy(false);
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
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-3.5">
        {/* 5x5 Tile Grid */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">
              {status === "active"
                ? `Gems: ${revealed.length} / ${25 - minesCount}`
                : status === "cashed_out"
                  ? `Cashed Out @ ${currentMult.toFixed(2)}×`
                  : status === "busted"
                    ? "Hit a Mine!"
                    : "Pick tiles to uncover diamonds"}
            </span>
            {status === "active" && (
              <span className="text-emerald-600 dark:text-emerald-400">
                Next: {nextMult.toFixed(2)}×
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2 max-w-[360px] mx-auto">
            {Array.from({ length: 25 }).map((_, idx) => {
              const isRevealedSafe = revealed.includes(idx) && !minePositions.includes(idx);
              const isMine = minePositions.includes(idx);
              const isEnded = status === "busted" || status === "cashed_out";
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={status !== "active" || isRevealedSafe || busy}
                  onClick={() => void handleReveal(idx)}
                  aria-label={`Tile ${idx + 1}`}
                  className={`aspect-square rounded-xl border flex items-center justify-center transition active:scale-95 ${
                    isMine
                      ? "border-rose-500/70 bg-rose-500/20 text-rose-400"
                      : isRevealedSafe
                        ? "border-sky-400/70 bg-sky-500/20 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.28)]"
                        : isEnded
                          ? "border-slate-200 dark:border-[#1E2C49] bg-slate-100/60 dark:bg-[#0E1628]/70 opacity-65"
                          : status === "active"
                            ? "border-slate-300 dark:border-[#2A3D63] bg-slate-100 dark:bg-[#182542] hover:border-[#F5B82E] cursor-pointer"
                            : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] opacity-80"
                  }`}
                >
                  {isMine ? (
                    <Bomb className="h-5 w-5 sm:h-6 sm:w-6" />
                  ) : isRevealedSafe ? (
                    <Gem className="h-5 w-5 sm:h-6 sm:w-6" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            <BetAmountControl
              value={betAmount}
              onChange={setBetAmount}
              disabled={status === "active" || busy}
              maxBet={game.max_bet}
              balance={balance}
              currency={currency}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Mines Count</span>
                <span className="tabular-nums font-bold text-[#9a6700] dark:text-[#F5B82E]">
                  {minesCount} Mines · {25 - minesCount} Gems
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 3, 5, 10, 15].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    disabled={status === "active" || busy}
                    onClick={() => setMinesCount(cnt)}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold tabular-nums transition disabled:opacity-50 ${
                      minesCount === cnt
                        ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                        : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            {status === "cashed_out" && (
              <div className="rounded-xl border border-emerald-500/45 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                Won +{currency} {potentialPayout.toFixed(2)} ({currentMult.toFixed(2)}×)
              </div>
            )}
          </div>

          {status === "active" ? (
            <button
              type="button"
              disabled={revealed.length === 0 || busy}
              onClick={() => void handleCashout()}
              className="w-full min-h-[52px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052e16] text-base font-black tabular-nums shadow-sm transition active:scale-[0.98] disabled:opacity-50"
            >
              {revealed.length === 0
                ? "Pick a Tile First"
                : `Cash Out ${currency} ${potentialPayout.toFixed(2)} (${currentMult.toFixed(2)}×)`}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStart()}
              className="w-full min-h-[52px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-base font-black shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Starting..." : `Start Mines · ${currency} ${betAmount.toFixed(2)}`}
            </button>
          )}
        </div>
      </div>
    </CasinoGameShell>
  );
}
