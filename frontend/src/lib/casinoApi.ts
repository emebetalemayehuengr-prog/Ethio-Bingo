import { getAuthToken } from "../api";
import type { CasinoGame, CasinoRoundLog, ProvablyFairProof } from "../types";

/**
 * DEMO_MODE flag for local offline UI testing without hitting the backend API.
 * Keep `false` in production so balances and outcomes are always server-authoritative.
 */
export const DEMO_MODE = false;

export type SlotSymbol =
  | "CHERRY"
  | "LEMON"
  | "ORANGE"
  | "PLUM"
  | "GRAPES"
  | "WATERMELON"
  | "BELL"
  | "DOLLAR"
  | "SEVEN"
  | "WILD";

export type WinningLine = {
  line_index: number;
  symbol: SlotSymbol;
  coords: Array<[number, number]>;
  base_multiplier: number;
};

export type RouletteBetType =
  | "red"
  | "black"
  | "even"
  | "odd"
  | "low"
  | "high"
  | "dozen1"
  | "dozen2"
  | "dozen3"
  | "number";

export type SlotsSpinResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  win_type: "multi" | "line" | "none";
  reels: SlotSymbol[][];
  payline: SlotSymbol[];
  winning_lines: WinningLine[];
  bonus_multiplier: number;
  base_line_sum: number;
  can_gamble: boolean;
  bet_amount: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type SlotsGambleResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  card_suit: "hearts" | "diamonds" | "clubs" | "spades";
  card_rank: string;
  card_color: "red" | "black";
  guess: "red" | "black";
  staked_amount: number;
  payout: number;
  steps_won: number;
  can_gamble: boolean;
  new_balance: number;
};

export type JuicySymbol =
  | "SEVEN"
  | "BAR"
  | "WATERMELON"
  | "GRAPES"
  | "PLUM"
  | "ORANGE"
  | "LEMON"
  | "CHERRY"
  | "SCATTER"
  | "WILD"
  | "CASH_SUN"
  | "ADD_SUN"
  | "COLLECT_SUN";

export type JuicyWinningLine = {
  line_index: number;
  symbol: JuicySymbol;
  count: 3 | 4 | 5;
  coords: Array<[number, number]>;
  payout: number;
  multiplier: number;
};

export type JuicySunCell = {
  col: number;
  row: number;
  kind: "CASH_SUN" | "ADD_SUN" | "COLLECT_SUN";
  multiplier: number;
  value: number;
};

export type JuicyBonusState = {
  active: boolean;
  type: "free_spins" | "hold_spin";
  round_id: string;
  free_spins_remaining?: number;
  free_spins_total?: number;
  free_spins_win?: number;
  respins_remaining?: number;
  locked_suns?: JuicySunCell[];
  bonus_total?: number;
};

export type JuicySpinResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  reels: JuicySymbol[][];
  sun_values: Record<string, number>;
  winning_lines: JuicyWinningLine[];
  bet_amount: number;
  payout: number;
  multiplier: number;
  scatter_count: number;
  sun_count: number;
  bonus: JuicyBonusState | null;
  max_win: number;
  new_balance: number;
  created_at: string;
  provably_fair: ProvablyFairProof;
};

export type JuicyFreeSpinResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  reels: JuicySymbol[][];
  winning_lines: JuicyWinningLine[];
  bet_amount: number;
  payout: number;
  multiplier: number;
  bonus: JuicyBonusState;
  new_balance: number;
};

export type JuicyRespinResponse = {
  game_code: string;
  round_id: string;
  landed_new_sun: boolean;
  new_cells: JuicySunCell[];
  bonus_payout: number;
  bonus: JuicyBonusState;
  new_balance: number;
};

export type JuicyStateResponse = {
  game_code: string;
  is_first_visit: boolean;
  reels: JuicySymbol[][];
  sun_values: Record<string, number>;
  winning_lines: JuicyWinningLine[];
  bet_amount: number;
  payout: number;
  round_id: string | null;
  bonus: JuicyBonusState | null;
  new_balance: number;
  updated_at: string;
};

export type CrashBetResponse = {
  game_code: string;
  round_id: string;
  status: "active";
  bet_amount: number;
  growth_rate: number;
  started_at_ms: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type CrashCashoutResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "crashed";
  status: "cashed_out" | "crashed";
  crash_point: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type RouletteSpinResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  winning_number: number;
  winning_color: "green" | "red" | "black";
  bet_type: RouletteBetType;
  bet_number: number | null;
  bet_amount: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type MinesStartResponse = {
  game_code: string;
  round_id: string;
  status: "active";
  bet_amount: number;
  mines_count: number;
  revealed_tiles: number[];
  current_multiplier: number;
  next_multiplier: number;
  potential_payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type MinesRevealResponse = {
  game_code: string;
  round_id: string;
  outcome: "safe" | "win" | "loss";
  status: "active" | "cashed_out" | "busted";
  tile_index: number;
  is_mine: boolean;
  revealed_tiles: number[];
  mine_positions?: number[];
  current_multiplier?: number;
  next_multiplier?: number;
  potential_payout?: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type MinesCashoutResponse = {
  game_code: string;
  round_id: string;
  outcome: "win";
  status: "cashed_out";
  revealed_tiles: number[];
  mine_positions: number[];
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type DiceRollResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  rolled_number: number;
  target: number;
  direction: "over" | "under";
  win_chance: number;
  bet_amount: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export type PlinkoDropResponse = {
  game_code: string;
  round_id: string;
  outcome: "win" | "loss";
  rows: 8 | 12;
  risk: "low" | "medium" | "high";
  path: Array<"L" | "R">;
  bucket_index: number;
  multipliers: number[];
  bet_amount: number;
  multiplier: number;
  payout: number;
  new_balance: number;
  provably_fair: ProvablyFairProof;
};

export class CasinoApiError extends Error {
  status: number;
  idempotencyKey: string;

  constructor(message: string, status: number, idempotencyKey: string) {
    super(message);
    this.name = "CasinoApiError";
    this.status = status;
    this.idempotencyKey = idempotencyKey;
  }
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

const isSameOriginHost = (() => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.endsWith(".run.app")
  );
})();

const runtimeApiBase =
  typeof window !== "undefined"
    ? (window as Window & { __RUNTIME_CONFIG__?: { API_BASE?: string } }).__RUNTIME_CONFIG__?.API_BASE?.trim()
    : undefined;
const normalizedRuntimeApiBase = runtimeApiBase ? runtimeApiBase.replace(/\/+$/, "") : "";

const API_BASE = isSameOriginHost
  ? ""
  : normalizedRuntimeApiBase ||
    ((import.meta.env.VITE_API_BASE as string | undefined)?.trim().replace(/\/+$/, "") || "");

async function casinoRequest<T>(
  path: string,
  method: "GET" | "POST",
  body?: Record<string, unknown>,
  explicitKey?: string,
): Promise<T> {
  const idempotencyKey = explicitKey ?? (method === "POST" ? createIdempotencyKey() : "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const payload = method === "POST" ? { ...(body ?? {}), idempotency_key: idempotencyKey } : undefined;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      body: payload ? JSON.stringify(payload) : undefined,
    });
  } catch {
    throw new CasinoApiError(
      "Network error. Retrying with the same key keeps your balance safe.",
      0,
      idempotencyKey,
    );
  }

  const data = (await response.json().catch(() => ({}))) as { detail?: string; error?: string };
  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : typeof data.error === "string"
          ? data.error
          : response.status === 401
            ? "Please sign in again to play."
            : "Request failed. Please try again.";
    throw new CasinoApiError(message, response.status, idempotencyKey);
  }

  return data as T;
}

export const DEFAULT_CASINO_GAMES: CasinoGame[] = [
  {
    id: "juicy-fruits-sunshine-rich",
    code: "SLOTS-03",
    title: "Juicy Fruits Sunshine Rich",
    subtitle: "5×3 · 10 paylines · Free Spins & Sun Hold & Spin",
    description: "Classic starry fruit slot with 7 Free Spins, Wilds on reels 2–4, and Hold & Spin Cash/Add/Collect Sun bonus.",
    category: "Slots",
    badge: "HOT",
    rtp: 95.8,
    min_bet: 0.1,
    max_bet: 500,
    max_multiplier: 466,
    volatility: "high",
    provider: "40bingo Originals",
  },
  {
    id: "crash-aviator",
    code: "CRASH-01",
    title: "Crash / Aviator",
    subtitle: "Rising multiplier curve & auto-cashout",
    description: "Watch the red plane climb and cash out before it flies away.",
    category: "Crash",
    badge: "HOT",
    rtp: 96.0,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 100,
    volatility: "high",
    provider: "40bingo Originals",
  },
  {
    id: "spin-and-win",
    code: "SLOTS-02",
    title: "Multi Hot 5",
    subtitle: "3×3 fiery fruit slot · 5 paylines · 5× reel",
    description: "Classic fiery fruit slot with Wilds, 5 fixed paylines, 1×–5× multiplier reel, and X2 gamble.",
    category: "Slots",
    badge: "HOT",
    rtp: 96.5,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 400,
    volatility: "medium",
    provider: "40bingo Originals",
  },
  {
    id: "roulette-live",
    code: "ROULETTE-03",
    title: "Roulette Live",
    subtitle: "European single-zero wheel",
    description: "Bet on colors, parity, ranges, dozens, or any straight number 0–36.",
    category: "Roulette",
    badge: "LIVE",
    rtp: 97.3,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 36,
    volatility: "medium",
    provider: "40bingo Originals",
  },
  {
    id: "mines",
    code: "MINES-04",
    title: "Mines",
    subtitle: "5×5 gem & bomb grid",
    description: "Uncover diamonds for rising multipliers and cash out before hitting a mine.",
    category: "Instant Win",
    badge: "NEW",
    rtp: 96.0,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 100,
    volatility: "high",
    provider: "40bingo Originals",
  },
  {
    id: "dice-roll",
    code: "DICE-05",
    title: "Dice Roll",
    subtitle: "Target over/under slider",
    description: "Pick your win chance from 2% to 98% for instant multiplier payouts.",
    category: "Instant Win",
    badge: null,
    rtp: 97.0,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 48.5,
    volatility: "low",
    provider: "40bingo Originals",
  },
  {
    id: "plinko",
    code: "PLINKO-06",
    title: "Plinko",
    subtitle: "Ball-drop peg pyramid",
    description: "Drop golden balls across 8 or 12 rows into multiplier buckets.",
    category: "Instant Win",
    badge: null,
    rtp: 96.5,
    min_bet: 1,
    max_bet: 5000,
    max_multiplier: 45,
    volatility: "medium",
    provider: "40bingo Originals",
  },
];

export const casinoApi = {
  fetchCatalog() {
    return casinoRequest<{ items: CasinoGame[] }>("/api/casino/games", "GET");
  },
  fetchHistory() {
    return casinoRequest<{ items: CasinoRoundLog[] }>("/api/casino/history", "GET");
  },
  spinSlots(betAmount: number, idempotencyKey?: string) {
    return casinoRequest<SlotsSpinResponse>(
      "/api/casino/slots/spin",
      "POST",
      { bet_amount: betAmount },
      idempotencyKey,
    );
  },
  gambleSlots(roundId: string, guess: "red" | "black", idempotencyKey?: string) {
    return casinoRequest<SlotsGambleResponse>(
      "/api/casino/slots/gamble",
      "POST",
      { round_id: roundId, guess },
      idempotencyKey,
    );
  },
  juicyGetState() {
    return casinoRequest<JuicyStateResponse>("/api/casino/juicy/state", "GET");
  },
  juicySpin(betAmount: number, idempotencyKey?: string) {
    return casinoRequest<JuicySpinResponse>(
      "/api/casino/juicy/spin",
      "POST",
      { bet_amount: betAmount },
      idempotencyKey,
    );
  },
  juicyFreeSpin(roundId: string, idempotencyKey?: string) {
    return casinoRequest<JuicyFreeSpinResponse>(
      "/api/casino/juicy/freespin",
      "POST",
      { round_id: roundId },
      idempotencyKey,
    );
  },
  juicyRespin(roundId: string, idempotencyKey?: string) {
    return casinoRequest<JuicyRespinResponse>(
      "/api/casino/juicy/respin",
      "POST",
      { round_id: roundId },
      idempotencyKey,
    );
  },
  placeCrashBet(betAmount: number, idempotencyKey?: string) {
    return casinoRequest<CrashBetResponse>(
      "/api/casino/crash/bet",
      "POST",
      { bet_amount: betAmount },
      idempotencyKey,
    );
  },
  cashoutCrash(
    roundId: string,
    opts?: { target_multiplier?: number; settle_crash?: boolean },
    idempotencyKey?: string,
  ) {
    return casinoRequest<CrashCashoutResponse>(
      "/api/casino/crash/cashout",
      "POST",
      {
        round_id: roundId,
        ...(opts?.target_multiplier !== undefined ? { target_multiplier: opts.target_multiplier } : {}),
        ...(opts?.settle_crash ? { settle_crash: true } : {}),
      },
      idempotencyKey,
    );
  },
  spinRoulette(
    betAmount: number,
    betType: RouletteBetType,
    betNumber?: number | null,
    idempotencyKey?: string,
  ) {
    return casinoRequest<RouletteSpinResponse>(
      "/api/casino/roulette/spin",
      "POST",
      {
        bet_amount: betAmount,
        bet_type: betType,
        ...(betType === "number" ? { bet_number: betNumber } : {}),
      },
      idempotencyKey,
    );
  },
  startMines(betAmount: number, minesCount: number, idempotencyKey?: string) {
    return casinoRequest<MinesStartResponse>(
      "/api/casino/mines/start",
      "POST",
      { bet_amount: betAmount, mines_count: minesCount },
      idempotencyKey,
    );
  },
  revealMinesTile(roundId: string, tileIndex: number, idempotencyKey?: string) {
    return casinoRequest<MinesRevealResponse>(
      "/api/casino/mines/reveal",
      "POST",
      { round_id: roundId, tile_index: tileIndex },
      idempotencyKey,
    );
  },
  cashoutMines(roundId: string, idempotencyKey?: string) {
    return casinoRequest<MinesCashoutResponse>(
      "/api/casino/mines/cashout",
      "POST",
      { round_id: roundId },
      idempotencyKey,
    );
  },
  rollDice(betAmount: number, target: number, direction: "over" | "under", idempotencyKey?: string) {
    return casinoRequest<DiceRollResponse>(
      "/api/casino/dice/roll",
      "POST",
      { bet_amount: betAmount, target, direction },
      idempotencyKey,
    );
  },
  dropPlinko(betAmount: number, rows: 8 | 12, risk: "low" | "medium" | "high", idempotencyKey?: string) {
    return casinoRequest<PlinkoDropResponse>(
      "/api/casino/plinko/drop",
      "POST",
      { bet_amount: betAmount, rows, risk },
      idempotencyKey,
    );
  },
};
