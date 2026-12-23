import React, { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../../../types";

export const QUICK_BET_AMOUNTS = [5, 10, 25, 50, 100];

type CasinoGameShellProps = {
  game: CasinoGame;
  currency: string;
  balance: number;
  roundId?: string | null;
  proof?: ProvablyFairProof | null;
  error?: string | null;
  history: CasinoRoundLog[];
  onBack: () => void;
  children: React.ReactNode;
};

export function CasinoGameShell({
  game,
  currency,
  balance,
  roundId,
  proof,
  error,
  history,
  onBack,
  children,
}: CasinoGameShellProps) {
  const [soundOn, setSoundOn] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem("casino_sound_enabled") !== "0";
    } catch {
      return true;
    }
  });
  const [showFair, setShowFair] = useState(false);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("casino_sound_enabled", next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
    }
  };

  return (
    <section className="w-full max-w-5xl mx-auto pb-28 sm:pb-10 space-y-3.5 casino-fade-up">
      {/* Compact Game Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] px-3.5 py-3 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-100 flex items-center justify-center hover:border-[#F5B82E] transition"
            aria-label="Back to Casino Lobby"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                {game.title}
              </h1>
              {game.code && (
                <span className="rounded-md bg-amber-100 dark:bg-amber-950/80 border border-amber-500/45 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-800 dark:text-amber-300">
                  {game.code}
                </span>
              )}
              {typeof game.rtp === "number" && (
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                  {game.rtp.toFixed(1)}% RTP
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span className="truncate">
                Round: {roundId ? roundId : "Ready"}
              </span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="tabular-nums whitespace-nowrap">
                Bal: {currency} {balance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleSound}
          className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-[#F5B82E] transition"
          aria-label={soundOn ? "Mute sounds" : "Enable sounds"}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-60" />}
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/50 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Active Game Content */}
      {children}

      {/* Provably Fair Proof Drawer */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] overflow-hidden shadow-sm">
        <button
          type="button"
          onClick={() => setShowFair((prev) => !prev)}
          className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#182542] transition"
        >
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Provably Fair Verification
          </span>
          {showFair ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showFair && (
          <div className="border-t border-slate-200 dark:border-[#1E2C49] px-4 py-3 text-[11px] font-mono space-y-1.5 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0E1628]">
            {proof ? (
              <>
                <div className="break-all">
                  <span className="text-slate-400">Server Hash: </span>
                  {proof.server_seed_hash}
                </div>
                {proof.server_seed && (
                  <div className="break-all">
                    <span className="text-slate-400">Revealed Seed: </span>
                    {proof.server_seed}
                  </div>
                )}
                <div>
                  <span className="text-slate-400">Client Seed: </span>
                  {proof.client_seed}
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="text-slate-400">Nonce: </span>
                  {proof.nonce}
                </div>
              </>
            ) : (
              <div>Play a round to generate a SHA-256 server seed hash and nonce proof.</div>
            )}
          </div>
        )}
      </div>

      {/* Recent Round History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-4 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            Recent Rounds
          </h2>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left text-xs tabular-nums min-w-[420px]">
              <thead>
                <tr className="text-slate-400 border-b border-slate-200 dark:border-[#1E2C49]">
                  <th className="py-1.5 pr-2 font-semibold">Round ID</th>
                  <th className="py-1.5 pr-2 font-semibold">Bet</th>
                  <th className="py-1.5 pr-2 font-semibold">Mult</th>
                  <th className="py-1.5 text-right font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1A2742]">
                {history.slice(0, 6).map((item) => (
                  <tr key={item.round_id}>
                    <td className="py-2 pr-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {item.round_id}
                    </td>
                    <td className="py-2 pr-2 text-slate-700 dark:text-slate-200">
                      {currency} {item.bet_amount.toFixed(2)}
                    </td>
                    <td className="py-2 pr-2 font-bold text-slate-700 dark:text-slate-200">
                      {item.multiplier.toFixed(2)}x
                    </td>
                    <td
                      className={`py-2 text-right font-bold ${
                        item.outcome === "win"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-400"
                      }`}
                    >
                      {item.outcome === "win" ? `+${currency} ${item.payout.toFixed(2)}` : `${currency} 0.00`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export function BetAmountControl({
  value,
  onChange,
  disabled,
  maxBet,
  balance,
  currency,
}: {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  maxBet: number;
  balance: number;
  currency: string;
}) {
  const clamp = (n: number) => {
    const cap = Math.max(1, Math.min(maxBet, balance > 0 ? balance : maxBet));
    if (!Number.isFinite(n) || n <= 0) return 1;
    return Math.round(Math.min(Math.max(1, n), cap) * 100) / 100;
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
        <label htmlFor="casino-bet-input">Bet Amount ({currency})</label>
        <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
          Max {currency} {Math.min(maxBet, Math.max(balance, 1)).toFixed(2)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="casino-bet-input"
          type="number"
          min={1}
          step="1"
          max={maxBet}
          disabled={disabled}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => {
            const parsed = Number.parseFloat(e.target.value);
            onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
          }}
          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-[#243558] bg-slate-50 dark:bg-[#0E1628] px-3 text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:border-[#F5B82E] focus:outline-none"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(clamp(value / 2))}
          className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] disabled:opacity-50"
        >
          ½
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(clamp(value * 2))}
          className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] disabled:opacity-50"
        >
          2×
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_BET_AMOUNTS.map((amt) => (
          <button
            key={amt}
            type="button"
            disabled={disabled}
            onClick={() => onChange(amt)}
            className={`min-h-[34px] px-3 rounded-lg border text-xs font-bold tabular-nums transition disabled:opacity-50 ${
              value === amt
                ? "border-[#F5B82E] bg-[#F5B82E]/20 text-[#9a6700] dark:text-[#F5B82E]"
                : "border-slate-200 dark:border-[#243558] bg-slate-100 dark:bg-[#182542] text-slate-700 dark:text-slate-300 hover:border-[#F5B82E]/60"
            }`}
          >
            {amt}
          </button>
        ))}
      </div>
    </div>
  );
}
