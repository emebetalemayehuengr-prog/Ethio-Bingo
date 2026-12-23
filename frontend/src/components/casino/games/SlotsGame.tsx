import React, { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Info, Pause, Play, RefreshCw, Sparkles, X, Zap } from "lucide-react";
import { useWallet } from "../../../hooks/useWallet";
import {
  casinoApi,
  CasinoApiError,
  createIdempotencyKey,
  type SlotSymbol,
  type SlotsGambleResponse,
  type SlotsSpinResponse,
} from "../../../lib/casinoApi";
import { playFx } from "../../../lib/soundFx";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../../../types";
import { BetAmountControl, CasinoGameShell } from "./CasinoGameShell";
import { MultiHotSymbol } from "./MultiHotSymbols";

type Props = {
  game: CasinoGame;
  history: CasinoRoundLog[];
  onRoundComplete: () => void;
  onBack: () => void;
};

const ALL_SYMBOLS: SlotSymbol[] = [
  "CHERRY",
  "LEMON",
  "ORANGE",
  "PLUM",
  "GRAPES",
  "WATERMELON",
  "BELL",
  "DOLLAR",
  "SEVEN",
  "WILD",
];

const INITIAL_GRID: SlotSymbol[][] = [
  ["ORANGE", "SEVEN", "CHERRY"],
  ["PLUM", "WILD", "LEMON"],
  ["GRAPES", "SEVEN", "WATERMELON"],
];

const PAYTABLE: Array<{ symbol: SlotSymbol; name: string; mult: string }> = [
  { symbol: "WILD", name: "WILD", mult: "50×" },
  { symbol: "SEVEN", name: "Lucky 7", mult: "30×" },
  { symbol: "DOLLAR", name: "Dollar", mult: "16×" },
  { symbol: "BELL", name: "Bell", mult: "10×" },
  { symbol: "WATERMELON", name: "Melon", mult: "6×" },
  { symbol: "GRAPES", name: "Grapes", mult: "4×" },
  { symbol: "PLUM", name: "Plum", mult: "2.4×" },
  { symbol: "ORANGE", name: "Orange", mult: "2.0×" },
  { symbol: "LEMON", name: "Lemon", mult: "1.6×" },
  { symbol: "CHERRY", name: "Cherry", mult: "1.4×" },
];

const PAYLINE_COLORS = ["#facc15", "#38bdf8", "#f43f5e", "#4ade80", "#fb923c"];
// SVG coordinates in a 300x300 box overlaying the 3x3 reel grid
const PAYLINE_PATHS = [
  "M 16 150 L 284 150", // Line 1: Middle
  "M 16 50 L 284 50",   // Line 2: Top
  "M 16 250 L 284 250", // Line 3: Bottom
  "M 18 24 L 282 276",  // Line 4: Diag \
  "M 18 276 L 282 24",  // Line 5: Diag /
];

const SUIT_GLYPHS: Record<SlotsGambleResponse["card_suit"], string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

function randomSymbol(): SlotSymbol {
  return ALL_SYMBOLS[Math.floor(Math.random() * ALL_SYMBOLS.length)];
}

export function SlotsGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [reels, setReels] = useState<SlotSymbol[][]>(INITIAL_GRID);
  const [displayMult, setDisplayMult] = useState<number>(1);
  const [spinningCols, setSpinningCols] = useState<boolean[]>([false, false, false, false]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [showPaytable, setShowPaytable] = useState(false);

  const [result, setResult] = useState<SlotsSpinResponse | null>(null);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);

  // X2 Gamble state
  const [gambleOpen, setGambleOpen] = useState(false);
  const [gambleBusy, setGambleBusy] = useState(false);
  const [gambleAmount, setGambleAmount] = useState(0);
  const [gambleSteps, setGambleSteps] = useState(0);
  const [gambleCard, setGambleCard] = useState<SlotsGambleResponse | null>(null);
  const [gambleHistory, setGambleHistory] = useState<Array<{ suit: SlotsGambleResponse["card_suit"]; rank: string; color: "red" | "black" }>>([]);

  const spinTickTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const isSpinningRef = useRef(false);
  const balanceRef = useRef(balance);
  const betRef = useRef(betAmount);
  const turboRef = useRef(turbo);
  const gambleOpenRef = useRef(gambleOpen);

  useEffect(() => { balanceRef.current = balance; }, [balance]);
  useEffect(() => { betRef.current = betAmount; }, [betAmount]);
  useEffect(() => { turboRef.current = turbo; }, [turbo]);
  useEffect(() => { gambleOpenRef.current = gambleOpen; }, [gambleOpen]);

  useEffect(() => {
    return () => {
      if (spinTickTimerRef.current) window.clearInterval(spinTickTimerRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, []);

  const winningCoordSet = new Set<string>();
  const winningLineSet = new Set<number>();
  if (!isSpinning && result?.winning_lines) {
    for (const line of result.winning_lines) {
      winningLineSet.add(line.line_index);
      for (const [c, r] of line.coords) {
        winningCoordSet.add(`${c}-${r}`);
      }
    }
  }

  const runSpin = useCallback(async () => {
    if (isSpinningRef.current || gambleOpenRef.current) return;
    setError(null);
    const currentBet = betRef.current;
    if (!Number.isFinite(currentBet) || currentBet < game.min_bet) {
      setError(`Minimum bet is ${currency} ${game.min_bet.toFixed(2)}.`);
      setAutoRemaining(0);
      return;
    }
    if (currentBet > balanceRef.current) {
      setError("Insufficient balance.");
      setAutoRemaining(0);
      return;
    }

    isSpinningRef.current = true;
    setIsSpinning(true);
    setResult(null);
    setGambleOpen(false);
    setGambleCard(null);
    setSpinningCols([true, true, true, true]);
    playFx("tick");

    // Start fast reel flicker for authentic spinning feel
    let activeMask = [true, true, true, true];
    spinTickTimerRef.current = window.setInterval(() => {
      setReels((prev) =>
        prev.map((col, idx) =>
          activeMask[idx] ? [randomSymbol(), randomSymbol(), randomSymbol()] : col,
        ),
      );
      if (activeMask[3]) {
        setDisplayMult([1, 2, 3, 4, 5][Math.floor(Math.random() * 5)]);
      }
    }, turboRef.current ? 45 : 60);

    try {
      const res = await casinoApi.spinSlots(currentBet, createIdempotencyKey());
      const delay = turboRef.current ? 110 : 250;

      const stopCol = (colIdx: number) =>
        new Promise<void>((resolve) => {
          window.setTimeout(() => {
            activeMask = activeMask.map((v, i) => (i === colIdx ? false : v));
            setSpinningCols([...activeMask]);
            if (colIdx < 3) {
              setReels((prev) => prev.map((c, i) => (i === colIdx ? res.reels[colIdx] : c)));
              playFx("peg", colIdx * 2);
            } else {
              setDisplayMult(res.bonus_multiplier);
              playFx(res.bonus_multiplier >= 3 ? "gem" : "tick");
            }
            resolve();
          }, delay);
        });

      await stopCol(0);
      await stopCol(1);
      await stopCol(2);
      await stopCol(3);

      if (spinTickTimerRef.current) {
        window.clearInterval(spinTickTimerRef.current);
        spinTickTimerRef.current = null;
      }

      setReels(res.reels);
      setDisplayMult(res.bonus_multiplier);
      setResult(res);
      setRoundId(res.round_id);
      setProof(res.provably_fair);
      setGambleAmount(res.payout);
      setGambleSteps(0);
      syncServerBalance(res.new_balance);

      if (res.outcome === "win") {
        playFx("win");
      } else {
        playFx("loss");
      }
      onRoundComplete();
    } catch (err) {
      if (spinTickTimerRef.current) {
        window.clearInterval(spinTickTimerRef.current);
        spinTickTimerRef.current = null;
      }
      setSpinningCols([false, false, false, false]);
      setAutoRemaining(0);
      setError(err instanceof CasinoApiError ? err.message : "Spin failed. Please try again.");
    } finally {
      isSpinningRef.current = false;
      setIsSpinning(false);
    }
  }, [currency, game.min_bet, onRoundComplete, syncServerBalance]);

  // Auto-spin scheduler
  useEffect(() => {
    if (autoRemaining > 0 && !isSpinning && !gambleOpen) {
      const wait = result?.outcome === "win" ? 950 : turbo ? 220 : 480;
      autoTimerRef.current = window.setTimeout(() => {
        setAutoRemaining((n) => Math.max(0, n - 1));
        void runSpin();
      }, wait);
      return () => {
        if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      };
    }
  }, [autoRemaining, isSpinning, gambleOpen, result, turbo, runSpin]);

  const handleGamblePick = async (guess: "red" | "black") => {
    if (!roundId || gambleBusy || gambleAmount <= 0) return;
    setError(null);
    setGambleBusy(true);
    playFx("tick");
    try {
      const res = await casinoApi.gambleSlots(roundId, guess, createIdempotencyKey());
      syncServerBalance(res.new_balance);
      setGambleCard(res);
      setGambleHistory((prev) => [
        { suit: res.card_suit, rank: res.card_rank, color: res.card_color },
        ...prev.slice(0, 5),
      ]);
      if (res.outcome === "win") {
        setGambleAmount(res.payout);
        setGambleSteps(res.steps_won);
        playFx("win");
        if (!res.can_gamble) {
          window.setTimeout(() => setGambleOpen(false), 1200);
        }
      } else {
        setGambleAmount(0);
        setResult((prev) => (prev ? { ...prev, can_gamble: false, payout: 0 } : prev));
        playFx("boom");
        window.setTimeout(() => setGambleOpen(false), 1200);
      }
      onRoundComplete();
    } catch (err) {
      setError(err instanceof CasinoApiError ? err.message : "Gamble failed.");
    } finally {
      setGambleBusy(false);
    }
  };

  const isBigWin = !isSpinning && result && result.outcome === "win" && result.multiplier >= 5;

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
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-3.5">
        {/* Authentic Fiery Multi Hot 5 Slot Cabinet */}
        <div className="relative overflow-hidden rounded-2xl border-[3px] border-amber-400/80 bg-[radial-gradient(circle_at_50%_18%,#7f1d1d_0%,#3b0a0a_52%,#14080a_100%)] p-3 sm:p-4 shadow-[0_12px_40px_rgba(220,38,38,0.28)] space-y-3">
          {/* Glowing ember background accents */}
          <div className="pointer-events-none absolute -top-12 left-1/4 h-32 w-48 rounded-full bg-orange-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 right-1/4 h-32 w-48 rounded-full bg-amber-500/20 blur-3xl" />

          {/* Cabinet Header Marquee */}
          <div className="relative z-10 flex items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-gradient-to-r from-[#450a0a] via-[#7c1d1d] to-[#450a0a] px-3 py-2 shadow-inner">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-300 shrink-0" />
              <div className="leading-none">
                <span className="text-base sm:text-xl font-black italic tracking-wide bg-gradient-to-b from-[#fef08a] via-[#f5b82e] to-[#ea580c] bg-clip-text text-transparent">
                  MULTI HOT 5
                </span>
                <span className="hidden sm:inline-block ml-2 text-[10px] font-bold uppercase tracking-widest text-amber-200/85">
                  5 Fixed Lines · Wilds
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPaytable(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-black/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/20 transition"
            >
              <Info className="h-3.5 w-3.5" />
              Paytable
            </button>
          </div>

          {/* Main Reel Window + 4th-Column Multiplier Reel */}
          <div className="relative z-10 flex items-stretch gap-2 sm:gap-2.5">
            {/* Left Payline Number Indicators */}
            <div className="hidden sm:flex flex-col justify-between py-2 gap-1 shrink-0">
              {[2, 1, 3, 4, 5].map((lineNum) => {
                const idx = lineNum - 1;
                const lit = winningLineSet.has(idx);
                return (
                  <span
                    key={lineNum}
                    className={`h-7 w-7 rounded-md border text-[11px] font-black flex items-center justify-center transition ${
                      lit
                        ? "scale-110 text-[#0b1221] border-white shadow-md"
                        : "bg-black/50 border-amber-500/35 text-amber-200/70"
                    }`}
                    style={lit ? { backgroundColor: PAYLINE_COLORS[idx] } : undefined}
                  >
                    {lineNum}
                  </span>
                );
              })}
            </div>

            {/* 3x3 Glass Reel Frame */}
            <div className="relative flex-1 rounded-xl border-2 border-[#f5b82e]/85 bg-gradient-to-b from-[#11090c] via-[#1c0c10] to-[#11090c] p-2 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]">
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 relative">
                {[0, 1, 2].map((colIdx) => (
                  <div
                    key={colIdx}
                    className="flex flex-col gap-1.5 sm:gap-2 rounded-lg bg-[linear-gradient(180deg,#0f0a12_0%,#251420_22%,#2b1725_50%,#251420_78%,#0f0a12_100%)] border border-amber-300/25 p-1.5 relative overflow-hidden"
                  >
                    {/* Cylindrical top/bottom glass reflection */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/55 to-transparent z-10" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/55 to-transparent z-10" />

                    {[0, 1, 2].map((rowIdx) => {
                      const sym = reels[colIdx]?.[rowIdx] ?? "CHERRY";
                      const isHit = winningCoordSet.has(`${colIdx}-${rowIdx}`);
                      return (
                        <div
                          key={`${colIdx}-${rowIdx}`}
                          className={`relative h-[74px] sm:h-[90px] md:h-[96px] rounded-lg flex items-center justify-center p-1.5 border transition-all duration-150 ${
                            spinningCols[colIdx]
                              ? "blur-[1.2px] scale-[0.94] opacity-85 border-transparent"
                              : isHit
                                ? "bg-amber-400/25 border-[#fef08a] shadow-[0_0_16px_rgba(250,204,21,0.75)] scale-[1.03] z-20"
                                : "bg-black/20 border-white/5"
                          }`}
                        >
                          <MultiHotSymbol
                            symbol={sym}
                            className={`w-full h-full max-w-[74px] max-h-[74px] drop-shadow-md ${
                              isHit ? "animate-bounce" : ""
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                ))}

                {/* Glowing Winning Paylines SVG Overlay */}
                {!isSpinning && winningLineSet.size > 0 && (
                  <svg
                    viewBox="0 0 300 300"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full z-30"
                  >
                    {Array.from(winningLineSet).map((lineIdx) => (
                      <g key={lineIdx}>
                        <path
                          d={PAYLINE_PATHS[lineIdx]}
                          stroke={PAYLINE_COLORS[lineIdx]}
                          strokeWidth="7"
                          strokeLinecap="round"
                          fill="none"
                          opacity="0.38"
                        />
                        <path
                          d={PAYLINE_PATHS[lineIdx]}
                          stroke={PAYLINE_COLORS[lineIdx]}
                          strokeWidth="3"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </g>
                    ))}
                  </svg>
                )}
              </div>
            </div>

            {/* 4th Column: Authentic Multi Hot 5 Bonus Multiplier Reel (1x–5x) */}
            <div className="w-16 sm:w-20 shrink-0 rounded-xl border-2 border-amber-400/90 bg-gradient-to-b from-[#2b0909] via-[#59130f] to-[#2b0909] p-1.5 flex flex-col items-center justify-between shadow-[inset_0_0_18px_rgba(0,0,0,0.7)]">
              <div className="text-[9px] font-black uppercase tracking-wider text-amber-300 text-center leading-tight">
                Bonus
                <br />
                Mult
              </div>
              <div className="flex flex-col gap-1 w-full my-1">
                {[5, 4, 3, 2, 1].map((multVal) => {
                  const active = displayMult === multVal;
                  return (
                    <div
                      key={multVal}
                      className={`h-8 sm:h-9 rounded-lg flex items-center justify-center font-black text-sm sm:text-base tabular-nums border transition-all ${
                        active
                          ? multVal >= 3
                            ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 text-[#3b0a0a] border-white shadow-[0_0_16px_rgba(251,146,60,0.9)] scale-105"
                            : "bg-[#F5B82E] text-[#1c0a05] border-amber-100 shadow-md scale-105"
                          : "bg-black/45 text-amber-200/40 border-amber-500/20"
                      }`}
                    >
                      {multVal}×
                    </div>
                  );
                })}
              </div>
              <div className="text-[9px] font-bold text-amber-200/75 uppercase">
                {spinningCols[3] ? "•••" : "Active"}
              </div>
            </div>
          </div>

          {/* Win / Status Ticker Bar */}
          <div className="relative z-10 min-h-[48px] rounded-xl border border-amber-400/40 bg-black/55 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            {isSpinning ? (
              <span className="text-xs sm:text-sm font-bold text-amber-200 animate-pulse">
                Spinning 5 hot paylines...
              </span>
            ) : result?.outcome === "win" ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-sm sm:text-base font-black text-[#fef08a] tabular-nums">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  {isBigWin ? "HOT BIG WIN!" : "WIN!"} +{currency} {gambleAmount > 0 ? gambleAmount.toFixed(2) : result.payout.toFixed(2)}
                </span>
                <span className="rounded-md bg-orange-600/80 px-2 py-0.5 text-[10px] font-black text-white tabular-nums">
                  {result.winning_lines.length} line{result.winning_lines.length > 1 ? "s" : ""} × {result.bonus_multiplier}×
                </span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-amber-100/75">
                5 fixed paylines · Wild substitutes · Multiplier reel up to 5×
              </span>
            )}

            {/* Gamble X2 Button */}
            {!isSpinning && result?.can_gamble && gambleAmount > 0 && !gambleOpen && (
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAutoRemaining(0);
                    setGambleOpen(true);
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-gradient-to-r from-rose-500 to-orange-500 hover:brightness-110 text-white text-xs font-black tracking-wide shadow animate-pulse whitespace-nowrap"
                >
                  GAMBLE X2
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            <BetAmountControl
              value={betAmount}
              onChange={setBetAmount}
              disabled={isSpinning || autoRemaining > 0}
              maxBet={game.max_bet}
              balance={balance}
              currency={currency}
            />

            {/* Turbo & Autoplay Toggles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTurbo((t) => !t)}
                className={`min-h-[40px] rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                  turbo
                    ? "border-orange-400 bg-orange-500/20 text-orange-700 dark:text-orange-300"
                    : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-300"
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                Turbo {turbo ? "ON" : "OFF"}
              </button>

              {autoRemaining > 0 ? (
                <button
                  type="button"
                  onClick={() => setAutoRemaining(0)}
                  className="min-h-[40px] rounded-xl border border-rose-500/60 bg-rose-500/20 text-rose-700 dark:text-rose-200 text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Stop ({autoRemaining})
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    setAutoRemaining(10);
                    void runSpin();
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5 hover:border-[#F5B82E] disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Auto ×10
                </button>
              )}
            </div>

            {/* Compact Summary Box */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2">
                <div className="text-[10px] font-bold uppercase text-slate-400">Lines</div>
                <div className="text-sm font-black text-slate-900 dark:text-white">5</div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2">
                <div className="text-[10px] font-bold uppercase text-slate-400">Line Bet</div>
                <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                  {(betAmount / 5).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-[#243558] p-2">
                <div className="text-[10px] font-bold uppercase text-slate-400">Max Mult</div>
                <div className="text-sm font-black text-amber-600 dark:text-[#F5B82E]">400×</div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isSpinning || gambleOpen}
            onClick={() => void runSpin()}
            className="w-full min-h-[56px] rounded-xl bg-gradient-to-b from-[#ffca4e] via-[#F5B82E] to-[#d99b16] hover:brightness-105 text-[#1a0b02] text-base sm:text-lg font-black flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(245,184,46,0.35)] transition active:scale-[0.98] disabled:opacity-60"
          >
            <Play className="h-5 w-5 fill-current" />
            {isSpinning ? "SPINNING..." : `SPIN · ${currency} ${betAmount.toFixed(2)}`}
          </button>
        </div>
      </div>

      {/* X2 Gamble Double-Up Modal */}
      {gambleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border-2 border-[#F5B82E] bg-gradient-to-b from-[#2c0d11] to-[#0f172a] p-5 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-[#F5B82E]">DOUBLE UP X2</h2>
                <p className="text-xs text-slate-300">
                  Guess Red or Black · Step {gambleSteps} / 5
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGambleOpen(false)}
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                aria-label="Collect and close gamble"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-black/40 border border-amber-400/35 px-3 py-2 tabular-nums">
              <div>
                <div className="text-[10px] uppercase text-slate-400 font-bold">Risking</div>
                <div className="text-base font-black text-white">{currency} {gambleAmount.toFixed(2)}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Win X2</div>
                <div className="text-base font-black text-emerald-400">
                  {currency} {(gambleAmount * 2).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Playing Card */}
            <div className="flex flex-col items-center justify-center py-2">
              {gambleCard ? (
                <div
                  className={`h-36 w-24 rounded-xl border-2 border-slate-200 bg-white flex flex-col items-center justify-center shadow-xl ${
                    gambleCard.card_color === "red" ? "text-rose-600" : "text-slate-900"
                  }`}
                >
                  <span className="text-3xl font-black leading-none">{gambleCard.card_rank}</span>
                  <span className="text-4xl leading-none mt-1">{SUIT_GLYPHS[gambleCard.card_suit]}</span>
                </div>
              ) : (
                <div className="h-36 w-24 rounded-xl border-2 border-amber-300 bg-gradient-to-br from-rose-700 via-amber-600 to-rose-900 flex items-center justify-center shadow-xl animate-pulse">
                  <Flame className="h-10 w-10 text-amber-200" />
                </div>
              )}

              {gambleHistory.length > 0 && (
                <div className="flex items-center gap-1.5 mt-3">
                  {gambleHistory.map((c, idx) => (
                    <span
                      key={idx}
                      className={`h-7 px-1.5 rounded border border-slate-300 bg-white text-xs font-black flex items-center ${
                        c.color === "red" ? "text-rose-600" : "text-slate-900"
                      }`}
                    >
                      {c.rank}{SUIT_GLYPHS[c.suit]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={gambleBusy || gambleAmount <= 0}
                onClick={() => void handleGamblePick("red")}
                className="min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-black shadow disabled:opacity-50"
              >
                ♥ ♦ RED
              </button>
              <button
                type="button"
                disabled={gambleBusy || gambleAmount <= 0}
                onClick={() => void handleGamblePick("black")}
                className="min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-500 text-white text-sm font-black shadow disabled:opacity-50"
              >
                ♣ ♠ BLACK
              </button>
            </div>

            <button
              type="button"
              onClick={() => setGambleOpen(false)}
              className="w-full min-h-[42px] rounded-xl border border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs font-extrabold"
            >
              COLLECT {currency} {gambleAmount.toFixed(2)}
            </button>
          </div>
        </div>
      )}

      {/* Paytable Modal */}
      {showPaytable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/60 bg-[#131D33] p-5 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#F5B82E]">Multi Hot 5 · Paytable (3 in a line)</h2>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                aria-label="Close paytable"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Line payouts multiply your <strong>line bet (Total Bet ÷ 5)</strong>, then multiply by the active <strong>1×–5× Bonus Reel</strong>.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PAYTABLE.map((row) => (
                <div
                  key={row.symbol}
                  className="flex items-center gap-2 rounded-xl border border-[#243558] bg-[#0E1628] px-2.5 py-1.5"
                >
                  <MultiHotSymbol symbol={row.symbol} className="h-9 w-9 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-bold text-white truncate">{row.name}</div>
                    <div className="text-[11px] font-black text-[#F5B82E] tabular-nums">{row.mult}</div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowPaytable(false)}
              className="w-full min-h-[42px] rounded-xl bg-[#F5B82E] text-[#0B1221] text-sm font-black"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </CasinoGameShell>
  );
}
