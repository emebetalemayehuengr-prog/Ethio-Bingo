import React from "react";
import { ArrowRight, BookOpen, CreditCard, Flame, Play, Upload } from "lucide-react";
import type { CasinoGame, StakeOption } from "../../types";
import { BingoBallsDecor, CasinoGameArtwork } from "../casino/CasinoArtwork";

type HomeDashboardProps = {
  stakeOptions: StakeOption[];
  casinoGames: CasinoGame[];
  currency: string;
  onOpenRooms: () => void;
  onOpenStake: (stake: StakeOption) => void;
  onOpenWallet: (tab?: "deposit" | "withdraw") => void;
  onOpenLive: () => void;
  onOpenHow: () => void;
  onOpenCasinoLobby: () => void;
  onOpenCasinoGame: (gameId: string) => void;
};

function BadgePill({ badge }: { badge: CasinoGame["badge"] }) {
  if (!badge) return null;
  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/90 border border-amber-500/60 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 whitespace-nowrap">
        <Flame className="h-2.5 w-2.5 text-amber-400" />
        HOT
      </span>
    );
  }
  if (badge === "POPULAR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-950/90 border border-sky-400/60 px-2 py-0.5 text-[10px] font-bold tracking-wide text-sky-200 whitespace-nowrap">
        <Flame className="h-2.5 w-2.5 text-sky-300" />
        POPULAR
      </span>
    );
  }
  if (badge === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 border border-rose-300/60 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-white casino-pulse-dot" />
        LIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-900/90 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200 whitespace-nowrap">
      NEW
    </span>
  );
}

export function HomeDashboard({
  stakeOptions,
  casinoGames,
  currency,
  onOpenRooms,
  onOpenStake,
  onOpenWallet,
  onOpenLive,
  onOpenHow,
  onOpenCasinoLobby,
  onOpenCasinoGame,
}: HomeDashboardProps) {
  const quickStakes = stakeOptions.slice(0, 2);
  const featuredCasino = casinoGames.slice(0, 3);

  return (
    <section className="w-full max-w-5xl mx-auto pb-28 sm:pb-10 space-y-3.5 casino-fade-up">
      {/* Slim Top Dual Promo / Jackpot Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white/95 dark:bg-[#111A2E]/95 p-2 shadow-sm">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenRooms}
            className="group relative overflow-hidden rounded-xl border border-amber-400/70 bg-gradient-to-r from-[#241645] via-[#341a5e] to-[#1e264a] px-3 py-2.5 text-left min-h-[54px] flex items-center justify-center transition hover:brightness-110 active:scale-[0.99]"
          >
            <div className="relative z-10 text-center leading-tight">
              <div className="text-[11px] sm:text-sm font-black tracking-wide text-[#F5B82E] whitespace-nowrap">
                JACKPOT
              </div>
              <div className="text-[9px] sm:text-[11px] font-bold tracking-wider text-slate-100 whitespace-nowrap">
                &amp; LIVE GAMES
              </div>
            </div>
            <span className="pointer-events-none absolute -left-2 -top-2 h-8 w-8 rounded-full bg-amber-400/20 blur-md" />
            <span className="pointer-events-none absolute -right-2 -bottom-2 h-8 w-8 rounded-full bg-fuchsia-400/20 blur-md" />
          </button>

          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-400 select-none">
            OR
          </span>

          <button
            type="button"
            onClick={() => onOpenWallet("deposit")}
            className="group relative overflow-hidden rounded-xl border border-sky-400/30 bg-gradient-to-r from-[#132944] via-[#1a3556] to-[#11243c] px-3 py-2.5 text-center min-h-[54px] flex items-center justify-center transition hover:brightness-110 active:scale-[0.99]"
          >
            <div className="relative z-10 leading-tight">
              <div className="text-[9px] sm:text-[10px] font-bold tracking-wider text-emerald-300 uppercase whitespace-nowrap">
                Bonus
              </div>
              <div className="text-sm sm:text-base font-black text-[#F5B82E] tabular-nums whitespace-nowrap">
                100%
              </div>
              <div className="text-[8px] sm:text-[10px] font-bold tracking-wider text-slate-200 uppercase whitespace-nowrap">
                On Deposit
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* 2x2 Grid: Cards 01–04 */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* 01 Bingo Rooms */}
        <article className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-5 flex flex-col justify-between shadow-sm">
          <BingoBallsDecor className="pointer-events-none absolute -top-2 -right-2 w-24 h-20 opacity-60 dark:opacity-80" />
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center justify-center shadow-sm">
                01
              </span>
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                Bingo Rooms
              </h2>
            </div>
            <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-300/90 leading-snug mb-3">
              Pick your stake, secure a cartella, and move into the next active round.
            </p>
            {quickStakes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {quickStakes.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onOpenStake(opt)}
                    className="rounded-full border border-slate-300 dark:border-[#2A3D63] bg-slate-100 dark:bg-[#182542] px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] hover:text-[#9a6700] dark:hover:text-[#F5B82E] transition tabular-nums whitespace-nowrap min-h-[28px]"
                  >
                    Room {idx + 1} · {opt.stake} {currency}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenRooms}
            className="relative z-10 w-full min-h-[44px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98] whitespace-nowrap"
          >
            <span>Open Rooms</span>
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </article>

        {/* 02 Wallet Center */}
        <article className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center justify-center shadow-sm">
                02
              </span>
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                Wallet Center
              </h2>
            </div>
            <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-300/90 leading-snug mb-3">
              Manage deposit, withdraw, transfer, and transaction history from one panel.
            </p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => onOpenWallet("deposit")}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-[#2A3D63] bg-slate-100 dark:bg-[#182542] px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] transition whitespace-nowrap min-h-[28px]"
              >
                <CreditCard className="h-3 w-3 text-[#d99b16] dark:text-[#F5B82E]" />
                Deposit
              </button>
              <button
                type="button"
                onClick={() => onOpenWallet("withdraw")}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-[#2A3D63] bg-slate-100 dark:bg-[#182542] px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] transition whitespace-nowrap min-h-[28px]"
              >
                <Upload className="h-3 w-3 text-[#d99b16] dark:text-[#F5B82E]" />
                Withdraw
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenWallet()}
            className="w-full min-h-[44px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold flex items-center justify-center shadow-sm transition active:scale-[0.98] whitespace-nowrap"
          >
            Open Wallet
          </button>
        </article>

        {/* 03 Live */}
        <article className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center justify-center shadow-sm">
                03
              </span>
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                Live
              </h2>
            </div>
            <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-300/90 leading-snug mb-3">
              Follow called numbers in real time and mark your cards during active play.
            </p>
            <div className="mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/45 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 text-[10px] font-bold tracking-wider text-rose-700 dark:text-rose-300 uppercase whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 casino-pulse-dot" />
                Live Now
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLive}
            className="w-full min-h-[44px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98] whitespace-nowrap"
          >
            <span>Open Live</span>
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </article>

        {/* 04 How To Play */}
        <article className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center justify-center shadow-sm">
                04
              </span>
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                How To Play
              </h2>
            </div>
            <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-300/90 leading-snug mb-3">
              Review rules, payout flow, and support guidance before joining your next game.
            </p>
            <div className="mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-[#2A3D63] bg-slate-100 dark:bg-[#182542] px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                <BookOpen className="h-3 w-3 text-sky-600 dark:text-sky-300" />
                Guide
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenHow}
            className="w-full min-h-[44px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold flex items-center justify-center shadow-sm transition active:scale-[0.98] whitespace-nowrap"
          >
            Open Guide
          </button>
        </article>
      </div>

      {/* 05 Casino Games Full-Width Panel */}
      <article className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-3.5 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-8 w-8 shrink-0 rounded-full bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center justify-center shadow-sm">
              05
            </span>
            <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
              Casino Games
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/80 border border-amber-500/50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap">
              <Flame className="h-2.5 w-2.5 text-amber-500 dark:text-amber-400" />
              HOT
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCasinoLobby}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#a66f00] dark:text-[#F5B82E] hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-1"
          >
            See All
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 mb-3.5">
          Spin slots, crash, live dealer, and instant-win games.
        </p>

        {/* 3-Card Thumbnail Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 mb-3.5">
          {featuredCasino.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => onOpenCasinoGame(game.id)}
              className="group relative overflow-hidden rounded-xl border border-slate-300 dark:border-[#243558] bg-[#0d1629] text-left aspect-[4/3] sm:aspect-[16/10] transition hover:border-[#F5B82E] active:scale-[0.98]"
            >
              <CasinoGameArtwork
                gameId={game.id}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/95 via-[#0B1221]/20 to-transparent" />
              <div className="absolute top-1.5 right-1.5">
                <BadgePill badge={game.badge} />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-2">
                <div className="text-[11px] sm:text-sm font-extrabold text-white leading-tight truncate">
                  {game.title}
                </div>
                {game.code && (
                  <div className="text-[9px] font-mono text-amber-300/90 tracking-wide">
                    {game.code}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenCasinoLobby}
          className="w-full min-h-[48px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] whitespace-nowrap"
        >
          <span>Open Casino Lobby</span>
          <Play className="h-4 w-4 fill-current" />
        </button>
      </article>
    </section>
  );
}
