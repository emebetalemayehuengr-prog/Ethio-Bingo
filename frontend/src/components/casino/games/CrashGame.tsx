import React, { useCallback, useEffect, useRef, useState } from "react";
import { Plane, Zap } from "lucide-react";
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

type Phase = "idle" | "flying" | "cashed" | "crashed";

export function CrashGame({ game, history, onRoundComplete, onBack }: Props) {
  const { balance, currency, syncServerBalance } = useWallet();
  const [betAmount, setBetAmount] = useState(10);
  const [autoCashout, setAutoCashout] = useState("2.00");
  const [phase, setPhase] = useState<Phase>("idle");
  const [currentMult, setCurrentMult] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState<number | null>(null);
  const [lastPayout, setLastPayout] = useState<number | null>(null);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [proof, setProof] = useState<ProvablyFairProof | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const growthRef = useRef<number>(0.11);
  const roundIdRef = useRef<string | null>(null);
  const settlingRef = useRef<boolean>(false);
  const autoCashoutTriggeredRef = useRef<boolean>(false);
  const autoCashoutRef = useRef<number>(2.0);
  const lastIdemRef = useRef<string | null>(null);

  useEffect(() => {
    const parsed = Number.parseFloat(autoCashout);
    autoCashoutRef.current = Number.isFinite(parsed) && parsed >= 1.1 ? parsed : 0;
  }, [autoCashout]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const drawCurve = useCallback((mult: number, state: Phase) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 220;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = (h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const padX = 22;
    const padY = 26;
    const norm = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(12));
    const endX = padX + (w - padX * 2) * (state === "idle" ? 0.08 : Math.max(0.12, norm));
    const endY = h - padY - (h - padY * 2) * (state === "idle" ? 0.04 : Math.pow(norm, 0.85));

    const accent =
      state === "crashed" ? "#fb7185" : state === "cashed" ? "#34d399" : "#F5B82E";

    const grad = ctx.createLinearGradient(0, endY, 0, h);
    grad.addColorStop(0, state === "crashed" ? "rgba(244,63,94,0.34)" : state === "cashed" ? "rgba(52,211,153,0.28)" : "rgba(245,184,46,0.28)");
    grad.addColorStop(1, "rgba(11,18,33,0)");

    ctx.beginPath();
    ctx.moveTo(padX, h - padY);
    ctx.quadraticCurveTo(padX + (endX - padX) * 0.55, h - padY - (h - padY - endY) * 0.18, endX, endY);
    ctx.lineTo(endX, h - padY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(padX, h - padY);
    ctx.quadraticCurveTo(padX + (endX - padX) * 0.55, h - padY - (h - padY - endY) * 0.18, endX, endY);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.stroke();

    // Glowing endpoint dot
    ctx.beginPath();
    ctx.arc(endX, endY, 6, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }, []);

  useEffect(() => {
    drawCurve(currentMult, phase);
  }, [currentMult, phase, drawCurve]);

  useEffect(() => () => stopLoop(), [stopLoop]);

  const performCashout = useCallback(
    async (opts?: { target?: number; settleCrash?: boolean }) => {
      const activeId = roundIdRef.current;
      if (!activeId || settlingRef.current) return;
      settlingRef.current = true;
      setBusy(true);
      try {
        const res = await casinoApi.cashoutCrash(activeId, {
          ...(opts?.target ? { target_multiplier: opts.target } : {}),
          ...(opts?.settleCrash ? { settle_crash: true } : {}),
        });
        syncServerBalance(res.new_balance);
        setProof(res.provably_fair);
        setCrashPoint(res.crash_point);
        roundIdRef.current = null;
        stopLoop();
        if (res.outcome === "win") {
          setCurrentMult(res.multiplier);
          setLastPayout(res.payout);
          setPhase("cashed");
          playFx("win");
        } else {
          setCurrentMult(res.crash_point);
          setLastPayout(0);
          setPhase("crashed");
          playFx("boom");
        }
        onRoundComplete();
      } catch (err) {
        if (err instanceof CasinoApiError && err.status === 404) {
          roundIdRef.current = null;
          stopLoop();
          setPhase("idle");
        }
        setError(err instanceof Error ? err.message : "Cashout failed.");
      } finally {
        settlingRef.current = false;
        setBusy(false);
      }
    },
    [onRoundComplete, stopLoop, syncServerBalance],
  );

  const startLoop = useCallback(() => {
    stopLoop();
    const tick = () => {
      const elapsedSec = Math.max(0, (Date.now() - startedAtRef.current) / 1000);
      const nextMult = Math.round(Math.exp(growthRef.current * elapsedSec) * 100) / 100;
      setCurrentMult(nextMult);

      const autoTarget = autoCashoutRef.current;
      if (autoTarget >= 1.1 && nextMult >= autoTarget && !autoCashoutTriggeredRef.current) {
        autoCashoutTriggeredRef.current = true;
        void performCashout({ target: autoTarget });
        return;
      }

      // Probe server periodically if flying long so crashes stop visually right on time
      if (elapsedSec > 0.8 && Math.floor(elapsedSec * 2) > Math.floor((elapsedSec - 0.05) * 2)) {
        // Lightweight heartbeat kept client-side; server validates on cashout/settle
      }
      if (nextMult >= 100) {
        void performCashout({ target: 100 });
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [performCashout, stopLoop]);

  const handlePlaceBet = async () => {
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
    const key = lastIdemRef.current || createIdempotencyKey();
    lastIdemRef.current = key;
    try {
      const res = await casinoApi.placeCrashBet(betAmount, key);
      lastIdemRef.current = null;
      syncServerBalance(res.new_balance);
      setRoundId(res.round_id);
      roundIdRef.current = res.round_id;
      setProof(res.provably_fair);
      setCrashPoint(null);
      setLastPayout(null);
      growthRef.current = res.growth_rate;
      startedAtRef.current = Date.now();
      autoCashoutTriggeredRef.current = false;
      setCurrentMult(1.0);
      setPhase("flying");
      startLoop();
    } catch (err) {
      if (err instanceof CasinoApiError && err.status !== 0) {
        lastIdemRef.current = null;
      }
      setError(err instanceof Error ? err.message : "Could not start round.");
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
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-3.5">
        {/* Flight Viewport */}
        <div className="relative rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-[#0d1527] overflow-hidden min-h-[250px] sm:min-h-[300px] shadow-sm">
          <canvas ref={canvasRef} className="w-full h-[250px] sm:h-[300px] block" />

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <div className="flex items-center gap-2 mb-1">
              <Plane
                className={`h-6 w-6 transition-transform ${
                  phase === "flying"
                    ? "text-[#F5B82E] -rotate-12"
                    : phase === "crashed"
                      ? "text-rose-400 rotate-45 opacity-70"
                      : phase === "cashed"
                        ? "text-emerald-400 -rotate-12"
                        : "text-slate-400"
                }`}
              />
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                {phase === "flying"
                  ? "Climbing"
                  : phase === "cashed"
                    ? "Cashed Out!"
                    : phase === "crashed"
                      ? "Flew Away"
                      : "Ready For Takeoff"}
              </span>
            </div>
            <div
              className={`text-5xl sm:text-6xl font-black tabular-nums tracking-tight ${
                phase === "crashed"
                  ? "text-rose-400"
                  : phase === "cashed"
                    ? "text-emerald-400"
                    : "text-white"
              }`}
            >
              {currentMult.toFixed(2)}x
            </div>
            {phase === "cashed" && lastPayout !== null && (
              <div className="mt-2 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 text-xs font-bold text-emerald-300 tabular-nums">
                Won +{currency} {lastPayout.toFixed(2)} (Crashed @ {crashPoint?.toFixed(2)}x)
              </div>
            )}
            {phase === "crashed" && (
              <div className="mt-2 rounded-full bg-rose-500/20 border border-rose-400/50 px-3 py-1 text-xs font-bold text-rose-300 tabular-nums">
                Crash Point: {crashPoint?.toFixed(2)}x
              </div>
            )}
          </div>
        </div>

        {/* Control Panel */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-4 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            <BetAmountControl
              value={betAmount}
              onChange={setBetAmount}
              disabled={phase === "flying" || busy}
              maxBet={game.max_bet}
              balance={balance}
              currency={currency}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="crash-auto-cashout"
                className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-[#d99b16] dark:text-[#F5B82E]" />
                  Auto Cashout (x)
                </span>
                <span className="text-[11px] text-slate-400">Optional ≥ 1.10x</span>
              </label>
              <input
                id="crash-auto-cashout"
                type="number"
                step="0.1"
                min="1.1"
                max="100"
                disabled={phase === "flying" || busy}
                value={autoCashout}
                onChange={(e) => setAutoCashout(e.target.value)}
                placeholder="Off"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#243558] bg-slate-50 dark:bg-[#0E1628] px-3 text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:border-[#F5B82E] focus:outline-none"
              />
            </div>
          </div>

          {phase === "flying" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void performCashout()}
              className="w-full min-h-[52px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052e16] text-base font-black tabular-nums shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              Cash Out {currency} {(betAmount * currentMult).toFixed(2)}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePlaceBet()}
              className="w-full min-h-[52px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-base font-black shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Launching..." : `Place Bet · ${currency} ${betAmount.toFixed(2)}`}
            </button>
          )}
        </div>
      </div>
    </CasinoGameShell>
  );
}
