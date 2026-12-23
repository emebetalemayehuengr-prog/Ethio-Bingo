import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Coins,
  FastForward,
  Hexagon,
  Home,
  Info,
  Maximize2,
  Menu,
  Play,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
  Wallet as WalletIcon,
  X,
} from "lucide-react";
import { useWallet } from "../../../hooks/useWallet";
import {
  casinoApi,
  CasinoApiError,
  createIdempotencyKey,
  type JuicyBonusState,
  type JuicySunCell,
  type JuicySymbol,
  type JuicyWinningLine,
} from "../../../lib/casinoApi";
import { playFx } from "../../../lib/soundFx";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../../../types";
import { JuicyFruitSymbol } from "./JuicyFruitsSymbols";

type Props = {
  game: CasinoGame;
  history: CasinoRoundLog[];
  onRoundComplete: () => void;
  onBack: () => void;
  onGoHome?: () => void;
};

const BET_STEPS = [
  0.1, 0.2, 0.4, 0.6, 0.8, 1.0, 1.6, 2.0, 4.0, 6.0, 8.0, 10.0,
  16.0, 20.0, 30.0, 40.0, 50.0, 100.0, 160.0, 200.0, 500.0,
];

const AUTO_SPINS_OPTIONS: Array<number | "inf"> = [25, 50, 75, 100, 200, 500, 750, "inf"];

const PAYLINES: Array<Array<[number, number]>> = [
  [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]],
  [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0]],
  [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2]],
  [[0, 1], [1, 0], [2, 0], [3, 0], [4, 1]],
  [[0, 1], [1, 2], [2, 2], [3, 2], [4, 1]],
  [[0, 0], [1, 0], [2, 1], [3, 2], [4, 2]],
  [[0, 2], [1, 2], [2, 1], [3, 0], [4, 0]],
  [[0, 1], [1, 2], [2, 1], [3, 0], [4, 1]],
];

const PAYLINE_COLORS = [
  "#facc15", "#38bdf8", "#f43f5e", "#4ade80", "#fb923c",
  "#c084fc", "#2dd4bf", "#f472b6", "#a3e635", "#fde047",
];

const PAYTABLE_MULTS: Array<{
  symbol: "SEVEN" | "BAR" | "WATERMELON" | "GRAPES" | "PLUM" | "ORANGE" | "LEMON" | "CHERRY";
  5: number;
  4: number;
  3: number;
}> = [
  { symbol: "SEVEN", 5: 50, 4: 15, 3: 4 },
  { symbol: "BAR", 5: 30, 4: 10, 3: 3 },
  { symbol: "WATERMELON", 5: 18, 4: 6, 3: 2 },
  { symbol: "GRAPES", 5: 15, 4: 5, 3: 1.5 },
  { symbol: "PLUM", 5: 9, 4: 3, 3: 1 },
  { symbol: "ORANGE", 5: 9, 4: 3, 3: 1 },
  { symbol: "LEMON", 5: 9, 4: 3, 3: 1 },
  { symbol: "CHERRY", 5: 9, 4: 3, 3: 1 },
];

const FILLER_SYMBOLS: JuicySymbol[] = [
  "CHERRY", "LEMON", "ORANGE", "PLUM", "GRAPES", "WATERMELON", "BAR", "SEVEN",
];

function randomFiller(): JuicySymbol {
  return FILLER_SYMBOLS[Math.floor(Math.random() * FILLER_SYMBOLS.length)];
}

function generateRandomBoard(): JuicySymbol[][] {
  let scatters = 0;
  return Array.from({ length: 5 }, (_, col) => {
    let colHasScatter = false;
    return Array.from({ length: 3 }, () => {
      if ((col === 1 || col === 2 || col === 3) && !colHasScatter && scatters < 2 && Math.random() < 0.14) {
        colHasScatter = true;
        scatters += 1;
        return "SCATTER";
      }
      return randomFiller();
    });
  });
}

function isValidReelsGrid(value: unknown): value is JuicySymbol[][] {
  if (!Array.isArray(value) || value.length !== 5) return false;
  return value.every((col) => Array.isArray(col) && col.length === 3 && col.every((s) => typeof s === "string"));
}

const LAST_STATE_CACHE_KEY = "jf_sunshine_rich_last_state_v1";

type CachedDisplayState = {
  reels: JuicySymbol[][];
  sun_values: Record<string, number>;
  winning_lines: JuicyWinningLine[];
  bet_amount: number;
  payout: number;
  round_id: string | null;
};

function readCachedDisplayState(): CachedDisplayState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_STATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedDisplayState>;
    if (!isValidReelsGrid(parsed.reels)) return null;
    return {
      reels: parsed.reels,
      sun_values: parsed.sun_values && typeof parsed.sun_values === "object" ? parsed.sun_values : {},
      winning_lines: Array.isArray(parsed.winning_lines) ? parsed.winning_lines : [],
      bet_amount: typeof parsed.bet_amount === "number" && Number.isFinite(parsed.bet_amount) ? parsed.bet_amount : 1.0,
      payout: typeof parsed.payout === "number" && Number.isFinite(parsed.payout) ? parsed.payout : 0,
      round_id: typeof parsed.round_id === "string" ? parsed.round_id : null,
    };
  } catch {
    return null;
  }
}

function writeCachedDisplayState(state: CachedDisplayState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_STATE_CACHE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota/privacy errors
  }
}

function formatEtb(value: number): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function paylineSvgPath(coords: Array<[number, number]>): string {
  // 500 x 300 viewBox: col center = col * 100 + 50, row center = row * 100 + 50
  return coords
    .map(([c, r], idx) => `${idx === 0 ? "M" : "L"} ${c * 100 + 50} ${r * 100 + 50}`)
    .join(" ");
}

function MiniPaylineGrid({ lineIndex, coords }: { lineIndex: number; coords: Array<[number, number]> }) {
  const active = new Set(coords.map(([c, r]) => `${c}-${r}`));
  return (
    <div className="flex items-center gap-2">
      <span className="w-5 text-right text-sm font-bold text-slate-200 tabular-nums">{lineIndex + 1}</span>
      <div className="grid grid-cols-5 gap-1">
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3, 4].map((col) => {
            const on = active.has(`${col}-${row}`);
            return (
              <span
                key={`${row}-${col}`}
                className={`h-3.5 w-3.5 rounded-[3px] ${
                  on ? "bg-gradient-to-b from-[#fef08a] to-[#eab308] shadow-[0_0_6px_rgba(250,204,21,0.5)]" : "bg-[#2c273b]"
                }`}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}

export function JuicyFruitsGame({ game, onRoundComplete, onBack, onGoHome }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const displayCurrency = currency || "ETB";

  // Brief splash preloader matching screenshot
  const [splashProgress, setSplashProgress] = useState(0);
  const [showSplash, setShowSplash] = useState(true);

  const [initialCache] = useState<CachedDisplayState | null>(() => readCachedDisplayState());

  const [betAmount, setBetAmount] = useState(() => initialCache?.bet_amount ?? 1.0);
  const [draftBet, setDraftBet] = useState(() => initialCache?.bet_amount ?? 1.0);

  const [reels, setReels] = useState<JuicySymbol[][]>(() => initialCache?.reels ?? generateRandomBoard());
  const [sunValues, setSunValues] = useState<Record<string, number>>(() => initialCache?.sun_values ?? {});
  const [winningLines, setWinningLines] = useState<JuicyWinningLine[]>(() => initialCache?.winning_lines ?? []);
  const [activeWinAmount, setActiveWinAmount] = useState<number>(() => initialCache?.payout ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [roundId, setRoundId] = useState<string | null>(() => initialCache?.round_id ?? null);

  // Reel animation state per column (0..4)
  const [spinningCols, setSpinningCols] = useState<boolean[]>([false, false, false, false, false]);
  const [landingCols, setLandingCols] = useState<boolean[]>([false, false, false, false, false]);
  const [reelOffsets, setReelOffsets] = useState<number[]>([0, 0, 0, 0, 0]);
  const [stripFillers, setStripFillers] = useState<JuicySymbol[][]>(() =>
    Array.from({ length: 5 }, () => Array.from({ length: 8 }, randomFiller)),
  );
  const [anticipationCol, setAnticipationCol] = useState<number | null>(null);

  const [isSpinning, setIsSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [soundOn, setSoundOn] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem("casino_sound_enabled") !== "0";
    } catch {
      return true;
    }
  });
  const [quickSpinIntro, setQuickSpinIntro] = useState(true);

  // Bonus state (Free Spins or Hold & Spin)
  const [bonus, setBonus] = useState<JuicyBonusState | null>(null);
  const [bonusBanner, setBonusBanner] = useState<string | null>(null);

  // Autoplay state
  const [autoRemaining, setAutoRemaining] = useState<number | "inf">(0);
  const [draftAutoCount, setDraftAutoCount] = useState<number | "inf">(25);
  const [autoLossLimit, setAutoLossLimit] = useState(false);
  const [autoStopWin, setAutoStopWin] = useState(false);
  const [autoStopBonus, setAutoStopBonus] = useState(true);
  const autoStartBalanceRef = useRef<number>(balance);

  // Sheets / modals
  const [openSheet, setOpenSheet] = useState<null | "bet" | "auto" | "menu">(null);
  const [menuTab, setMenuTab] = useState<"paytable" | "rules" | "settings">("paytable");
  const [clockText, setClockText] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });

  const isSpinningRef = useRef(false);
  const hasSpunRef = useRef(false);
  const reelsRef = useRef<JuicySymbol[][]>(reels);
  const balanceRef = useRef(balance);
  const betRef = useRef(betAmount);
  const turboRef = useRef(turbo);
  const bonusRef = useRef<JuicyBonusState | null>(bonus);
  const tickTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { reelsRef.current = reels; }, [reels]);
  useEffect(() => { balanceRef.current = balance; }, [balance]);
  useEffect(() => { betRef.current = betAmount; }, [betAmount]);
  useEffect(() => { turboRef.current = turbo; }, [turbo]);
  useEffect(() => { bonusRef.current = bonus; }, [bonus]);

  // Brief splash bar animation
  useEffect(() => {
    let p = 0;
    const t = window.setInterval(() => {
      p += 18;
      setSplashProgress(Math.min(100, p));
      if (p >= 100) {
        window.clearInterval(t);
        window.setTimeout(() => setShowSplash(false), 120);
      }
    }, 55);
    return () => window.clearInterval(t);
  }, []);

  // Live clock in bottom footer
  useEffect(() => {
    const t = window.setInterval(() => {
      const d = new Date();
      setClockText(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      if (tickTimerRef.current) window.clearInterval(tickTimerRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, []);

  // Hydrate random first-time position or revisit where user left off from server
  useEffect(() => {
    let cancelled = false;
    casinoApi
      .juicyGetState()
      .then((state) => {
        if (cancelled || hasSpunRef.current) return;
        if (isValidReelsGrid(state.reels)) {
          setReels(state.reels);
          setSunValues(state.sun_values ?? {});
          setWinningLines(state.winning_lines ?? []);
          setBetAmount(state.bet_amount || 1.0);
          setDraftBet(state.bet_amount || 1.0);
          setActiveWinAmount(state.payout || 0);
          setRoundId(state.round_id ?? null);
          writeCachedDisplayState({
            reels: state.reels,
            sun_values: state.sun_values ?? {},
            winning_lines: state.winning_lines ?? [],
            bet_amount: state.bet_amount || 1.0,
            payout: state.payout || 0,
            round_id: state.round_id ?? null,
          });
        }
        if (state.bonus?.active) {
          setBonus(state.bonus);
          setBonusBanner(
            state.bonus.type === "free_spins"
              ? `RESUMED FREE SPINS · ${state.bonus.free_spins_remaining ?? 0} LEFT`
              : `RESUMED HOLD & SPIN · ${state.bonus.respins_remaining ?? 0} RE-SPINS LEFT`,
          );
        }
        if (typeof state.new_balance === "number") {
          syncServerBalance(state.new_balance);
        }
      })
      .catch(() => {
        // Keep cached or random local display board visible if network is momentarily unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [syncServerBalance]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("casino_sound_enabled", next ? "1" : "0");
      } catch {
        // ignore storage error
      }
    }
  };

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
      void containerRef.current.requestFullscreen().catch(() => undefined);
    } else if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => undefined);
    }
  };

  const lockedSunMap = useMemo(() => {
    const map = new Map<string, JuicySunCell>();
    if (bonus?.type === "hold_spin" && bonus.locked_suns) {
      for (const cell of bonus.locked_suns) {
        map.set(`${cell.col}-${cell.row}`, cell);
      }
    }
    return map;
  }, [bonus]);

  const winningCoordSet = useMemo(() => {
    const s = new Set<string>();
    if (!isSpinning) {
      for (const wl of winningLines) {
        for (const [c, r] of wl.coords) s.add(`${c}-${r}`);
      }
    }
    return s;
  }, [isSpinning, winningLines]);

  const runReelStopSequence = useCallback(
    async (
      targetReels: JuicySymbol[][],
      nextSunValues: Record<string, number>,
      hasSuspense: boolean,
    ) => {
      let activeMask = [true, true, true, true, true];
      setSpinningCols([true, true, true, true, true]);
      setLandingCols([false, false, false, false, false]);
      setReelOffsets([0, 0, 0, 0, 0]);
      setAnticipationCol(null);

      // Continuous high-speed smooth vertical strip motion
      tickTimerRef.current = window.setInterval(() => {
        setReelOffsets((prev) => prev.map((off, idx) => (activeMask[idx] ? (off + 46) % 240 : 0)));
        setStripFillers((prev) =>
          prev.map((col, idx) => (activeMask[idx] ? [randomFiller(), ...col.slice(0, 7)] : col)),
        );
      }, turboRef.current ? 30 : 38);

      const baseDelay = turboRef.current ? 70 : 175;
      const initialWait = turboRef.current ? 90 : 280;
      await new Promise((r) => setTimeout(r, initialWait));

      for (let col = 0; col < 5; col++) {
        if (!turboRef.current && hasSuspense && col >= 3) {
          setAnticipationCol(col);
          await new Promise((r) => setTimeout(r, 420));
        } else if (col > 0) {
          await new Promise((r) => setTimeout(r, baseDelay));
        }

        activeMask = activeMask.map((v, i) => (i === col ? false : v));
        setReels((prev) => prev.map((c, i) => (i === col ? targetReels[col] : c)));
        setSpinningCols([...activeMask]);
        setReelOffsets((prev) => prev.map((o, i) => (i === col ? 0 : o)));
        setLandingCols((prev) => prev.map((l, i) => (i === col ? true : l)));
        playFx("peg", col * 2);

        window.setTimeout(() => {
          setLandingCols((prev) => prev.map((l, i) => (i === col ? false : l)));
        }, 260);
      }

      setAnticipationCol(null);
      setSunValues(nextSunValues);

      if (tickTimerRef.current) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    },
    [],
  );

  const handleSpin = useCallback(async () => {
    if (isSpinningRef.current) return;
    hasSpunRef.current = true;
    setError(null);
    setBonusBanner(null);

    const activeBonus = bonusRef.current;

    // 1. HOLD & SPIN RE-SPIN MODE
    if (activeBonus?.active && activeBonus.type === "hold_spin") {
      isSpinningRef.current = true;
      setIsSpinning(true);
      playFx("tick");
      try {
        await new Promise((r) => setTimeout(r, turboRef.current ? 260 : 580));
        const res = await casinoApi.juicyRespin(activeBonus.round_id, createIdempotencyKey());
        syncServerBalance(res.new_balance);
        setBonus(res.bonus);
        const nextSuns: Record<string, number> = {};
        for (const cell of res.bonus.locked_suns ?? []) {
          nextSuns[`${cell.col}-${cell.row}`] = cell.value;
        }
        setSunValues(nextSuns);
        writeCachedDisplayState({
          reels: reelsRef.current,
          sun_values: nextSuns,
          winning_lines: [],
          bet_amount: betRef.current,
          payout: res.bonus_payout,
          round_id: res.round_id,
        });
        if (res.landed_new_sun) {
          playFx("gem");
        } else {
          playFx("tick");
        }
        if (!res.bonus.active) {
          setActiveWinAmount(res.bonus_payout);
          setBonusBanner(`SUN BONUS COMPLETE · +${displayCurrency} ${formatEtb(res.bonus_payout)}`);
          playFx("win");
          onRoundComplete();
          window.setTimeout(() => {
            setBonus(null);
          }, 1800);
        }
      } catch (err) {
        setError(err instanceof CasinoApiError ? err.message : "Respin failed.");
      } finally {
        isSpinningRef.current = false;
        setIsSpinning(false);
      }
      return;
    }

    // 2. FREE SPINS MODE (Zero Cost!)
    if (activeBonus?.active && activeBonus.type === "free_spins") {
      isSpinningRef.current = true;
      setIsSpinning(true);
      setWinningLines([]);
      playFx("tick");
      try {
        const res = await casinoApi.juicyFreeSpin(activeBonus.round_id, createIdempotencyKey());
        await runReelStopSequence(res.reels, {}, false);
        setWinningLines(res.winning_lines);
        setActiveWinAmount(res.payout);
        setBonus(res.bonus);
        syncServerBalance(res.new_balance);
        writeCachedDisplayState({
          reels: res.reels,
          sun_values: {},
          winning_lines: res.winning_lines,
          bet_amount: betRef.current,
          payout: res.payout,
          round_id: res.round_id,
        });
        if (res.payout > 0) playFx("win");
        if (!res.bonus.active) {
          setBonusBanner(
            `FREE SPINS COMPLETE · TOTAL +${displayCurrency} ${formatEtb(res.bonus.free_spins_win ?? 0)}`,
          );
          onRoundComplete();
          window.setTimeout(() => setBonus(null), 2000);
        }
      } catch (err) {
        setError(err instanceof CasinoApiError ? err.message : "Free spin failed.");
      } finally {
        isSpinningRef.current = false;
        setIsSpinning(false);
      }
      return;
    }

    // 3. NORMAL MAIN GAME SPIN
    const currentBet = betRef.current;
    if (currentBet > balanceRef.current + 1e-9) {
      setError("Insufficient balance.");
      setAutoRemaining(0);
      return;
    }

    isSpinningRef.current = true;
    setIsSpinning(true);
    setWinningLines([]);
    setActiveWinAmount(0);
    setBonus(null);
    playFx("tick");

    try {
      const res = await casinoApi.juicySpin(currentBet, createIdempotencyKey());
      const hasSuspense = res.scatter_count >= 2 || res.sun_count >= 2;
      await runReelStopSequence(res.reels, res.sun_values, hasSuspense);

      setWinningLines(res.winning_lines);
      setActiveWinAmount(res.payout);
      setRoundId(res.round_id);
      setProof(res.provably_fair);
      syncServerBalance(res.new_balance);
      writeCachedDisplayState({
        reels: res.reels,
        sun_values: res.sun_values ?? {},
        winning_lines: res.winning_lines ?? [],
        bet_amount: res.bet_amount,
        payout: res.payout,
        round_id: res.round_id,
      });

      if (res.bonus?.active) {
        setBonus(res.bonus);
        if (autoStopBonus) setAutoRemaining(0);
        if (res.bonus.type === "free_spins") {
          setBonusBanner("7 FREE SPINS TRIGGERED! Wilds active on reels 2, 3 & 4!");
        } else {
          setBonusBanner("HOLD & SPIN BONUS! 3 Re-spins triggered!");
        }
        playFx("win");
      } else if (res.payout > 0) {
        playFx("win");
        if (autoStopWin && res.payout >= currentBet * 5) setAutoRemaining(0);
      } else {
        playFx("loss");
      }

      if (autoLossLimit && res.new_balance <= autoStartBalanceRef.current - currentBet * 10) {
        setAutoRemaining(0);
      }

      onRoundComplete();
    } catch (err) {
      setSpinningCols([false, false, false, false, false]);
      setAutoRemaining(0);
      setError(err instanceof CasinoApiError ? err.message : "Spin failed. Please try again.");
    } finally {
      isSpinningRef.current = false;
      setIsSpinning(false);
    }
  }, [
    autoLossLimit,
    autoStopBonus,
    autoStopWin,
    displayCurrency,
    onRoundComplete,
    runReelStopSequence,
    syncServerBalance,
  ]);

  // Autoplay scheduler
  useEffect(() => {
    const hasAuto = autoRemaining === "inf" || autoRemaining > 0;
    if (hasAuto && !isSpinning && !openSheet && !bonus?.active) {
      const wait = winningLines.length > 0 ? 1100 : turbo ? 220 : 520;
      autoTimerRef.current = window.setTimeout(() => {
        if (autoRemaining !== "inf") {
          setAutoRemaining((n) => (typeof n === "number" ? Math.max(0, n - 1) : 0));
        }
        void handleSpin();
      }, wait);
      return () => {
        if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      };
    }
  }, [autoRemaining, isSpinning, openSheet, bonus, winningLines.length, turbo, handleSpin]);

  const maxWinForDraft = (draftBet * 466).toFixed(2);
  const isHoldSpin = bonus?.active && bonus.type === "hold_spin";
  const isFreeSpins = bonus?.active && bonus.type === "free_spins";
  const autoActive = autoRemaining === "inf" || autoRemaining > 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[460px] mx-auto min-h-[calc(100dvh-76px)] sm:min-h-[760px] sm:rounded-3xl overflow-hidden flex flex-col justify-between shadow-2xl border border-[#253263]/70 select-none"
      style={{
        background:
          "radial-gradient(circle at 50% 34%, rgba(251, 146, 60, 0.42) 0%, rgba(16, 28, 82, 0.92) 32%, #060b26 72%, #04071c 100%)",
      }}
    >
      {/* Subtle Starry Sky Dots */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.65) 1px, transparent 1.2px), radial-gradient(circle, rgba(165,180,252,0.5) 1px, transparent 1.2px)",
          backgroundSize: "90px 90px, 140px 140px",
          backgroundPosition: "12px 18px, 44px 66px",
        }}
      />

      {/* Brief Splash Preloader (styled cleanly as 40bingo Originals) */}
      {showSplash && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[linear-gradient(160deg,#1b4157,#0c2233_65%,#071521)] p-6 text-white">
          <div className="grid grid-cols-3 gap-1.5 mb-8 opacity-95">
            {["4", "0", "★", "B", "I", "N", "G", "O", "!"].map((ch, idx) => (
              <span
                key={idx}
                className="h-12 w-12 rounded-xl bg-white text-[#0f293b] text-2xl font-black flex items-center justify-center shadow-lg"
              >
                {ch}
              </span>
            ))}
          </div>
          <div className="text-center mb-6">
            <div className="text-xl font-black text-[#fef08a] tracking-wide">
              Juicy Fruits Sunshine Rich
            </div>
            <div className="text-xs text-slate-300 mt-1">40bingo Originals · {game.code || "SLOTS-03"}</div>
          </div>
          <div className="w-64">
            <div className="text-center text-xs font-semibold text-slate-200 mb-2">Loading...</div>
            <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-100"
                style={{ width: `${splashProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top Subtle Back Button */}
      <div className="relative z-20 flex items-center justify-between px-3 pt-2.5">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-2.5 rounded-full bg-black/40 border border-white/15 text-slate-100 text-xs font-bold inline-flex items-center gap-1 hover:border-[#F5B82E] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Lobby
        </button>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-black/40 border border-amber-400/35 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-300">
            {roundId ?? (game.code || "SLOTS-03")}
          </span>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute sound" : "Enable sound"}
            className="h-8 w-8 rounded-full bg-black/40 border border-white/15 text-slate-100 flex items-center justify-center hover:border-[#F5B82E]"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
          </button>
        </div>
      </div>

      {/* Main Centered Cabinet Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-1.5 sm:px-3 py-2">
        {/* Sunrise Corona Glow right behind Title */}
        <div className="pointer-events-none relative w-full flex flex-col items-center mb-1">
          <div className="pointer-events-none absolute -top-12 h-36 w-72 rounded-full bg-[radial-gradient(circle,rgba(254,249,195,0.92)_0%,rgba(251,146,60,0.68)_35%,rgba(234,88,12,0)_72%)] blur-md" />
          {/* Glossy Juicy Fruits Sunshine Rich Title Emblem */}
          <div className="relative z-20 flex items-center justify-center gap-2 flex-wrap px-2 pb-1">
            <div className="relative leading-none pr-1">
              <span
                className="text-4xl sm:text-[46px] font-black tracking-tight text-[#ef4444]"
                style={{
                  WebkitTextStroke: "2px #fef08a",
                  textShadow: "0 4px 12px rgba(0,0,0,0.85), 0 0 18px rgba(249,115,22,0.7)",
                }}
              >
                Juicy
              </span>
              <span
                className="absolute right-0 -bottom-2 text-sm sm:text-base font-black italic text-[#fde047]"
                style={{
                  WebkitTextStroke: "0.7px #7f1d1d",
                  textShadow: "0 2px 6px rgba(0,0,0,0.9)",
                }}
              >
                Fruits
              </span>
            </div>
            <span
              className="text-xl sm:text-[26px] font-black italic text-[#fbbf24] tracking-tight"
              style={{
                WebkitTextStroke: "0.9px #9a3412",
                textShadow: "0 3px 10px rgba(0,0,0,0.85), 0 0 16px rgba(251,191,36,0.65)",
              }}
            >
              Sunshine Rich
            </span>
          </div>
        </div>

        {/* Bonus Status Chip */}
        {(isFreeSpins || isHoldSpin || bonusBanner) && (
          <div className="relative z-30 mb-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 border border-yellow-200 text-[#1a0702] text-xs font-black tracking-wide shadow-lg animate-pulse text-center">
            {bonusBanner
              ? bonusBanner
              : isFreeSpins
                ? `FREE SPINS: ${bonus?.free_spins_remaining ?? 0} / ${bonus?.free_spins_total ?? 7} · WIN ${displayCurrency} ${formatEtb(bonus?.free_spins_win ?? 0)}`
                : `HOLD & SPIN · RE-SPINS: ${bonus?.respins_remaining ?? 0} · TOTAL ${displayCurrency} ${formatEtb(bonus?.bonus_total ?? 0)}`}
          </div>
        )}

        {/* Brushed Gold 5×3 Reel Frame */}
        <div
          className={`relative w-full rounded-[14px] p-[4px] transition-all ${
            anticipationCol !== null || isHoldSpin || isFreeSpins
              ? "bg-gradient-to-b from-[#fef9c3] via-[#f59e0b] to-[#ea580c] shadow-[0_0_28px_rgba(251,191,36,0.65)]"
              : "bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309] shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
          }`}
        >
          <div className="relative rounded-[10px] bg-[#040a21] overflow-hidden grid grid-cols-5 divide-x divide-[#253a7a]/75">
            {/* Subtle top/bottom drum sheen */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/65 to-transparent z-20" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/65 to-transparent z-20" />

            {[0, 1, 2, 3, 4].map((colIdx) => {
              const colSpinning = spinningCols[colIdx];
              const colLanding = landingCols[colIdx];
              const isAntic = anticipationCol === colIdx;
              return (
                <div
                  key={colIdx}
                  className={`relative h-[234px] sm:h-[270px] overflow-hidden ${
                    isAntic ? "bg-amber-500/15" : "bg-[linear-gradient(180deg,#03091f_0%,#091642_50%,#03091f_100%)]"
                  }`}
                >
                  {colSpinning ? (
                    <div
                      className="flex flex-col will-change-transform blur-[1px]"
                      style={{
                        transform: `translateY(${-160 + reelOffsets[colIdx]}px)`,
                      }}
                    >
                      {stripFillers[colIdx].map((sym, sIdx) => (
                        <div
                          key={sIdx}
                          className="h-[78px] sm:h-[90px] w-full shrink-0 flex items-center justify-center p-1"
                        >
                          <JuicyFruitSymbol
                            symbol={sym}
                            className="w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] max-w-full max-h-full shrink-0 block"
                            compact
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      className={`flex flex-col h-full w-full transition-transform ${
                        colLanding ? "duration-200 ease-out" : ""
                      }`}
                      style={
                        colLanding
                          ? { animation: "juicyReelBounce 0.24s cubic-bezier(0.22, 1.35, 0.36, 1)" }
                          : undefined
                      }
                    >
                      {[0, 1, 2].map((rowIdx) => {
                        const coordKey = `${colIdx}-${rowIdx}`;
                        const lockedSun = lockedSunMap.get(coordKey);
                        const sym = lockedSun ? lockedSun.kind : (reels[colIdx]?.[rowIdx] ?? "CHERRY");
                        const sunVal = lockedSun ? lockedSun.value : sunValues[coordKey];
                        const isHit = winningCoordSet.has(coordKey);
                        const dimmedInHold = isHoldSpin && !lockedSun;

                        return (
                          <div
                            key={rowIdx}
                            className={`relative flex-1 min-h-[78px] sm:min-h-[90px] w-full flex items-center justify-center p-1 transition ${
                              isHit
                                ? "bg-amber-400/20 shadow-[inset_0_0_16px_rgba(250,204,21,0.7)] z-10"
                                : ""
                            } ${dimmedInHold ? "opacity-25 grayscale" : ""}`}
                          >
                            {isHoldSpin && !lockedSun ? (
                              <div className="h-12 w-12 rounded-full border border-dashed border-amber-400/25" />
                            ) : (
                              <JuicyFruitSymbol
                                symbol={sym}
                                value={sym === "CASH_SUN" || sym === "ADD_SUN" || sym === "COLLECT_SUN" ? sunVal : undefined}
                                className={`w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] max-w-full max-h-full shrink-0 block drop-shadow-md ${
                                  isHit ? "scale-105 animate-pulse" : ""
                                } ${lockedSun ? "scale-105" : ""}`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Glowing Winning Payline Traces Overlay */}
            {!isSpinning && winningLines.length > 0 && (
              <svg
                viewBox="0 0 500 300"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full z-30"
              >
                {winningLines.map((wl) => {
                  const fullCoords = PAYLINES[wl.line_index] ?? wl.coords;
                  const pathD = paylineSvgPath(fullCoords);
                  const col = PAYLINE_COLORS[wl.line_index % PAYLINE_COLORS.length];
                  return (
                    <g key={wl.line_index}>
                      <path d={pathD} stroke={col} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.35" />
                      <path d={pathD} stroke={col} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Win Readout Strip */}
        <div className="h-9 mt-2 flex items-center justify-center">
          {error ? (
            <span className="rounded-full bg-rose-950/90 border border-rose-500/60 px-3 py-1 text-xs font-bold text-rose-200">
              {error}
            </span>
          ) : !isSpinning && activeWinAmount > 0 ? (
            <span className="rounded-full bg-gradient-to-r from-amber-500/25 via-yellow-400/35 to-amber-500/25 border border-yellow-300/75 px-4 py-1 text-sm font-black text-[#fef08a] tabular-nums shadow">
              WIN {displayCurrency} {formatEtb(activeWinAmount)}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-indigo-200/70">
              {isHoldSpin
                ? "Landing any Sun resets Re-spins to 3!"
                : isFreeSpins
                  ? "Wilds active on reels 2, 3 & 4!"
                  : "10 Fixed Paylines · Max Win 466×"}
            </span>
          )}
        </div>
      </div>

      {/* Bottom 5-Button Purple & Gold Control Dock (matches screenshot exactly!) */}
      <div className="relative z-20 px-2 pb-2 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* Menu Pill */}
          <button
            type="button"
            onClick={() => {
              setMenuTab("paytable");
              setOpenSheet("menu");
            }}
            aria-label="Paytable and rules"
            className="h-12 w-14 rounded-r-full -ml-2 pl-2 bg-gradient-to-b from-[#4c3096] to-[#2e1b63] border border-l-0 border-indigo-400/35 text-white flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 transition"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Bet Settings Circle */}
          <button
            type="button"
            disabled={isSpinning || Boolean(bonus?.active)}
            onClick={() => {
              setDraftBet(betAmount);
              setOpenSheet("bet");
            }}
            aria-label="Bet settings"
            className="h-12 w-12 rounded-full bg-gradient-to-b from-[#4c3096] to-[#2e1b63] border border-indigo-300/40 text-white flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-50 transition"
          >
            <Coins className="h-5 w-5" />
          </button>

          {/* Center Hero Gold/Purple Spin Button */}
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => {
              if (autoActive && !bonus?.active) {
                setAutoRemaining(0);
              } else {
                void handleSpin();
              }
            }}
            aria-label="Spin reels"
            className={`relative h-[86px] w-[86px] rounded-full bg-gradient-to-b from-[#5d33b8] via-[#402287] to-[#24134f] border-[3.5px] border-[#eab308] text-[#fef08a] flex items-center justify-center shadow-[0_0_24px_rgba(234,179,8,0.42)] hover:brightness-110 active:scale-95 transition ${
              isSpinning ? "opacity-90" : ""
            }`}
          >
            {isHoldSpin ? (
              <div className="text-center leading-none">
                <div className="text-2xl font-black tabular-nums">{bonus?.respins_remaining ?? 0}</div>
                <div className="text-[8px] font-bold uppercase tracking-wider">Respin</div>
              </div>
            ) : isFreeSpins ? (
              <div className="text-center leading-none">
                <div className="text-2xl font-black tabular-nums">{bonus?.free_spins_remaining ?? 0}</div>
                <div className="text-[8px] font-bold uppercase tracking-wider">Free</div>
              </div>
            ) : autoActive ? (
              <div className="text-center leading-none">
                <div className="text-lg font-black tabular-nums">
                  {autoRemaining === "inf" ? "∞" : autoRemaining}
                </div>
                <div className="text-[9px] font-bold uppercase">Stop</div>
              </div>
            ) : (
              <RotateCw className={`h-11 w-11 stroke-[2.6] ${isSpinning ? "animate-spin" : ""}`} />
            )}
          </button>

          {/* Autoplay Circle */}
          <button
            type="button"
            disabled={Boolean(bonus?.active)}
            onClick={() => {
              if (autoActive) {
                setAutoRemaining(0);
              } else {
                setDraftAutoCount(25);
                setOpenSheet("auto");
              }
            }}
            aria-label="Autoplay settings"
            className={`h-12 w-12 rounded-full border flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-50 transition ${
              autoActive
                ? "bg-amber-500 border-yellow-200 text-[#1b0b02]"
                : "bg-gradient-to-b from-[#4c3096] to-[#2e1b63] border-indigo-300/40 text-white"
            }`}
          >
            <Play className="h-5 w-5 fill-current" />
          </button>

          {/* Turbo Pill */}
          <button
            type="button"
            onClick={() => setTurbo((t) => !t)}
            aria-label="Toggle turbo spin"
            className={`h-12 w-14 rounded-l-full -mr-2 pr-2 border border-r-0 flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 transition ${
              turbo
                ? "bg-gradient-to-b from-amber-400 to-orange-500 border-yellow-200 text-[#1f0a02]"
                : "bg-gradient-to-b from-[#4c3096] to-[#2e1b63] border-indigo-400/35 text-white"
            }`}
          >
            <FastForward className="h-5 w-5" />
          </button>
        </div>

        {/* Slim Bottom Status Footer (exact match to screenshot with ETB currency!) */}
        <div className="bg-[#05060f]/95 -mx-2 -mb-2 px-3 py-2 border-t border-white/10 text-[11px] text-slate-200 flex items-center justify-between gap-2 tabular-nums">
          <div className="min-w-0 leading-tight">
            <div className="inline-flex items-center gap-1.5 font-bold text-white">
              <WalletIcon className="h-3.5 w-3.5 text-slate-300" />
              <span>{displayCurrency} {formatEtb(balance)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 truncate">
              <button
                type="button"
                onClick={onGoHome ?? onBack}
                className="hover:text-white inline-flex items-center"
                aria-label="Home"
              >
                <Home className="h-3 w-3" />
              </button>
              <span className="rounded bg-slate-700/80 px-1 text-[8px] font-black text-slate-200">40</span>
              <span className="truncate">Juicy Fruits Sunshine Rich</span>
            </div>
          </div>

          <div className="text-right leading-tight shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftBet(betAmount);
                setOpenSheet("bet");
              }}
              className="inline-flex items-center gap-1 font-bold text-white hover:text-[#F5B82E]"
            >
              <span>{displayCurrency} {formatEtb(betAmount)}</span>
              <Coins className="h-3.5 w-3.5 text-slate-300" />
            </button>
            <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-400 mt-0.5">
              <span>{clockText}</span>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen"
                className="hover:text-white"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bet Settings Bottom Sheet (image_92ef2967.png) */}
      {openSheet === "bet" && (
        <div className="absolute inset-0 z-40 flex items-end bg-black/60 backdrop-blur-[2px]">
          <div className="w-full rounded-t-3xl bg-[#181221] border-t border-white/10 p-4 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="w-7" />
              <h2 className="text-base font-extrabold text-white">Bet Settings</h2>
              <button
                type="button"
                onClick={() => setOpenSheet(null)}
                className="h-8 w-8 rounded-full text-slate-200 hover:bg-white/10 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {BET_STEPS.map((step) => {
                const selected = Math.abs(draftBet - step) < 0.001;
                const isLast = step === 500;
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setDraftBet(step)}
                    className={`min-h-[44px] rounded-xl text-sm font-bold tabular-nums transition ${
                      isLast ? "col-start-2 col-span-2 max-w-[140px] mx-auto w-full" : ""
                    } ${
                      selected
                        ? "bg-gradient-to-b from-[#7c53e6] to-[#5633b8] text-white shadow-md"
                        : "bg-[#2c263c] text-slate-100 hover:bg-[#3a324f]"
                    }`}
                  >
                    {step.toFixed(2)}
                  </button>
                );
              })}
            </div>

            <p className="text-center text-xs text-slate-400 tabular-nums">
              The maximum win is {displayCurrency} {maxWinForDraft} for a bet of {displayCurrency} {draftBet.toFixed(2)}
            </p>

            <button
              type="button"
              onClick={() => {
                setBetAmount(draftBet);
                setOpenSheet(null);
                playFx("click");
              }}
              className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#6c4ae0] via-[#7c5bf2] to-[#5f3ec9] text-white text-base font-extrabold shadow-lg hover:brightness-110 active:scale-[0.99] transition"
            >
              Accept
            </button>
          </div>
        </div>
      )}

      {/* Autoplay Bottom Sheet (image_820fee40.png) */}
      {openSheet === "auto" && (
        <div className="absolute inset-0 z-40 flex items-end bg-black/60 backdrop-blur-[2px]">
          <div className="w-full rounded-t-3xl bg-[#181221] border-t border-white/10 p-4 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="w-7" />
              <h2 className="text-base font-extrabold text-white">Autoplay</h2>
              <button
                type="button"
                onClick={() => setOpenSheet(null)}
                className="h-8 w-8 rounded-full text-slate-200 hover:bg-white/10 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">Total spins</div>
              <div className="grid grid-cols-4 gap-2">
                {AUTO_SPINS_OPTIONS.map((cnt) => {
                  const active = draftAutoCount === cnt;
                  return (
                    <button
                      key={String(cnt)}
                      type="button"
                      onClick={() => setDraftAutoCount(cnt)}
                      className={`min-h-[46px] rounded-xl text-sm font-bold tabular-nums transition ${
                        active
                          ? "bg-gradient-to-b from-[#7c53e6] to-[#5633b8] text-white shadow-md"
                          : "bg-[#2c263c] text-slate-100 hover:bg-[#3a324f]"
                      }`}
                    >
                      {cnt === "inf" ? "∞" : cnt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {[
                { label: "Loss limit", value: autoLossLimit, toggle: () => setAutoLossLimit((v) => !v) },
                { label: "Stop on win above", value: autoStopWin, toggle: () => setAutoStopWin((v) => !v) },
                { label: "Stop on Bonus feature", value: autoStopBonus, toggle: () => setAutoStopBonus((v) => !v) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  <span
                    className={`w-12 h-7 rounded-full p-0.5 flex items-center transition ${
                      item.value ? "bg-[#7c5bf2] justify-end" : "bg-[#2e293d] justify-start"
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow" />
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                autoStartBalanceRef.current = balance;
                setAutoRemaining(draftAutoCount);
                setOpenSheet(null);
                void handleSpin();
              }}
              className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#6c4ae0] via-[#7c5bf2] to-[#5f3ec9] text-white text-base font-extrabold shadow-lg hover:brightness-110 active:scale-[0.99] transition"
            >
              Accept
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Paytable / Rules / Settings Drawer (image_f6d0c352.png, image_56ae6347.png, image_6e7a8f35.png) */}
      {openSheet === "menu" && (
        <div className="absolute inset-0 z-50 bg-[#14101f] text-white flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <div className="w-8" />
            <div className="text-center leading-tight">
              <h2 className="text-sm font-extrabold">
                {menuTab === "paytable" ? "Paytable" : menuTab === "rules" ? "Rules" : "Settings"}
              </h2>
              <p className="text-[10px] text-slate-400">Juicy Fruits Sunshine Rich</p>
            </div>
            <button
              type="button"
              onClick={() => setOpenSheet(null)}
              className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-sm">
            {menuTab === "paytable" && (
              <>
                {/* Dynamic ETB Payout Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYTABLE_MULTS.map((row) => (
                    <div
                      key={row.symbol}
                      className="rounded-xl bg-[#221c30] border border-white/5 p-2 flex items-center gap-2"
                    >
                      <JuicyFruitSymbol symbol={row.symbol} className="h-12 w-12 shrink-0" />
                      <div className="text-[11px] font-bold leading-snug tabular-nums">
                        <div>
                          <span className="text-amber-300">×5</span> {(row[5] * betAmount).toFixed(2)} {displayCurrency}
                        </div>
                        <div>
                          <span className="text-amber-300">×4</span> {(row[4] * betAmount).toFixed(2)} {displayCurrency}
                        </div>
                        <div>
                          <span className="text-amber-300">×3</span> {(row[3] * betAmount).toFixed(2)} {displayCurrency}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* WILD & SCATTER */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <JuicyFruitSymbol symbol="WILD" className="h-16 w-16 shrink-0" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <h3 className="font-black text-white uppercase mb-0.5">Wild Symbol</h3>
                      Wild symbol appears on second, third and fourth reels in the Free Spins only. Wild symbol replaces all other symbols.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <JuicyFruitSymbol symbol="SCATTER" className="h-16 w-16 shrink-0" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <h3 className="font-black text-white uppercase mb-0.5">Scatter Symbol</h3>
                      Scatter symbol appears on second, third and fourth reels in the main game only. When 3 Scatter symbols land anywhere on the reels on a single spin (regardless of the bet lines), <strong>7 Free Spins</strong> are triggered.
                    </div>
                  </div>
                </div>

                {/* SUN SYMBOLS */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Sun Symbols (Hold &amp; Spin Bonus)
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    When 3 or more Cash-Sun symbols land on 3 different reels on the same main game spin, the Hold and Spin Bonus game is triggered with <strong>3 Re-spins</strong>. Landing any new Sun freezes it and resets Re-spins back to 3.
                  </p>
                  <div className="flex items-start gap-3">
                    <JuicyFruitSymbol symbol="CASH_SUN" className="h-14 w-14 shrink-0" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <strong className="text-white block">CASH-SUN SYMBOL</strong>
                      Appears on any reel. Carries a direct ETB cash value multiplied by your bet.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <JuicyFruitSymbol symbol="ADD_SUN" className="h-14 w-14 shrink-0" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <strong className="text-white block">ADD-SUN SYMBOL</strong>
                      Appears in the Re-spins feature only. Adds its value to every Sun already on the reels.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <JuicyFruitSymbol symbol="COLLECT_SUN" className="h-14 w-14 shrink-0" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <strong className="text-white block">COLLECT-SUN SYMBOL</strong>
                      Appears in the Re-spins feature only. Collects and sums up all wins from each Sun symbol already on the reels.
                    </div>
                  </div>
                </div>

                {/* Payout Rules + 10 Paylines */}
                <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  <h3 className="text-sm font-extrabold text-white">Payout rules</h3>
                  <p>
                    The winning combination is formed when identical symbols are arranged successively from left to right. Only the highest win on each payline is paid. The win for a combination scales dynamically in {displayCurrency}. Malfunction voids all pays and plays.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold text-white">Paylines (10 Fixed)</h3>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {PAYLINES.map((coords, idx) => (
                      <MiniPaylineGrid key={idx} lineIndex={idx} coords={coords} />
                    ))}
                  </div>
                </div>
              </>
            )}

            {menuTab === "rules" && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">Game Code:</strong> {game.code || "SLOTS-03"} · <strong className="text-white">RTP:</strong> 95.8% · <strong className="text-white">Volatility:</strong> High
                </p>
                <p>
                  <strong className="text-white">Max Win:</strong> 466× total bet ({displayCurrency} {(betAmount * 466).toFixed(2)} at current bet).
                </p>
                <p>
                  All spins, Free Spins, and Hold &amp; Spin Bonus re-spins are generated on the server using cryptographic randomness and verified with SHA-256 provably-fair hashes.
                </p>
                {proof && (
                  <div className="rounded-xl bg-[#1f1930] border border-white/10 p-3 font-mono text-[10px] space-y-1 break-all">
                    <div><span className="text-slate-400">Hash:</span> {proof.server_seed_hash}</div>
                    <div><span className="text-slate-400">Seed:</span> {proof.server_seed}</div>
                    <div><span className="text-slate-400">Nonce:</span> {proof.nonce}</div>
                  </div>
                )}
              </div>
            )}

            {menuTab === "settings" && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={toggleSound}
                  className="w-full flex items-center justify-between rounded-xl bg-[#221c30] p-3.5"
                >
                  <span className="text-sm font-semibold">Sound Effects</span>
                  <span
                    className={`w-12 h-7 rounded-full p-0.5 flex items-center transition ${
                      soundOn ? "bg-[#7c5bf2] justify-end" : "bg-[#3a334d] justify-start"
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTurbo((v) => !v)}
                  className="w-full flex items-center justify-between rounded-xl bg-[#221c30] p-3.5"
                >
                  <span className="text-sm font-semibold">Turbo Fast Spin</span>
                  <span
                    className={`w-12 h-7 rounded-full p-0.5 flex items-center transition ${
                      turbo ? "bg-[#7c5bf2] justify-end" : "bg-[#3a334d] justify-start"
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickSpinIntro((v) => !v)}
                  className="w-full flex items-center justify-between rounded-xl bg-[#221c30] p-3.5"
                >
                  <span className="text-sm font-semibold">Quick Spin Settle</span>
                  <span
                    className={`w-12 h-7 rounded-full p-0.5 flex items-center transition ${
                      quickSpinIntro ? "bg-[#7c5bf2] justify-end" : "bg-[#3a334d] justify-start"
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow" />
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom 3-Tab Sub-Nav (Paytable / Rules / Settings) */}
          <div className="grid grid-cols-3 border-t border-white/10 bg-[#191426] py-2">
            {[
              { id: "paytable" as const, label: "Paytable", Icon: Info },
              { id: "rules" as const, label: "Rules", Icon: BookOpen },
              { id: "settings" as const, label: "Settings", Icon: Settings },
            ].map(({ id, label, Icon }) => {
              const active = menuTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMenuTab(id)}
                  className={`flex flex-col items-center gap-1 py-1 text-[11px] font-bold transition ${
                    active ? "text-[#38bdf8]" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {id === "settings" ? <Hexagon className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Keyframe for realistic elastic bounce settle */}
      <style>{`
        @keyframes juicyReelBounce {
          0% { transform: translateY(-24px); }
          62% { transform: translateY(7px); }
          100% { transform: translateY(0px); }
        }
      `}</style>
    </div>
  );
}
