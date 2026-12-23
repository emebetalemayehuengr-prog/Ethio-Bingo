import React, { useMemo, useState } from "react";
import { Flame, Play, ShieldCheck } from "lucide-react";
import type { CasinoCategory, CasinoGame } from "../../types";
import { CasinoGameArtwork } from "./CasinoArtwork";

type FilterOption = "All Games" | CasinoCategory;

const FILTER_OPTIONS: FilterOption[] = [
  "All Games",
  "Crash",
  "Slots",
  "Roulette",
  "Instant Win",
  "Table Games",
];

type CasinoLobbyProps = {
  games: CasinoGame[];
  currency: string;
  onPlayGame: (gameId: string) => void;
  onClaimBonus: () => void;
};

function CardBadge({ badge }: { badge: CasinoGame["badge"] }) {
  if (!badge) return null;
  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/90 border border-amber-500/70 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-300 whitespace-nowrap">
        <Flame className="h-2.5 w-2.5 text-amber-400" />
        HOT
      </span>
    );
  }
  if (badge === "POPULAR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-950/90 border border-sky-400/70 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-sky-200 whitespace-nowrap">
        <Flame className="h-2.5 w-2.5 text-sky-300" />
        POPULAR
      </span>
    );
  }
  if (badge === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 border border-rose-300/60 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-white casino-pulse-dot" />
        LIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-900/90 border border-emerald-400/60 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200 whitespace-nowrap">
      NEW
    </span>
  );
}

export function CasinoLobby({ games, currency, onPlayGame, onClaimBonus }: CasinoLobbyProps) {
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>("All Games");

  const filteredGames = useMemo(() => {
    if (selectedFilter === "All Games") return games;
    if (selectedFilter === "Table Games") {
      return games.filter((g) => g.category === "Table Games" || g.category === "Roulette");
    }
    return games.filter((g) => g.category === selectedFilter);
  }, [games, selectedFilter]);

  return (
    <section className="w-full max-w-5xl mx-auto pb-28 sm:pb-10 space-y-4 casino-fade-up">
      {/* Header Row */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <span className="h-8 w-8 shrink-0 rounded-full border-2 border-[#F5B82E] bg-[#F5B82E]/15 text-[#9a6700] dark:text-[#F5B82E] text-xs font-black flex items-center justify-center">
          05
        </span>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Casino Lobby
        </h1>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300 uppercase whitespace-nowrap">
          <ShieldCheck className="h-3.5 w-3.5" />
          Fair Play
        </span>
      </div>

      {/* Welcome Bonus Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#1d2238] via-[#272042] to-[#1d2842] px-4 py-3.5 sm:px-6 sm:py-4 shadow-sm">
        <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="leading-tight border-r border-slate-500/40 pr-3 sm:pr-5">
              <div className="text-sm sm:text-base font-black text-[#F5B82E] tracking-wide">
                CASINO
              </div>
              <div className="text-[10px] sm:text-xs font-bold text-slate-200 tracking-wider uppercase whitespace-nowrap">
                Welcome Bonus
              </div>
            </div>
            <div className="leading-tight">
              <div className="text-base sm:text-2xl font-black text-[#F5B82E] tabular-nums whitespace-nowrap">
                100% EXTRA
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-slate-200 tracking-wider uppercase whitespace-nowrap">
                On First {currency} Deposit
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClaimBonus}
            className="min-h-[42px] px-4 sm:px-5 rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Claim Now
          </button>
        </div>
        <span className="pointer-events-none absolute right-20 -top-6 h-24 w-24 rounded-full bg-amber-400/15 blur-xl" />
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTER_OPTIONS.map((filter) => {
          const active = selectedFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setSelectedFilter(filter)}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition border ${
                active
                  ? "bg-[#F5B82E] border-[#F5B82E] text-[#0B1221] shadow-sm"
                  : "bg-white dark:bg-[#131D33] border-slate-200 dark:border-[#1E2C49] text-slate-700 dark:text-slate-300 hover:border-[#F5B82E]/60"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* 2-Column Mobile / 3-Column Desktop Game Grid */}
      {filteredGames.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No games match this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {filteredGames.map((game) => (
            <article
              key={game.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E2C49] bg-white dark:bg-[#131D33] flex flex-col justify-between shadow-sm transition hover:border-[#F5B82E]/65"
            >
              <button
                type="button"
                onClick={() => onPlayGame(game.id)}
                className="relative block w-full aspect-[16/10] overflow-hidden bg-[#0c1425] text-left"
              >
                <CasinoGameArtwork
                  gameId={game.id}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/80 via-transparent to-transparent" />
                <div className="absolute top-2 right-2">
                  <CardBadge badge={game.badge} />
                </div>
                {game.code && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-[#0B1221]/85 border border-slate-500/35 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-300 tracking-wide">
                    {game.code}
                  </span>
                )}
              </button>

              <div className="p-3 sm:p-4 flex flex-col gap-2.5 flex-1 justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                      {game.title}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {game.subtitle || game.description}
                    </p>
                  </div>
                  {typeof game.rtp === "number" && (
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                      {game.rtp.toFixed(1)}% RTP
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onPlayGame(game.id)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Play Now</span>
                  <Play className="h-3.5 w-3.5 fill-current" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
