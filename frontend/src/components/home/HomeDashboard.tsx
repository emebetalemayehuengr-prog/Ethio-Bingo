import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Coins,
  Flame,
  LayoutGrid,
  Rocket,
  Sparkles,
  Star,
} from "lucide-react";
import type { CasinoGame, StakeOption } from "../../types";
import { CasinoGameArtwork } from "../casino/CasinoArtwork";

type HomeFilter = "all" | "bingo";

type HomeDashboardProps = {
  stakeOptions: StakeOption[];
  casinoGames: CasinoGame[];
  currency: string;
  getStakeCountdownSeconds?: (stake: StakeOption) => number | null;
  onOpenRooms: () => void;
  onOpenStake: (stake: StakeOption) => void;
  onOpenWallet: (tab?: "deposit" | "withdraw") => void;
  onOpenLive: () => void;
  onOpenHow: () => void;
  onOpenCasinoLobby: (initialFilter?: string) => void;
  onOpenCasinoGame: (gameId: string) => void;
};

function formatTimer(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "Live";
  }
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function CardBadgePill({ badge }: { badge: CasinoGame["badge"] }) {
  if (!badge) return null;
  if (badge === "HOT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/90 border border-amber-500/70 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-amber-300 whitespace-nowrap shadow">
        <Flame className="h-2.5 w-2.5 text-amber-400" />
        HOT
      </span>
    );
  }
  if (badge === "POPULAR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/95 border border-sky-300/70 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
        <Star className="h-2.5 w-2.5 fill-current" />
        POPULAR
      </span>
    );
  }
  if (badge === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 border border-rose-300/70 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
        <span className="h-1.5 w-1.5 rounded-full bg-white casino-pulse-dot" />
        LIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-600/95 border border-violet-300/70 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-white whitespace-nowrap shadow">
      <Star className="h-2.5 w-2.5 fill-current" />
      NEW
    </span>
  );
}

const PREVIEW_BALLS = [
  { num: 12, bg: "bg-gradient-to-b from-rose-400 to-rose-700 border-rose-200/80 text-white" },
  { num: 45, bg: "bg-gradient-to-b from-sky-300 to-blue-700 border-sky-200/80 text-white" },
  { num: 68, bg: "bg-gradient-to-b from-amber-300 to-amber-600 border-amber-100/90 text-[#1b1202]" },
];

export function HomeDashboard({
  stakeOptions,
  casinoGames,
  currency,
  getStakeCountdownSeconds,
  onOpenRooms,
  onOpenStake,
  onOpenWallet,
  onOpenLive,
  onOpenHow,
  onOpenCasinoLobby,
  onOpenCasinoGame,
}: HomeDashboardProps) {
  const [heroSlide, setHeroSlide] = useState(0);
  const [homeFilter, setHomeFilter] = useState<HomeFilter>("all");

  const visibleRooms = useMemo(() => {
    if (homeFilter === "bingo") return stakeOptions;
    return stakeOptions.slice(0, 2);
  }, [homeFilter, stakeOptions]);

  const featuredCasino = useMemo(() => {
    // Keep top 3 high-impact games visible on Home (prioritizing Juicy Fruits, Crash, Roulette/Multi Hot 5)
    return casinoGames.slice(0, 3);
  }, [casinoGames]);

  const juicyGame = useMemo(
    () => casinoGames.find((g) => g.id === "juicy-fruits-sunshine-rich") ?? null,
    [casinoGames],
  );

  const heroSlides = [
    { id: "jackpot", label: "Jackpot & Bonus" },
    { id: "juicy", label: "Juicy Fruits Sunshine Rich" },
    { id: "live", label: "Live Bingo Rooms" },
    { id: "casino", label: "Casino Originals" },
  ];

  return (
    <section className="w-full max-w-5xl mx-auto pb-28 sm:pb-10 space-y-4 casino-fade-up">
      {/* Hero Promo Carousel Banner */}
      <div className="space-y-2.5">
        {heroSlide === 0 && (
          <div className="relative overflow-hidden rounded-2xl border border-[#F5B82E]/55 bg-[radial-gradient(circle_at_22%_35%,#2f1a61_0%,#111936_48%,#0b1328_100%)] px-3.5 py-4 sm:px-6 sm:py-5 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
            {/* Subtle decorative floating bingo spheres & gold glow */}
            <div className="pointer-events-none absolute -left-4 -top-4 h-24 w-24 rounded-full bg-amber-400/15 blur-xl" />
            <div className="pointer-events-none absolute right-10 -bottom-6 h-24 w-24 rounded-full bg-emerald-400/15 blur-xl" />
            <span className="pointer-events-none absolute left-3 top-2 h-6 w-6 rounded-full bg-gradient-to-b from-sky-300 to-blue-700 opacity-55 flex items-center justify-center text-[9px] font-black text-white shadow">
              9
            </span>
            <span className="pointer-events-none absolute left-10 bottom-1.5 h-6 w-6 rounded-full bg-gradient-to-b from-violet-400 to-indigo-800 opacity-65 flex items-center justify-center text-[9px] font-black text-white shadow">
              40
            </span>

            <div className="relative z-10 grid !grid-cols-[1fr_auto_1fr] items-center !gap-2 sm:!gap-5">
              <button
                type="button"
                onClick={onOpenRooms}
                className="text-left sm:text-center pl-5 sm:pl-0 group"
              >
                <div className="text-base sm:text-2xl font-black tracking-tight text-[#F5B82E] leading-none group-hover:brightness-110 transition">
                  JACKPOT
                </div>
                <div className="text-[11px] sm:text-sm font-extrabold tracking-wide text-slate-100 mt-1 whitespace-nowrap">
                  &amp; LIVE GAMES
                </div>
              </button>

              <span className="h-8 w-8 rounded-full border border-[#F5B82E]/70 bg-[#121933]/90 text-[#F5B82E] text-[10px] font-black flex items-center justify-center shadow">
                OR
              </span>

              <div className="flex flex-col items-center text-center">
                <div className="text-xl sm:text-3xl font-black text-[#F5B82E] leading-none tabular-nums">
                  100%
                </div>
                <div className="text-[9px] sm:text-xs font-extrabold tracking-wider text-slate-100 uppercase mt-0.5 whitespace-nowrap">
                  Deposit Bonus
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWallet("deposit")}
                  className="mt-2 min-h-[30px] sm:min-h-[34px] px-3.5 sm:px-5 rounded-lg bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-[10px] sm:text-xs font-black tracking-wide uppercase shadow transition active:scale-95 whitespace-nowrap"
                >
                  Claim Now
                </button>
              </div>
            </div>
          </div>
        )}

        {heroSlide === 1 && (
          <button
            type="button"
            onClick={() => (juicyGame ? onOpenCasinoGame(juicyGame.id) : onOpenCasinoLobby("Slots"))}
            className="w-full relative overflow-hidden rounded-2xl border border-amber-400/60 bg-[radial-gradient(circle_at_75%_50%,#4f1d0b_0%,#141438_55%,#090e24_100%)] px-4 py-4 sm:px-6 flex items-center justify-between gap-4 text-left shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:brightness-105 transition"
          >
            <div className="min-w-0 space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/90 border border-amber-400/60 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                <Flame className="h-3 w-3 text-amber-400" />
                NEW SLOT · {juicyGame?.code ?? "SLOTS-03"}
              </span>
              <div className="text-lg sm:text-2xl font-black text-white leading-tight truncate">
                Juicy Fruits Sunshine Rich
              </div>
              <div className="text-xs text-amber-200/90">
                7 Free Spins · Hold &amp; Spin Sun Bonus · Max 466×
              </div>
            </div>
            <div className="h-20 w-24 sm:h-24 sm:w-28 shrink-0 rounded-xl overflow-hidden border border-amber-400/50 shadow-lg bg-[#060922]">
              <img
                src="/assets/aistudio/image_8bae4039.png"
                alt="Juicy Fruits Sunshine Rich"
                className="w-full h-full object-cover"
              />
            </div>
          </button>
        )}

        {heroSlide === 2 && (
          <button
            type="button"
            onClick={onOpenLive}
            className="w-full relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[linear-gradient(120deg,#0f2a3d,#131d33_55%,#1d1740)] px-4 py-5 sm:px-6 flex items-center justify-between gap-3 text-left shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:brightness-105 transition"
          >
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/80 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-black text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 casino-pulse-dot" />
                Real-Time Bingo
              </span>
              <div className="text-lg sm:text-2xl font-black text-white">
                Instant Live Number Calling
              </div>
              <div className="text-xs text-slate-300">
                Auto-mark your cartellas and claim instant {currency} prizes.
              </div>
            </div>
            <span className="min-h-[38px] px-4 rounded-xl bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center shrink-0">
              Open Live
            </span>
          </button>
        )}

        {heroSlide === 3 && (
          <button
            type="button"
            onClick={() => onOpenCasinoLobby("All")}
            className="w-full relative overflow-hidden rounded-2xl border border-sky-400/45 bg-[linear-gradient(120deg,#1a1f4a,#111a2e_55%,#27183c)] px-4 py-5 sm:px-6 flex items-center justify-between gap-3 text-left shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:brightness-105 transition"
          >
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-950/80 border border-sky-400/50 px-2.5 py-0.5 text-[10px] font-black text-sky-300 uppercase">
                <Sparkles className="h-3 w-3" />
                40bingo Originals
              </span>
              <div className="text-lg sm:text-2xl font-black text-white">
                {casinoGames.length} Playable Casino Games
              </div>
              <div className="text-xs text-slate-300">
                Crash, Slots, Roulette, Mines, Dice &amp; Plinko wired to your {currency} wallet.
              </div>
            </div>
            <span className="min-h-[38px] px-4 rounded-xl bg-[#F5B82E] text-[#0B1221] text-xs font-black flex items-center shrink-0">
              Explore
            </span>
          </button>
        )}

        {/* Carousel Pagination Dots */}
        <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Promotions">
          {heroSlides.map((slide, idx) => {
            const active = heroSlide === idx;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={slide.label}
                onClick={() => setHeroSlide(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  active ? "w-6 bg-[#F5B82E]" : "w-1.5 bg-slate-600/80 hover:bg-slate-400"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Category Quick Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setHomeFilter("all")}
          className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition border ${
            homeFilter === "all"
              ? "bg-[#F5B82E] border-[#F5B82E] text-[#0B1221] shadow-sm"
              : "bg-[#131D33] border-[#223151] text-slate-200 hover:border-[#F5B82E]/60"
          }`}
        >
          All
        </button>

        <button
          type="button"
          onClick={() => setHomeFilter("bingo")}
          className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition border ${
            homeFilter === "bingo"
              ? "bg-[#F5B82E] border-[#F5B82E] text-[#0B1221] shadow-sm"
              : "bg-[#131D33] border-[#223151] text-slate-200 hover:border-[#F5B82E]/60"
          }`}
        >
          <Coins className={`h-3.5 w-3.5 ${homeFilter === "bingo" ? "text-[#0B1221]" : "text-[#F5B82E]"}`} />
          Bingo
        </button>

        <button
          type="button"
          onClick={onOpenLive}
          className="min-h-[38px] px-3.5 rounded-full bg-[#131D33] border border-[#223151] text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-rose-400/70 transition"
        >
          <span className="h-2 w-2 rounded-full bg-rose-500 casino-pulse-dot" />
          Live
        </button>

        <button
          type="button"
          onClick={() => onOpenCasinoLobby("Crash")}
          className="min-h-[38px] px-3.5 rounded-full bg-[#131D33] border border-[#223151] text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-[#F5B82E]/60 transition"
        >
          <Rocket className="h-3.5 w-3.5 text-rose-400" />
          Crash
        </button>

        <button
          type="button"
          onClick={() => onOpenCasinoLobby("Slots")}
          className="min-h-[38px] px-3.5 rounded-full bg-[#131D33] border border-[#223151] text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-[#F5B82E]/60 transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#F5B82E]" />
          Slots
        </button>

        <button
          type="button"
          onClick={onOpenHow}
          className="min-h-[38px] px-3.5 rounded-full bg-[#131D33] border border-[#223151] text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-[#F5B82E]/60 transition"
        >
          <BookOpen className="h-3.5 w-3.5 text-sky-300" />
          How to Play
        </button>
      </div>

      {/* Quick Play Bingo Rooms */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-[#F5B82E]" />
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              Quick Play Bingo Rooms
            </h2>
          </div>
          {stakeOptions.length > 2 && homeFilter === "all" && (
            <button
              type="button"
              onClick={onOpenRooms}
              className="text-xs font-bold text-[#F5B82E] hover:underline whitespace-nowrap"
            >
              All Rooms →
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {visibleRooms.map((opt, idx) => {
            const isPlaying = opt.room_phase === "playing" || opt.status === "playing";
            const countdown = getStakeCountdownSeconds ? getStakeCountdownSeconds(opt) : opt.countdown_seconds;
            const timerLabel = formatTimer(countdown);

            return (
              <article
                key={opt.id}
                className="rounded-2xl border border-[#223151] bg-[#131D33]/95 px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm hover:border-[#F5B82E]/50 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-slate-300">
                    Room {idx + 1}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg sm:text-xl font-black text-white tabular-nums leading-none whitespace-nowrap">
                      {opt.stake} {currency}
                    </span>
                    {isPlaying ? (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/90 border border-emerald-500/70 px-2 py-0.5 text-[10px] font-black text-emerald-400 uppercase whitespace-nowrap">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 casino-pulse-dot" />
                          Live
                        </span>
                        {countdown !== null && (
                          <span className="rounded-full bg-[#1C2845] border border-[#2C3F68] px-2 py-0.5 text-[11px] font-bold text-slate-200 tabular-nums whitespace-nowrap">
                            {timerLabel}
                          </span>
                        )}
                      </>
                    ) : countdown !== null ? (
                      <span className="rounded-full bg-[#1C2845] border border-[#2C3F68] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300 tabular-nums whitespace-nowrap">
                        Starts in {timerLabel}
                      </span>
                    ) : opt.possible_win ? (
                      <span className="rounded-full bg-[#1C2845] border border-[#2C3F68] px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums whitespace-nowrap">
                        Win {opt.possible_win} {currency}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#1C2845] border border-[#2C3F68] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                        Open
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {isPlaying && (
                    <div className="hidden min-[380px]:flex items-center gap-1" aria-hidden="true">
                      {PREVIEW_BALLS.map((ball) => (
                        <span
                          key={ball.num}
                          className={`h-7 w-7 rounded-full border text-[10px] font-black flex items-center justify-center shadow ${ball.bg}`}
                        >
                          {ball.num}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenStake(opt)}
                    className="min-h-[42px] px-5 rounded-xl bg-[#F5B82E] hover:bg-[#FFCA4E] text-[#0B1221] text-xs sm:text-sm font-black tracking-wide uppercase shadow-sm transition active:scale-[0.97] whitespace-nowrap"
                  >
                    JOIN
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Popular Casino Games Strip */}
      {homeFilter === "all" && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              Popular Casino Games
            </h2>
            <button
              type="button"
              onClick={() => onOpenCasinoLobby("All")}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#F5B82E] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              See All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid !grid-cols-3 !gap-2.5 sm:!gap-3.5">
            {featuredCasino.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onOpenCasinoGame(game.id)}
                className="group overflow-hidden rounded-2xl border border-[#223151] bg-[#131D33] text-left flex flex-col transition hover:border-[#F5B82E] active:scale-[0.98] shadow-sm"
              >
                <div className="relative w-full aspect-[10/9] overflow-hidden bg-[#0c1425]">
                  <CasinoGameArtwork
                    gameId={game.id}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/60 via-transparent to-transparent" />
                  <div className="absolute top-1.5 right-1.5">
                    <CardBadgePill badge={game.badge} />
                  </div>
                </div>
                <div className="px-2 py-2.5 sm:px-3 bg-[#131D33]">
                  <div className="text-[11px] sm:text-sm font-extrabold text-white leading-tight truncate">
                    {game.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
