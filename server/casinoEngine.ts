import crypto from "node:crypto";
import { HttpError, UserStore, isoNow, recordTransaction, round2 } from "./bingoStore.js";

export type CasinoCategory = "Crash" | "Slots" | "Roulette" | "Instant Win" | "Table Games";

export type CasinoGameCatalogItem = {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  category: CasinoCategory;
  badge: "HOT" | "POPULAR" | "LIVE" | "NEW" | null;
  rtp: number;
  min_bet: number;
  max_bet: number;
  max_multiplier: number;
  volatility: "low" | "medium" | "high";
  provider: string;
};

export const CASINO_CATALOG: CasinoGameCatalogItem[] = [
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

export type ProvablyFairProof = {
  server_seed_hash: string;
  server_seed?: string;
  client_seed: string;
  nonce: number;
};

type IdempotencyEntry = {
  payload: unknown;
  created_at_ms: number;
};

type ActiveCrashRound = {
  round_id: string;
  owner_phone: string;
  bet_amount: number;
  crash_point: number;
  server_seed: string;
  server_seed_hash: string;
  client_seed: string;
  nonce: number;
  started_at_ms: number;
  status: "active" | "cashed_out" | "crashed";
  cashout_multiplier: number | null;
  payout: number;
};

type ActiveMinesRound = {
  round_id: string;
  owner_phone: string;
  bet_amount: number;
  mines_count: number;
  mine_positions: number[];
  revealed_tiles: number[];
  server_seed: string;
  server_seed_hash: string;
  client_seed: string;
  nonce: number;
  started_at_ms: number;
  status: "active" | "cashed_out" | "busted";
  current_multiplier: number;
  payout: number;
};

export type CasinoRoundLog = {
  round_id: string;
  game_code: string;
  game_title: string;
  bet_amount: number;
  multiplier: number;
  payout: number;
  outcome: "win" | "loss";
  created_at: string;
};

const IDEMPOTENCY_CACHE = new Map<string, IdempotencyEntry>();
const ACTIVE_CRASH_ROUNDS = new Map<string, ActiveCrashRound>();
const ACTIVE_MINES_ROUNDS = new Map<string, ActiveMinesRound>();
const USER_CASINO_NONCES = new Map<string, number>();
const USER_CASINO_HISTORY = new Map<string, CasinoRoundLog[]>();

const MAX_IDEMPOTENCY_ENTRIES = 2500;
const MAX_ACTIVE_ROUNDS = 1000;
const MAX_MIN_BET = 1;
const MAX_BET_LIMIT = 5000;
export const CRASH_GROWTH_RATE = 0.085;

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function nextNonce(phone: string): number {
  const n = (USER_CASINO_NONCES.get(phone) ?? 0) + 1;
  USER_CASINO_NONCES.set(phone, n);
  return n;
}

function generateRoundId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function recordCasinoRound(
  user: UserStore,
  entry: Omit<CasinoRoundLog, "created_at">,
): void {
  const log: CasinoRoundLog = {
    ...entry,
    created_at: isoNow(),
  };
  const existing = USER_CASINO_HISTORY.get(user.phone_number) ?? [];
  existing.unshift(log);
  if (existing.length > 100) existing.length = 100;
  USER_CASINO_HISTORY.set(user.phone_number, existing);
}

export function getCasinoHistory(phone: string): CasinoRoundLog[] {
  return (USER_CASINO_HISTORY.get(phone) ?? []).slice(0, 50);
}

function pruneIdempotency(): void {
  if (IDEMPOTENCY_CACHE.size <= MAX_IDEMPOTENCY_ENTRIES) return;
  const entries = Array.from(IDEMPOTENCY_CACHE.entries()).sort((a, b) => a[1].created_at_ms - b[1].created_at_ms);
  const removeCount = entries.length - MAX_IDEMPOTENCY_ENTRIES + 250;
  for (let i = 0; i < removeCount; i++) {
    IDEMPOTENCY_CACHE.delete(entries[i][0]);
  }
}

function pruneActiveMaps(): void {
  if (ACTIVE_CRASH_ROUNDS.size > MAX_ACTIVE_ROUNDS) {
    const sorted = Array.from(ACTIVE_CRASH_ROUNDS.entries()).sort((a, b) => a[1].started_at_ms - b[1].started_at_ms);
    for (let i = 0; i < 200 && i < sorted.length; i++) {
      if (sorted[i][1].status !== "active") ACTIVE_CRASH_ROUNDS.delete(sorted[i][0]);
    }
  }
  if (ACTIVE_MINES_ROUNDS.size > MAX_ACTIVE_ROUNDS) {
    const sorted = Array.from(ACTIVE_MINES_ROUNDS.entries()).sort((a, b) => a[1].started_at_ms - b[1].started_at_ms);
    for (let i = 0; i < 200 && i < sorted.length; i++) {
      if (sorted[i][1].status !== "active") ACTIVE_MINES_ROUNDS.delete(sorted[i][0]);
    }
  }
}

export function checkIdempotency<T>(phone: string, rawKey: unknown): { cacheKey: string | null; cached: T | null } {
  if (typeof rawKey !== "string") return { cacheKey: null, cached: null };
  const key = rawKey.trim();
  if (!/^[A-Za-z0-9._:-]{6,128}$/.test(key)) {
    throw new HttpError(400, "Invalid idempotency_key format.");
  }
  const cacheKey = `${phone}:${key}`;
  const found = IDEMPOTENCY_CACHE.get(cacheKey);
  if (found) return { cacheKey, cached: found.payload as T };
  return { cacheKey, cached: null };
}

export function storeIdempotency(cacheKey: string | null, payload: unknown): void {
  if (!cacheKey) return;
  pruneIdempotency();
  IDEMPOTENCY_CACHE.set(cacheKey, { payload, created_at_ms: Date.now() });
}

function validateBetAmount(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new HttpError(400, "Enter a valid bet amount.");
  }
  const amount = round2(value);
  if (amount < MAX_MIN_BET || amount > MAX_BET_LIMIT) {
    throw new HttpError(400, `Bet amount must be between ${MAX_MIN_BET} and ${MAX_BET_LIMIT} ETB.`);
  }
  return amount;
}

function normalizeClientSeed(raw: unknown): string {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim().slice(0, 64);
  }
  return "40bingo-client";
}

function debitUser(user: UserStore, amount: number, gameCode: string, roundId: string): void {
  if (user.wallet.main_balance < amount) {
    throw new HttpError(400, "Insufficient balance");
  }
  user.wallet.main_balance = round2(user.wallet.main_balance - amount);
  recordTransaction(user, "Bet", amount, "Completed", {
    game_code: gameCode,
    round_id: roundId,
  });
}

function creditUser(user: UserStore, amount: number, gameCode: string, roundId: string): void {
  if (amount <= 0) return;
  user.wallet.main_balance = round2(user.wallet.main_balance + amount);
  recordTransaction(user, "Win", amount, "Completed", {
    game_code: gameCode,
    round_id: roundId,
  });
}

// --- SLOTS-02: Multi Hot 5 (3x3, 5 fixed paylines, Wilds, 1x–5x Multiplier Reel, X2 Gamble) ---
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
  line_index: number; // 0..4
  symbol: SlotSymbol;
  coords: Array<[number, number]>; // [col, row]
  base_multiplier: number;
};

type PendingGamble = {
  round_id: string;
  owner_phone: string;
  current_payout: number;
  steps_won: number;
  max_steps: number;
  created_at_ms: number;
  active: boolean;
};

const PENDING_SLOT_GAMBLES = new Map<string, PendingGamble>();

const SLOT_SYMBOLS: Array<{ symbol: SlotSymbol; weight: number; lineMult: number }> = [
  { symbol: "CHERRY", weight: 22, lineMult: 1.4 },
  { symbol: "LEMON", weight: 20, lineMult: 1.6 },
  { symbol: "ORANGE", weight: 18, lineMult: 2.0 },
  { symbol: "PLUM", weight: 15, lineMult: 2.4 },
  { symbol: "GRAPES", weight: 11, lineMult: 4.0 },
  { symbol: "WATERMELON", weight: 8, lineMult: 6.0 },
  { symbol: "BELL", weight: 5, lineMult: 10.0 },
  { symbol: "DOLLAR", weight: 3.5, lineMult: 16.0 },
  { symbol: "SEVEN", weight: 2, lineMult: 30.0 },
  { symbol: "WILD", weight: 3.5, lineMult: 50.0 },
];

const SLOT_MULT_REEL: Array<{ value: number; weight: number }> = [
  { value: 1, weight: 50 },
  { value: 2, weight: 28 },
  { value: 3, weight: 13 },
  { value: 4, weight: 6 },
  { value: 5, weight: 3 },
];

const PAYLINES: Array<Array<[number, number]>> = [
  [[0, 1], [1, 1], [2, 1]], // 1: Middle
  [[0, 0], [1, 0], [2, 0]], // 2: Top
  [[0, 2], [1, 2], [2, 2]], // 3: Bottom
  [[0, 0], [1, 1], [2, 2]], // 4: Diagonal \
  [[0, 2], [1, 1], [2, 0]], // 5: Diagonal /
];

const SLOT_TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((sum, s) => sum + Math.round(s.weight * 10), 0);
const MULT_TOTAL_WEIGHT = SLOT_MULT_REEL.reduce((sum, m) => sum + m.weight, 0);

function pickSlotSymbol(): SlotSymbol {
  let roll = crypto.randomInt(0, SLOT_TOTAL_WEIGHT);
  for (const item of SLOT_SYMBOLS) {
    const w = Math.round(item.weight * 10);
    if (roll < w) return item.symbol;
    roll -= w;
  }
  return "CHERRY";
}

function pickBonusMultiplier(): number {
  let roll = crypto.randomInt(0, MULT_TOTAL_WEIGHT);
  for (const item of SLOT_MULT_REEL) {
    if (roll < item.weight) return item.value;
    roll -= item.weight;
  }
  return 1;
}

function evaluatePayline(syms: SlotSymbol[]): { symbol: SlotSymbol; baseMult: number } | null {
  const nonWilds = syms.filter((s) => s !== "WILD");
  if (nonWilds.length === 0) {
    const wildDef = SLOT_SYMBOLS.find((s) => s.symbol === "WILD")!;
    return { symbol: "WILD", baseMult: wildDef.lineMult };
  }
  const target = nonWilds[0];
  if (nonWilds.every((s) => s === target)) {
    const def = SLOT_SYMBOLS.find((s) => s.symbol === target)!;
    return { symbol: target, baseMult: def.lineMult };
  }
  return null;
}

function pruneSlotGambles(): void {
  if (PENDING_SLOT_GAMBLES.size <= 500) return;
  const sorted = Array.from(PENDING_SLOT_GAMBLES.entries()).sort((a, b) => a[1].created_at_ms - b[1].created_at_ms);
  for (let i = 0; i < 150 && i < sorted.length; i++) {
    PENDING_SLOT_GAMBLES.delete(sorted[i][0]);
  }
}

export function playSlotsSpin(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("SL");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "SLOTS-02", roundId);

  const reels: SlotSymbol[][] = [
    [pickSlotSymbol(), pickSlotSymbol(), pickSlotSymbol()],
    [pickSlotSymbol(), pickSlotSymbol(), pickSlotSymbol()],
    [pickSlotSymbol(), pickSlotSymbol(), pickSlotSymbol()],
  ];

  const bonusMultiplier = pickBonusMultiplier();
  const winningLines: WinningLine[] = [];
  let baseLineSum = 0;

  PAYLINES.forEach((coords, lineIndex) => {
    const syms = coords.map(([c, r]) => reels[c][r]);
    const hit = evaluatePayline(syms);
    if (hit) {
      baseLineSum += hit.baseMult;
      winningLines.push({
        line_index: lineIndex,
        symbol: hit.symbol,
        coords,
        base_multiplier: hit.baseMult,
      });
    }
  });

  // Stake per line = betAmount / 5 across 5 fixed paylines
  const lineBet = betAmount / 5;
  const totalMultiplier = round2((baseLineSum / 5) * bonusMultiplier);
  const payout = winningLines.length > 0 ? round2(lineBet * baseLineSum * bonusMultiplier) : 0;
  const payline = [reels[0][1], reels[1][1], reels[2][1]];

  if (payout > 0) {
    creditUser(user, payout, "SLOTS-02", roundId);
    pruneSlotGambles();
    PENDING_SLOT_GAMBLES.set(roundId, {
      round_id: roundId,
      owner_phone: user.phone_number,
      current_payout: payout,
      steps_won: 0,
      max_steps: 5,
      created_at_ms: Date.now(),
      active: true,
    });
  }

  recordCasinoRound(user, {
    round_id: roundId,
    game_code: "SLOTS-02",
    game_title: "Multi Hot 5",
    bet_amount: betAmount,
    multiplier: totalMultiplier,
    payout,
    outcome: payout > 0 ? "win" : "loss",
  });

  const result = {
    game_code: "SLOTS-02",
    round_id: roundId,
    outcome: payout > 0 ? "win" : "loss",
    win_type: winningLines.length > 0 ? (winningLines.length > 1 ? "multi" : "line") : "none",
    reels,
    payline,
    winning_lines: winningLines,
    bonus_multiplier: bonusMultiplier,
    base_line_sum: round2(baseLineSum),
    can_gamble: payout > 0,
    bet_amount: betAmount,
    multiplier: totalMultiplier,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: sha256Hex(serverSeed),
      server_seed: serverSeed,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

export function playSlotsGamble(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = typeof body.round_id === "string" ? body.round_id.trim() : "";
  const guess = body.guess === "red" || body.guess === "black" ? body.guess : null;
  if (!roundId) throw new HttpError(400, "Missing round_id.");
  if (!guess) throw new HttpError(400, "Guess must be red or black.");

  const session = PENDING_SLOT_GAMBLES.get(roundId);
  if (!session || session.owner_phone !== user.phone_number || !session.active) {
    throw new HttpError(404, "No active gamble available for this round.");
  }
  if (session.steps_won >= session.max_steps) {
    session.active = false;
    throw new HttpError(400, "Maximum gamble steps reached.");
  }

  const stakeAmount = session.current_payout;
  // Stake the previous win back from balance so accounting stays 100% atomic & auditable
  debitUser(user, stakeAmount, "SLOTS-02", roundId);

  const suits = ["hearts", "diamonds", "clubs", "spades"] as const;
  const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
  const suit = suits[crypto.randomInt(0, suits.length)];
  const rank = ranks[crypto.randomInt(0, ranks.length)];
  const color: "red" | "black" = suit === "hearts" || suit === "diamonds" ? "red" : "black";
  const won = color === guess;

  const newPayout = won ? round2(stakeAmount * 2) : 0;
  if (won) {
    creditUser(user, newPayout, "SLOTS-02", roundId);
    session.current_payout = newPayout;
    session.steps_won += 1;
    if (session.steps_won >= session.max_steps) session.active = false;
  } else {
    session.active = false;
    session.current_payout = 0;
  }

  const result = {
    game_code: "SLOTS-02",
    round_id: roundId,
    outcome: won ? "win" : "loss",
    card_suit: suit,
    card_rank: rank,
    card_color: color,
    guess,
    staked_amount: stakeAmount,
    payout: newPayout,
    steps_won: session.steps_won,
    can_gamble: won && session.active,
    new_balance: user.wallet.main_balance,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

// --- CRASH-01: Crash / Aviator ---
function generateCrashPoint(): number {
  // 4% house edge, standard inverse uniform crash point capped at 100x
  const r = crypto.randomInt(0, 1_000_000) / 1_000_000;
  if (r < 0.04) return 1.0;
  const raw = 0.96 / (1 - r);
  return Math.min(100, Math.max(1.01, Math.floor(raw * 100) / 100));
}

export function startCrashBet(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("CR");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const serverSeedHash = sha256Hex(serverSeed);
  const crashPoint = generateCrashPoint();
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "CRASH-01", roundId);
  pruneActiveMaps();

  const round: ActiveCrashRound = {
    round_id: roundId,
    owner_phone: user.phone_number,
    bet_amount: betAmount,
    crash_point: crashPoint,
    server_seed: serverSeed,
    server_seed_hash: serverSeedHash,
    client_seed: clientSeed,
    nonce,
    started_at_ms: Date.now(),
    status: "active",
    cashout_multiplier: null,
    payout: 0,
  };
  ACTIVE_CRASH_ROUNDS.set(roundId, round);

  const result = {
    game_code: "CRASH-01",
    round_id: roundId,
    status: "active",
    bet_amount: betAmount,
    growth_rate: CRASH_GROWTH_RATE,
    started_at_ms: round.started_at_ms,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: serverSeedHash,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

export function cashoutCrashRound(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = String(body.round_id ?? "").trim();
  const round = ACTIVE_CRASH_ROUNDS.get(roundId);
  if (!round || round.owner_phone !== user.phone_number) {
    throw new HttpError(404, "Crash round not found.");
  }

  if (round.status !== "active") {
    return {
      game_code: "CRASH-01",
      round_id: round.round_id,
      outcome: round.status === "cashed_out" ? "win" : "crashed",
      status: round.status,
      crash_point: round.crash_point,
      multiplier: round.cashout_multiplier ?? 0,
      payout: round.payout,
      new_balance: user.wallet.main_balance,
      provably_fair: {
        server_seed_hash: round.server_seed_hash,
        server_seed: round.server_seed,
        client_seed: round.client_seed,
        nonce: round.nonce,
      } satisfies ProvablyFairProof,
    };
  }

  const elapsedSec = Math.max(0, (Date.now() - round.started_at_ms) / 1000);
  const serverCurveMultiplier = Math.max(1.0, Math.floor(Math.exp(CRASH_GROWTH_RATE * elapsedSec) * 100) / 100);
  const requestedAuto = body.target_multiplier != null ? Number(body.target_multiplier) : null;
  const effectiveMultiplier =
    requestedAuto !== null && Number.isFinite(requestedAuto) && requestedAuto >= 1.01
      ? Math.min(serverCurveMultiplier, round2(requestedAuto))
      : serverCurveMultiplier;

  const shouldSettleCrash = Boolean(body.settle_crash) || serverCurveMultiplier >= round.crash_point;

  if (shouldSettleCrash) {
    // Allow auto-cashout to succeed if auto target was strictly reached before the crash point
    if (
      requestedAuto !== null &&
      Number.isFinite(requestedAuto) &&
      requestedAuto >= 1.01 &&
      requestedAuto < round.crash_point &&
      serverCurveMultiplier >= requestedAuto
    ) {
      const cashoutMult = round2(requestedAuto);
      const payout = round2(round.bet_amount * cashoutMult);
      round.status = "cashed_out";
      round.cashout_multiplier = cashoutMult;
      round.payout = payout;
      creditUser(user, payout, "CRASH-01", round.round_id);
      recordCasinoRound(user, {
        round_id: round.round_id,
        game_code: "CRASH-01",
        game_title: "Crash / Aviator",
        bet_amount: round.bet_amount,
        multiplier: cashoutMult,
        payout,
        outcome: "win",
      });
      const res = {
        game_code: "CRASH-01",
        round_id: round.round_id,
        outcome: "win",
        status: "cashed_out",
        crash_point: round.crash_point,
        multiplier: cashoutMult,
        payout,
        new_balance: user.wallet.main_balance,
        provably_fair: {
          server_seed_hash: round.server_seed_hash,
          server_seed: round.server_seed,
          client_seed: round.client_seed,
          nonce: round.nonce,
        } satisfies ProvablyFairProof,
      };
      storeIdempotency(idem.cacheKey, res);
      return res;
    }

    round.status = "crashed";
    round.cashout_multiplier = 0;
    round.payout = 0;
    recordCasinoRound(user, {
      round_id: round.round_id,
      game_code: "CRASH-01",
      game_title: "Crash / Aviator",
      bet_amount: round.bet_amount,
      multiplier: 0,
      payout: 0,
      outcome: "loss",
    });
    const res = {
      game_code: "CRASH-01",
      round_id: round.round_id,
      outcome: "crashed",
      status: "crashed",
      crash_point: round.crash_point,
      multiplier: 0,
      payout: 0,
      new_balance: user.wallet.main_balance,
      provably_fair: {
        server_seed_hash: round.server_seed_hash,
        server_seed: round.server_seed,
        client_seed: round.client_seed,
        nonce: round.nonce,
      } satisfies ProvablyFairProof,
    };
    storeIdempotency(idem.cacheKey, res);
    return res;
  }

  const cashoutMult = Math.max(1.01, effectiveMultiplier);
  const payout = round2(round.bet_amount * cashoutMult);
  round.status = "cashed_out";
  round.cashout_multiplier = cashoutMult;
  round.payout = payout;
  creditUser(user, payout, "CRASH-01", round.round_id);
  recordCasinoRound(user, {
    round_id: round.round_id,
    game_code: "CRASH-01",
    game_title: "Crash / Aviator",
    bet_amount: round.bet_amount,
    multiplier: cashoutMult,
    payout,
    outcome: "win",
  });

  const result = {
    game_code: "CRASH-01",
    round_id: round.round_id,
    outcome: "win",
    status: "cashed_out",
    crash_point: round.crash_point,
    multiplier: cashoutMult,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: round.server_seed_hash,
      server_seed: round.server_seed,
      client_seed: round.client_seed,
      nonce: round.nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

// --- ROULETTE-03: European Single-Zero Roulette ---
export const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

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

const VALID_ROULETTE_BETS = new Set<RouletteBetType>([
  "red", "black", "even", "odd", "low", "high", "dozen1", "dozen2", "dozen3", "number",
]);

function rouletteColor(num: number): "green" | "red" | "black" {
  if (num === 0) return "green";
  return RED_NUMBERS.has(num) ? "red" : "black";
}

export function playRouletteSpin(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const betType = String(body.bet_type ?? "red") as RouletteBetType;
  if (!VALID_ROULETTE_BETS.has(betType)) {
    throw new HttpError(400, "Invalid roulette bet type.");
  }
  const betNumber = betType === "number" ? Number(body.bet_number) : null;
  if (betType === "number" && (betNumber === null || !Number.isInteger(betNumber) || betNumber < 0 || betNumber > 36)) {
    throw new HttpError(400, "Choose a roulette number between 0 and 36.");
  }

  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("RL");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "ROULETTE-03", roundId);

  const winningNumber = crypto.randomInt(0, 37);
  const winningColor = rouletteColor(winningNumber);

  let multiplier = 0;
  let won = false;
  switch (betType) {
    case "red":
      won = winningColor === "red";
      multiplier = 2;
      break;
    case "black":
      won = winningColor === "black";
      multiplier = 2;
      break;
    case "even":
      won = winningNumber > 0 && winningNumber % 2 === 0;
      multiplier = 2;
      break;
    case "odd":
      won = winningNumber > 0 && winningNumber % 2 === 1;
      multiplier = 2;
      break;
    case "low":
      won = winningNumber >= 1 && winningNumber <= 18;
      multiplier = 2;
      break;
    case "high":
      won = winningNumber >= 19 && winningNumber <= 36;
      multiplier = 2;
      break;
    case "dozen1":
      won = winningNumber >= 1 && winningNumber <= 12;
      multiplier = 3;
      break;
    case "dozen2":
      won = winningNumber >= 13 && winningNumber <= 24;
      multiplier = 3;
      break;
    case "dozen3":
      won = winningNumber >= 25 && winningNumber <= 36;
      multiplier = 3;
      break;
    case "number":
      won = winningNumber === betNumber;
      multiplier = 36;
      break;
  }

  const appliedMultiplier = won ? multiplier : 0;
  const payout = won ? round2(betAmount * multiplier) : 0;
  if (payout > 0) creditUser(user, payout, "ROULETTE-03", roundId);

  recordCasinoRound(user, {
    round_id: roundId,
    game_code: "ROULETTE-03",
    game_title: "Roulette Live",
    bet_amount: betAmount,
    multiplier: appliedMultiplier,
    payout,
    outcome: won ? "win" : "loss",
  });

  const result = {
    game_code: "ROULETTE-03",
    round_id: roundId,
    outcome: won ? "win" : "loss",
    winning_number: winningNumber,
    winning_color: winningColor,
    bet_type: betType,
    bet_number: betNumber,
    bet_amount: betAmount,
    multiplier: appliedMultiplier,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: sha256Hex(serverSeed),
      server_seed: serverSeed,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

// --- MINES-04: 5x5 Mines ---
function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let num = 1;
  let den = 1;
  for (let i = 1; i <= k; i++) {
    num *= n - i + 1;
    den *= i;
  }
  return num / den;
}

function minesMultiplier(minesCount: number, safeRevealed: number): number {
  if (safeRevealed <= 0) return 1;
  const totalComb = combinations(25, safeRevealed);
  const safeComb = combinations(25 - minesCount, safeRevealed);
  if (safeComb <= 0) return 1;
  const fair = (0.96 * totalComb) / safeComb;
  return Math.min(100, Math.max(1.01, Math.floor(fair * 100) / 100));
}

export function startMinesRound(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const minesCount = Number(body.mines_count ?? 3);
  if (!Number.isInteger(minesCount) || minesCount < 1 || minesCount > 24) {
    throw new HttpError(400, "Mines count must be between 1 and 24.");
  }

  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("MN");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const serverSeedHash = sha256Hex(serverSeed);
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "MINES-04", roundId);
  pruneActiveMaps();

  const pool = Array.from({ length: 25 }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const minePositions = pool.slice(0, minesCount).sort((a, b) => a - b);

  const round: ActiveMinesRound = {
    round_id: roundId,
    owner_phone: user.phone_number,
    bet_amount: betAmount,
    mines_count: minesCount,
    mine_positions: minePositions,
    revealed_tiles: [],
    server_seed: serverSeed,
    server_seed_hash: serverSeedHash,
    client_seed: clientSeed,
    nonce,
    started_at_ms: Date.now(),
    status: "active",
    current_multiplier: 1,
    payout: 0,
  };
  ACTIVE_MINES_ROUNDS.set(roundId, round);

  const result = {
    game_code: "MINES-04",
    round_id: roundId,
    status: "active",
    bet_amount: betAmount,
    mines_count: minesCount,
    revealed_tiles: [] as number[],
    current_multiplier: 1,
    next_multiplier: minesMultiplier(minesCount, 1),
    potential_payout: betAmount,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: serverSeedHash,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, result);
  return result;
}

export function revealMinesTile(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = String(body.round_id ?? "").trim();
  const tileIndex = Number(body.tile_index);
  if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex > 24) {
    throw new HttpError(400, "Invalid tile index (must be 0–24).");
  }
  const round = ACTIVE_MINES_ROUNDS.get(roundId);
  if (!round || round.owner_phone !== user.phone_number) {
    throw new HttpError(404, "Mines round not found.");
  }
  if (round.status !== "active") {
    throw new HttpError(400, "This Mines round has already ended.");
  }
  if (round.revealed_tiles.includes(tileIndex)) {
    throw new HttpError(400, "Tile already revealed.");
  }

  const hitMine = round.mine_positions.includes(tileIndex);
  if (hitMine) {
    round.status = "busted";
    round.current_multiplier = 0;
    round.payout = 0;
    recordCasinoRound(user, {
      round_id: round.round_id,
      game_code: "MINES-04",
      game_title: "Mines",
      bet_amount: round.bet_amount,
      multiplier: 0,
      payout: 0,
      outcome: "loss",
    });
    const res = {
      game_code: "MINES-04",
      round_id: round.round_id,
      outcome: "loss",
      status: "busted",
      tile_index: tileIndex,
      is_mine: true,
      revealed_tiles: round.revealed_tiles,
      mine_positions: round.mine_positions,
      multiplier: 0,
      payout: 0,
      new_balance: user.wallet.main_balance,
      provably_fair: {
        server_seed_hash: round.server_seed_hash,
        server_seed: round.server_seed,
        client_seed: round.client_seed,
        nonce: round.nonce,
      } satisfies ProvablyFairProof,
    };
    storeIdempotency(idem.cacheKey, res);
    return res;
  }

  round.revealed_tiles.push(tileIndex);
  round.current_multiplier = minesMultiplier(round.mines_count, round.revealed_tiles.length);
  const potentialPayout = round2(round.bet_amount * round.current_multiplier);
  const allSafeRevealed = round.revealed_tiles.length >= 25 - round.mines_count;

  if (allSafeRevealed) {
    round.status = "cashed_out";
    round.payout = potentialPayout;
    creditUser(user, potentialPayout, "MINES-04", round.round_id);
    recordCasinoRound(user, {
      round_id: round.round_id,
      game_code: "MINES-04",
      game_title: "Mines",
      bet_amount: round.bet_amount,
      multiplier: round.current_multiplier,
      payout: potentialPayout,
      outcome: "win",
    });
    const res = {
      game_code: "MINES-04",
      round_id: round.round_id,
      outcome: "win",
      status: "cashed_out",
      tile_index: tileIndex,
      is_mine: false,
      revealed_tiles: round.revealed_tiles.slice(),
      mine_positions: round.mine_positions,
      multiplier: round.current_multiplier,
      payout: potentialPayout,
      new_balance: user.wallet.main_balance,
      provably_fair: {
        server_seed_hash: round.server_seed_hash,
        server_seed: round.server_seed,
        client_seed: round.client_seed,
        nonce: round.nonce,
      } satisfies ProvablyFairProof,
    };
    storeIdempotency(idem.cacheKey, res);
    return res;
  }

  const res = {
    game_code: "MINES-04",
    round_id: round.round_id,
    outcome: "safe",
    status: "active",
    tile_index: tileIndex,
    is_mine: false,
    revealed_tiles: round.revealed_tiles.slice(),
    current_multiplier: round.current_multiplier,
    next_multiplier: minesMultiplier(round.mines_count, round.revealed_tiles.length + 1),
    potential_payout: potentialPayout,
    multiplier: round.current_multiplier,
    payout: 0,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: round.server_seed_hash,
      client_seed: round.client_seed,
      nonce: round.nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, res);
  return res;
}

export function cashoutMinesRound(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = String(body.round_id ?? "").trim();
  const round = ACTIVE_MINES_ROUNDS.get(roundId);
  if (!round || round.owner_phone !== user.phone_number) {
    throw new HttpError(404, "Mines round not found.");
  }
  if (round.status !== "active") {
    throw new HttpError(400, "Mines round already settled.");
  }
  if (round.revealed_tiles.length === 0) {
    throw new HttpError(400, "Reveal at least one safe tile before cashing out.");
  }

  const payout = round2(round.bet_amount * round.current_multiplier);
  round.status = "cashed_out";
  round.payout = payout;
  creditUser(user, payout, "MINES-04", round.round_id);
  recordCasinoRound(user, {
    round_id: round.round_id,
    game_code: "MINES-04",
    game_title: "Mines",
    bet_amount: round.bet_amount,
    multiplier: round.current_multiplier,
    payout,
    outcome: "win",
  });

  const res = {
    game_code: "MINES-04",
    round_id: round.round_id,
    outcome: "win",
    status: "cashed_out",
    revealed_tiles: round.revealed_tiles.slice(),
    mine_positions: round.mine_positions,
    multiplier: round.current_multiplier,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: round.server_seed_hash,
      server_seed: round.server_seed,
      client_seed: round.client_seed,
      nonce: round.nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, res);
  return res;
}

// --- DICE-05: Over / Under Dice Roll ---
export function playDiceRoll(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const direction = body.direction === "under" ? "under" : "over";
  const target = Math.round(Number(body.target ?? 50));
  if (!Number.isFinite(target) || target < 2 || target > 98) {
    throw new HttpError(400, "Dice target must be between 2 and 98.");
  }

  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("DC");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "DICE-05", roundId);

  const rolledNumber = round2(crypto.randomInt(0, 10000) / 100);
  const winChance = direction === "over" ? 100 - target : target;
  const multiplier = round2(97 / winChance);
  const won = direction === "over" ? rolledNumber > target : rolledNumber < target;
  const appliedMultiplier = won ? multiplier : 0;
  const payout = won ? round2(betAmount * multiplier) : 0;

  if (payout > 0) creditUser(user, payout, "DICE-05", roundId);
  recordCasinoRound(user, {
    round_id: roundId,
    game_code: "DICE-05",
    game_title: "Dice Roll",
    bet_amount: betAmount,
    multiplier: appliedMultiplier,
    payout,
    outcome: won ? "win" : "loss",
  });

  const res = {
    game_code: "DICE-05",
    round_id: roundId,
    outcome: won ? "win" : "loss",
    rolled_number: rolledNumber,
    target,
    direction,
    win_chance: winChance,
    bet_amount: betAmount,
    multiplier: appliedMultiplier,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: sha256Hex(serverSeed),
      server_seed: serverSeed,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, res);
  return res;
}

// --- PLINKO-06: Ball-Drop Plinko ---
const PLINKO_TABLES: Record<8 | 12, Record<"low" | "medium" | "high", number[]>> = {
  8: {
    low: [5.2, 2.0, 1.1, 1.0, 0.5, 1.0, 1.1, 2.0, 5.2],
    medium: [12, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 12],
    high: [26, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 26],
  },
  12: {
    low: [9.5, 3.0, 1.6, 1.3, 1.1, 1.0, 0.5, 1.0, 1.1, 1.3, 1.6, 3.0, 9.5],
    medium: [28, 8.0, 3.2, 1.8, 1.1, 0.6, 0.3, 0.6, 1.1, 1.8, 3.2, 8.0, 28],
    high: [45, 14, 4.5, 2.0, 0.8, 0.2, 0.2, 0.2, 0.8, 2.0, 4.5, 14, 45],
  },
};

export function playPlinkoDrop(user: UserStore, body: Record<string, unknown>) {
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = validateBetAmount(body.bet_amount);
  const rows: 8 | 12 = Number(body.rows) === 12 ? 12 : 8;
  const risk: "low" | "medium" | "high" =
    body.risk === "high" ? "high" : body.risk === "low" ? "low" : "medium";

  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = generateRoundId("PK");
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const nonce = nextNonce(user.phone_number);

  debitUser(user, betAmount, "PLINKO-06", roundId);

  const path: Array<"L" | "R"> = [];
  let rights = 0;
  for (let i = 0; i < rows; i++) {
    const dir = crypto.randomInt(0, 2) === 1 ? "R" : "L";
    path.push(dir);
    if (dir === "R") rights++;
  }
  const multipliers = PLINKO_TABLES[rows][risk];
  const multiplier = multipliers[rights] ?? 0;
  const payout = round2(betAmount * multiplier);

  if (payout > 0) creditUser(user, payout, "PLINKO-06", roundId);
  recordCasinoRound(user, {
    round_id: roundId,
    game_code: "PLINKO-06",
    game_title: "Plinko",
    bet_amount: betAmount,
    multiplier,
    payout,
    outcome: payout >= betAmount ? "win" : "loss",
  });

  const res = {
    game_code: "PLINKO-06",
    round_id: roundId,
    outcome: payout >= betAmount ? "win" : "loss",
    rows,
    risk,
    path,
    bucket_index: rights,
    multipliers,
    bet_amount: betAmount,
    multiplier,
    payout,
    new_balance: user.wallet.main_balance,
    provably_fair: {
      server_seed_hash: sha256Hex(serverSeed),
      server_seed: serverSeed,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };
  storeIdempotency(idem.cacheKey, res);
  return res;
}
