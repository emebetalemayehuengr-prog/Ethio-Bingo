import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Flame,
  Layers,
  Rocket,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Video,
  X,
} from "lucide-react";
import type { CasinoGame } from "../../types";
import { CasinoGameArtwork } from "./CasinoArtwork";

export type CasinoFilterOption =
  | "All"
  | "Crash"
  | "Slots"
  | "Live Dealer"
  | "Table"
  | "Instant Win";

type SortOption = "popular" | "rtp" | "az" | "new";

const FILTER_OPTIONS: Array<{
  id: CasinoFilterOption;
  label: string;
  Icon: typeof Rocket | null;
}> = [
  { id: "All", label: "All", Icon: null },
  { id: "Crash", label: "Crash", Icon: Rocket },
  { id: "Slots", label: "Slots", Icon: Sparkles },
  { id: "Live Dealer", label: "Live Dealer", Icon: Video },
  { id: "Table", label: "Table", Icon: Layers },
  { id: "Instant Win", label: "Instant Win", Icon: Star },
];

type CasinoLobbyProps = {
  games: CasinoGame[];
  currency: string;
  initialFilter?: string;
  onPlayGame: (gameId: string) => void;
  onClaimBonus?: () => void;
};

function CardBadge({ badge }: { badge: CasinoGame["badge"] }) {
  if (!badge) return null;
  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#35200e]/95 border border-amber-500/75 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-300 whitespace-nowrap shadow">
        <Flame className="h-2.5 w-2.5 text-amber-400" />
        HOT
      </span>
    );
  }
  if (badge === "POPULAR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#244fe6]/95 border border-sky-300/70 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
        <Star className="h-2.5 w-2.5 fill-current" />
        POPULAR
      </span>
    );
  }
  if (badge === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 border border-rose-300/70 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
        <span className="h-1.5 w-1.5 rounded-full bg-white casino-pulse-dot" />
        LIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#7c3aed]/95 border border-violet-300/70 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
      <Star className="h-2.5 w-2.5 fill-current" />
      NEW
    </span>
  );
}

function normalizeInitialFilter(value?: string): CasinoFilterOption {
  if (!value) return "All";
  const match = FILTER_OPTIONS.find((opt) => opt.id.toLowerCase() === value.toLowerCase());
  if (match) return match.id;
  if (value.toLowerCase() === "roulette") return "Live Dealer";
  if (value.toLowerCase() === "table games") return "Table";
  return "All";
}

function gameSubtitle(game: CasinoGame): string {
  if (game.category === "Roulette") return "Live Casino";
  if (game.category === "Table Games") return "Table";
  if (game.category === "Instant Win") return "Instant Win";
  if (game.category === "Crash") return game.provider || "Originals";
  return game.category ?? "Casino";
}

export function CasinoLobby({ games, initialFilter, onPlayGame }: CasinoLobbyProps) {
  const [selectedFilter, setSelectedFilter] = useState<CasinoFilterOption>(() =>
    normalizeInitialFilter(initialFilter),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [highRtpOnly, setHighRtpOnly] = useState(false);

  useEffect(() => {
    setSelectedFilter(normalizeInitialFilter(initialFilter));
  }, [initialFilter]);

  const filteredGames = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = games.filter((game) => {
      if (selectedFilter === "Crash" && game.category !== "Crash") return false;
      if (selectedFilter === "Slots" && game.category !== "Slots") return false;
      if (selectedFilter === "Live Dealer" && game.category !== "Roulette" && game.badge !== "LIVE") {
        return false;
      }
      if (selectedFilter === "Table" && game.category !== "Table Games" && game.category !== "Roulette") {
        return false;
      }
      if (selectedFilter === "Instant Win" && game.category !== "Instant Win") return false;
      if (highRtpOnly && (typeof game.rtp !== "number" || game.rtp < 96.5)) return false;

      if (query) {
        const haystack = [
          game.title,
          game.subtitle ?? "",
          game.category,
          game.provider ?? "",
          game.code ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "rtp") {
      sorted.sort((a, b) => (b.rtp ?? 0) - (a.rtp ?? 0));
    } else if (sortBy === "az") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "new") {
      const rank = (g: CasinoGame) => (g.badge === "NEW" ? 0 : g.badge === "HOT" ? 1 : 2);
      sorted.sort((a, b) => rank(a) - rank(b));
    }
    return sorted;
  }, [games, highRtpOnly, searchQuery, selectedFilter, sortBy]);

  return (
    <section className="w-full max-w-5xl mx-auto pb-28 sm:pb-10 space-y-3.5 casino-fade-up">
      {/* Search Bar + Filter Button */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games or providers..."
            aria-label="Search games or providers"
            className="w-full h-11 rounded-xl border border-[#223151] bg-[#111A2E] pl-10 pr-9 text-sm text-white placeholder:text-slate-400 focus:border-[#F5B82E] focus:outline-none transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full text-slate-400 hover:text-white flex items-center justify-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFiltersPanel((v) => !v)}
          aria-label="Toggle game filters"
          aria-pressed={showFiltersPanel || highRtpOnly}
          className={`h-11 w-11 shrink-0 rounded-xl border flex items-center justify-center transition ${
            showFiltersPanel || highRtpOnly
              ? "bg-[#F5B82E]/15 border-[#F5B82E] text-[#F5B82E]"
              : "bg-[#111A2E] border-[#223151] text-[#F5B82E] hover:border-[#F5B82E]/60"
          }`}
        >
          <SlidersHorizontal className="h-4.5 w-4.5" />
        </button>
      </div>

      {showFiltersPanel && (
        <div className="rounded-xl border border-[#223151] bg-[#111A2E] p-3 flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setHighRtpOnly((v) => !v)}
            className={`min-h-[34px] px-3 rounded-full text-xs font-bold border transition ${
              highRtpOnly
                ? "bg-[#F5B82E] border-[#F5B82E] text-[#0B1221]"
                : "bg-[#182542] border-[#2A3D63] text-slate-200 hover:border-[#F5B82E]"
            }`}
          >
            High RTP (96.5%+)
          </button>
          {(highRtpOnly || searchQuery || selectedFilter !== "All" || sortBy !== "popular") && (
            <button
              type="button"
              onClick={() => {
                setHighRtpOnly(false);
                setSearchQuery("");
                setSelectedFilter("All");
                setSortBy("popular");
              }}
              className="text-xs font-bold text-[#F5B82E] hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Category Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {FILTER_OPTIONS.map(({ id, label, Icon }) => {
          const active = selectedFilter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedFilter(id)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition border ${
                active
                  ? "bg-[#F5B82E] border-[#F5B82E] text-[#0B1221] shadow-sm"
                  : "bg-[#131D33] border-[#223151] text-slate-200 hover:border-[#F5B82E]/60"
              }`}
            >
              {Icon && (
                <Icon className={`h-3.5 w-3.5 ${active ? "text-[#0B1221]" : "text-[#F5B82E]"}`} />
              )}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Count & Sort Row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-xs sm:text-sm font-semibold text-slate-300 tabular-nums">
          {filteredGames.length} {filteredGames.length === 1 ? "Game" : "Games"}
        </span>

        <label className="relative inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-300">
          <span>Sort by:</span>
          <span className="relative inline-flex items-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort games"
              className="appearance-none bg-transparent pr-5 text-[#F5B82E] font-bold focus:outline-none cursor-pointer"
            >
              <option value="popular" className="bg-[#111A2E] text-white">Popular</option>
              <option value="rtp" className="bg-[#111A2E] text-white">Highest RTP</option>
              <option value="az" className="bg-[#111A2E] text-white">A–Z</option>
              <option value="new" className="bg-[#111A2E] text-white">Newest</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[#F5B82E]" />
          </span>
        </label>
      </div>

      {/* 2-Column Mobile / 3-Column Desktop Grid */}
      {filteredGames.length === 0 ? (
        <div className="rounded-2xl border border-[#1E2C49] bg-[#131D33] p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-200">
            No games match your search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedFilter("All");
              setSearchQuery("");
              setHighRtpOnly(false);
            }}
            className="min-h-[38px] px-4 rounded-xl bg-[#F5B82E] text-[#0B1221] text-xs font-extrabold"
          >
            Show All Games
          </button>
        </div>
      ) : (
        <div className="grid !grid-cols-2 md:!grid-cols-3 !gap-3 sm:!gap-4">
          {filteredGames.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => onPlayGame(game.id)}
              className="group overflow-hidden rounded-2xl border border-[#223151] bg-[#131D33] text-left flex flex-col shadow-sm transition hover:border-[#F5B82E]/75 active:scale-[0.98]"
            >
              <div className="relative w-full aspect-[16/10] overflow-hidden bg-[#0c1425]">
                <CasinoGameArtwork
                  gameId={game.id}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/55 via-transparent to-transparent" />
                <div className="absolute top-2 left-2">
                  <CardBadge badge={game.badge} />
                </div>
              </div>

              <div className="px-3 py-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2 bg-[#131D33]">
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-white leading-tight truncate">
                    {game.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {gameSubtitle(game)}
                  </div>
                </div>
                {game.code && (
                  <span className="hidden sm:inline-block shrink-0 rounded-md bg-[#0B1221]/90 border border-[#243558] px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300/90">
                    {game.code}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
