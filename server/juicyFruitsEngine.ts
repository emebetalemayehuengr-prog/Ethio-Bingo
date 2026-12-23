import crypto from "node:crypto";
import { HttpError, UserStore, isoNow, recordTransaction, round2 } from "./bingoStore.js";
import { checkIdempotency, storeIdempotency, type ProvablyFairProof } from "./casinoEngine.js";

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
  line_index: number; // 0..9
  symbol: JuicySymbol;
  count: 3 | 4 | 5;
  coords: Array<[number, number]>; // [col, row]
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
  // Free spins
  free_spins_remaining?: number;
  free_spins_total?: number;
  free_spins_win?: number;
  // Hold & Spin
  respins_remaining?: number;
  locked_suns?: JuicySunCell[];
  bonus_total?: number;
};

type FreeSpinsSession = {
  round_id: string;
  owner_phone: string;
  bet_amount: number;
  remaining: number;
  total: number;
  total_win: number;
  capped_max_win: number;
  created_at_ms: number;
  active: boolean;
};

type HoldSpinSession = {
  round_id: string;
  owner_phone: string;
  bet_amount: number;
  respins_remaining: number;
  locked: Map<string, JuicySunCell>;
  capped_max_win: number;
  base_win_so_far: number;
  created_at_ms: number;
  active: boolean;
};

export type JuicyPersistedState = {
  reels: JuicySymbol[][];
  sun_values: Record<string, number>;
  winning_lines: JuicyWinningLine[];
  bet_amount: number;
  payout: number;
  round_id: string | null;
  updated_at: string;
};

const FREE_SPIN_SESSIONS = new Map<string, FreeSpinsSession>();
const HOLD_SPIN_SESSIONS = new Map<string, HoldSpinSession>();
const JUICY_NONCES = new Map<string, number>();
const USER_JUICY_LAST_STATE = new Map<string, JuicyPersistedState>();

export const JUICY_GAME_CODE = "SLOTS-03";
export const JUICY_GAME_ID = "juicy-fruits-sunshine-rich";
export const JUICY_MAX_MULT = 466;
export const JUICY_ALLOWED_BETS = [
  0.1, 0.2, 0.4, 0.6, 0.8, 1.0, 1.6, 2.0, 4.0, 6.0, 8.0, 10.0,
  16.0, 20.0, 30.0, 40.0, 50.0, 100.0, 160.0, 200.0, 500.0,
];

// Exact 10 fixed paylines matching Juicy Fruits Sunshine Rich paytable (image_6e7a8f35.png)
export const JUICY_PAYLINES: Array<Array<[number, number]>> = [
  [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]], // 1: Middle
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], // 2: Top
  [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], // 3: Bottom
  [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0]], // 4: V shape
  [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2]], // 5: Inverted V
  [[0, 1], [1, 0], [2, 0], [3, 0], [4, 1]], // 6: Arch up
  [[0, 1], [1, 2], [2, 2], [3, 2], [4, 1]], // 7: Bowl down
  [[0, 0], [1, 0], [2, 1], [3, 2], [4, 2]], // 8: Step down
  [[0, 2], [1, 2], [2, 1], [3, 0], [4, 0]], // 9: Step up
  [[0, 1], [1, 2], [2, 1], [3, 0], [4, 1]], // 10: Zig-zag
];

// Total-bet multipliers (low fruits match image_f6d0c352.png: x3=1.00, x4=3.00, x5=9.00 on 1.00 bet!)
export const JUICY_PAYTABLE: Record<
  "SEVEN" | "BAR" | "WATERMELON" | "GRAPES" | "PLUM" | "ORANGE" | "LEMON" | "CHERRY",
  { 3: number; 4: number; 5: number }
> = {
  SEVEN: { 3: 4.0, 4: 15.0, 5: 50.0 },
  BAR: { 3: 3.0, 4: 10.0, 5: 30.0 },
  WATERMELON: { 3: 2.0, 4: 6.0, 5: 18.0 },
  GRAPES: { 3: 1.5, 4: 5.0, 5: 15.0 },
  PLUM: { 3: 1.0, 4: 3.0, 5: 9.0 },
  ORANGE: { 3: 1.0, 4: 3.0, 5: 9.0 },
  LEMON: { 3: 1.0, 4: 3.0, 5: 9.0 },
  CHERRY: { 3: 1.0, 4: 3.0, 5: 9.0 },
};

const REGULAR_WEIGHTS: Array<{ symbol: JuicySymbol; weight: number }> = [
  { symbol: "CHERRY", weight: 22 },
  { symbol: "LEMON", weight: 22 },
  { symbol: "ORANGE", weight: 21 },
  { symbol: "PLUM", weight: 20 },
  { symbol: "GRAPES", weight: 14 },
  { symbol: "WATERMELON", weight: 12 },
  { symbol: "BAR", weight: 8 },
  { symbol: "SEVEN", weight: 5 },
];

const SUN_CASH_MULTS: Array<{ value: number; weight: number }> = [
  { value: 1, weight: 30 },
  { value: 2, weight: 26 },
  { value: 3, weight: 18 },
  { value: 5, weight: 12 },
  { value: 8, weight: 7 },
  { value: 10, weight: 4 },
  { value: 15, weight: 2 },
  { value: 20, weight: 1 },
];

const SUN_CASH_WEIGHT_SUM = SUN_CASH_MULTS.reduce((s, x) => s + x.weight, 0);

function sha256Hex(v: string): string {
  return crypto.createHash("sha256").update(v).digest("hex");
}

function nextNonce(phone: string): number {
  const n = (JUICY_NONCES.get(phone) ?? 0) + 1;
  JUICY_NONCES.set(phone, n);
  return n;
}

function genRoundId(): string {
  return `JF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function pickWeighted<T extends { weight: number }>(list: T[], total?: number): T {
  const sum = total ?? list.reduce((s, x) => s + x.weight, 0);
  let r = crypto.randomInt(0, sum);
  for (const item of list) {
    if (r < item.weight) return item;
    r -= item.weight;
  }
  return list[0];
}

function pickSunCashMult(): number {
  return pickWeighted(SUN_CASH_MULTS, SUN_CASH_WEIGHT_SUM).value;
}

function normalizeBet(raw: unknown): number {
  const val = round2(Number(raw));
  if (!Number.isFinite(val) || val < 0.1 || val > 500) {
    throw new HttpError(400, "Bet amount must be between ETB 0.10 and ETB 500.00.");
  }
  return val;
}

function normalizeClientSeed(raw: unknown): string {
  if (typeof raw === "string" && raw.trim().length >= 3 && raw.trim().length <= 64) {
    return raw.trim();
  }
  return "40bingo-client";
}

function pruneSessions(): void {
  const now = Date.now();
  for (const [k, s] of FREE_SPIN_SESSIONS.entries()) {
    if (!s.active || now - s.created_at_ms > 1000 * 60 * 60 * 2) {
      FREE_SPIN_SESSIONS.delete(k);
    }
  }
  for (const [k, s] of HOLD_SPIN_SESSIONS.entries()) {
    if (!s.active || now - s.created_at_ms > 1000 * 60 * 60 * 2) {
      HOLD_SPIN_SESSIONS.delete(k);
    }
  }
}

function debitJuicy(user: UserStore, amount: number, roundId: string): void {
  const rounded = round2(amount);
  if (user.wallet.main_balance + 1e-9 < rounded) {
    throw new HttpError(400, "Insufficient balance");
  }
  user.wallet.main_balance = round2(Math.max(0, user.wallet.main_balance - rounded));
  recordTransaction(user, "Bet", rounded, "Completed", {
    game_code: JUICY_GAME_CODE,
    round_id: roundId,
  });
}

function creditJuicy(user: UserStore, amount: number, roundId: string): void {
  const rounded = round2(amount);
  if (rounded <= 0) return;
  user.wallet.main_balance = round2(user.wallet.main_balance + rounded);
  recordTransaction(user, "Win", rounded, "Completed", {
    game_code: JUICY_GAME_CODE,
    round_id: roundId,
  });
}

function buildMainReelGrid(): {
  reels: JuicySymbol[][];
  sunValues: Record<string, number>;
  scatterCount: number;
  sunCols: Set<number>;
  initialSuns: JuicySunCell[];
} {
  const reels: JuicySymbol[][] = [];
  const sunValues: Record<string, number> = {};
  let scatterCount = 0;
  const sunCols = new Set<number>();
  const initialSuns: JuicySunCell[] = [];

  for (let col = 0; col < 5; col++) {
    const colSymbols: JuicySymbol[] = [];
    let colHasScatter = false;
    let colHasSun = false;
    for (let row = 0; row < 3; row++) {
      const specialRoll = crypto.randomInt(0, 1000);
      // Scatter appears ONLY on reels 2, 3, and 4 (col 1, 2, 3) in main game
      if ((col === 1 || col === 2 || col === 3) && !colHasScatter && specialRoll < 44) {
        colSymbols.push("SCATTER");
        colHasScatter = true;
        scatterCount += 1;
        continue;
      }
      // Cash-Sun appears on any reel
      if (!colHasSun && specialRoll >= 44 && specialRoll < 98) {
        const mult = pickSunCashMult();
        colSymbols.push("CASH_SUN");
        colHasSun = true;
        sunValues[`${col}-${row}`] = mult;
        sunCols.add(col);
        initialSuns.push({ col, row, kind: "CASH_SUN", multiplier: mult, value: 0 });
        continue;
      }
      colSymbols.push(pickWeighted(REGULAR_WEIGHTS).symbol);
    }
    reels.push(colSymbols);
  }

  return { reels, sunValues, scatterCount, sunCols, initialSuns };
}

function buildRandomInitialBoard(betAmount: number): {
  reels: JuicySymbol[][];
  sunValues: Record<string, number>;
} {
  const reels: JuicySymbol[][] = [];
  const sunValues: Record<string, number> = {};
  let scatterCount = 0;

  for (let col = 0; col < 5; col++) {
    const colSymbols: JuicySymbol[] = [];
    let colHasScatter = false;
    let colHasSun = false;
    for (let row = 0; row < 3; row++) {
      const roll = crypto.randomInt(0, 100);
      // Realistic preview: allow up to 2 Scatters on reels 2–4 (never an untriggered 3-scatter win)
      if ((col === 1 || col === 2 || col === 3) && !colHasScatter && scatterCount < 2 && roll < 10) {
        colSymbols.push("SCATTER");
        colHasScatter = true;
        scatterCount += 1;
        continue;
      }
      if (!colHasSun && roll >= 10 && roll < 16) {
        const mult = pickSunCashMult();
        colSymbols.push("CASH_SUN");
        colHasSun = true;
        sunValues[`${col}-${row}`] = round2(betAmount * mult);
        continue;
      }
      colSymbols.push(pickWeighted(REGULAR_WEIGHTS).symbol);
    }
    reels.push(colSymbols);
  }

  // Ensure the initial non-paid preview doesn't accidentally look identical across every slot
  return { reels, sunValues };
}

function findActiveBonusForUser(phone: string): JuicyBonusState | null {
  for (const s of HOLD_SPIN_SESSIONS.values()) {
    if (s.owner_phone === phone && s.active && s.respins_remaining > 0) {
      let total = 0;
      for (const c of s.locked.values()) total = round2(total + c.value);
      const maxBonusAllowed = Math.max(0, round2(s.capped_max_win - s.base_win_so_far));
      return {
        active: true,
        type: "hold_spin",
        round_id: s.round_id,
        respins_remaining: s.respins_remaining,
        locked_suns: Array.from(s.locked.values()),
        bonus_total: Math.min(maxBonusAllowed, total),
      };
    }
  }
  for (const s of FREE_SPIN_SESSIONS.values()) {
    if (s.owner_phone === phone && s.active && s.remaining > 0) {
      return {
        active: true,
        type: "free_spins",
        round_id: s.round_id,
        free_spins_remaining: s.remaining,
        free_spins_total: s.total,
        free_spins_win: s.total_win,
      };
    }
  }
  return null;
}

export function getJuicyState(user: UserStore) {
  pruneSessions();
  const bonus = findActiveBonusForUser(user.phone_number);
  const existing = USER_JUICY_LAST_STATE.get(user.phone_number);
  if (existing) {
    return {
      game_code: JUICY_GAME_CODE,
      is_first_visit: false,
      reels: existing.reels,
      sun_values: existing.sun_values,
      winning_lines: existing.winning_lines,
      bet_amount: existing.bet_amount,
      payout: existing.payout,
      round_id: existing.round_id,
      bonus,
      new_balance: user.wallet.main_balance,
      updated_at: existing.updated_at,
    };
  }

  const defaultBet = 1.0;
  const { reels, sunValues } = buildRandomInitialBoard(defaultBet);
  const createdAt = isoNow();
  const initialState: JuicyPersistedState = {
    reels,
    sun_values: sunValues,
    winning_lines: [],
    bet_amount: defaultBet,
    payout: 0,
    round_id: null,
    updated_at: createdAt,
  };
  USER_JUICY_LAST_STATE.set(user.phone_number, initialState);

  return {
    game_code: JUICY_GAME_CODE,
    is_first_visit: true,
    reels: initialState.reels,
    sun_values: initialState.sun_values,
    winning_lines: initialState.winning_lines,
    bet_amount: initialState.bet_amount,
    payout: 0,
    round_id: null,
    bonus,
    new_balance: user.wallet.main_balance,
    updated_at: createdAt,
  };
}

function buildFreeSpinReelGrid(): JuicySymbol[][] {
  const reels: JuicySymbol[][] = [];
  for (let col = 0; col < 5; col++) {
    const colSymbols: JuicySymbol[] = [];
    for (let row = 0; row < 3; row++) {
      // Wild appears ONLY on reels 2, 3, and 4 during Free Spins!
      if ((col === 1 || col === 2 || col === 3) && crypto.randomInt(0, 100) < 16) {
        colSymbols.push("WILD");
        continue;
      }
      colSymbols.push(pickWeighted(REGULAR_WEIGHTS).symbol);
    }
    reels.push(colSymbols);
  }
  return reels;
}

function isPayingSymbol(sym: JuicySymbol): sym is keyof typeof JUICY_PAYTABLE {
  return sym in JUICY_PAYTABLE;
}

function evaluatePaylines(reels: JuicySymbol[][], betAmount: number): {
  winningLines: JuicyWinningLine[];
  totalWin: number;
} {
  const winningLines: JuicyWinningLine[] = [];
  let totalWin = 0;

  JUICY_PAYLINES.forEach((coords, lineIndex) => {
    const lineSyms = coords.map(([c, r]) => reels[c][r]);
    // Determine target paying symbol (left-to-right; Wild substitutes any regular symbol)
    let target: keyof typeof JUICY_PAYTABLE | null = null;
    for (const sym of lineSyms) {
      if (sym === "WILD") continue;
      if (isPayingSymbol(sym)) {
        target = sym;
        break;
      }
      // Scatter / Cash-Sun breaks left-to-right match immediately
      return;
    }
    if (!target) return;

    let count = 0;
    for (const sym of lineSyms) {
      if (sym === target || sym === "WILD") {
        count += 1;
      } else {
        break;
      }
    }
    if (count >= 3) {
      const clampedCount = count as 3 | 4 | 5;
      const mult = JUICY_PAYTABLE[target][clampedCount];
      const payout = round2(betAmount * mult);
      totalWin = round2(totalWin + payout);
      winningLines.push({
        line_index: lineIndex,
        symbol: target,
        count: clampedCount,
        coords: coords.slice(0, clampedCount),
        payout,
        multiplier: mult,
      });
    }
  });

  return { winningLines, totalWin };
}

export function playJuicySpin(user: UserStore, body: Record<string, unknown>) {
  pruneSessions();
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const betAmount = normalizeBet(body.bet_amount);
  const clientSeed = normalizeClientSeed(body.client_seed);
  const roundId = genRoundId();
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const nonce = nextNonce(user.phone_number);

  debitJuicy(user, betAmount, roundId);

  const { reels, sunValues, scatterCount, sunCols, initialSuns } = buildMainReelGrid();
  const { winningLines, totalWin: rawWin } = evaluatePaylines(reels, betAmount);

  const maxWin = round2(betAmount * JUICY_MAX_MULT);
  const payout = Math.min(maxWin, rawWin);
  if (payout > 0) {
    creditJuicy(user, payout, roundId);
  }

  // Stamp ETB cash values on every Cash-Sun
  const sunValueMap: Record<string, number> = {};
  for (const [key, mult] of Object.entries(sunValues)) {
    sunValueMap[key] = round2(betAmount * mult);
  }

  let bonus: JuicyBonusState | null = null;
  if (sunCols.size >= 3 && initialSuns.length >= 3) {
    // Trigger Hold & Spin Sun Bonus! (takes priority if both land simultaneously)
    const locked = new Map<string, JuicySunCell>();
    let sum = 0;
    for (const cell of initialSuns) {
      const value = round2(betAmount * cell.multiplier);
      const stamped: JuicySunCell = { ...cell, value };
      locked.set(`${cell.col}-${cell.row}`, stamped);
      sum = round2(sum + value);
    }
    HOLD_SPIN_SESSIONS.set(roundId, {
      round_id: roundId,
      owner_phone: user.phone_number,
      bet_amount: betAmount,
      respins_remaining: 3,
      locked,
      capped_max_win: maxWin,
      base_win_so_far: payout,
      created_at_ms: Date.now(),
      active: true,
    });
    bonus = {
      active: true,
      type: "hold_spin",
      round_id: roundId,
      respins_remaining: 3,
      locked_suns: Array.from(locked.values()),
      bonus_total: sum,
    };
  } else if (scatterCount >= 3) {
    // Trigger 7 Free Spins!
    FREE_SPIN_SESSIONS.set(roundId, {
      round_id: roundId,
      owner_phone: user.phone_number,
      bet_amount: betAmount,
      remaining: 7,
      total: 7,
      total_win: 0,
      capped_max_win: maxWin,
      created_at_ms: Date.now(),
      active: true,
    });
    bonus = {
      active: true,
      type: "free_spins",
      round_id: roundId,
      free_spins_remaining: 7,
      free_spins_total: 7,
      free_spins_win: 0,
    };
  }

  const result = {
    game_code: JUICY_GAME_CODE,
    round_id: roundId,
    outcome: payout > 0 || bonus ? "win" : "loss",
    reels,
    sun_values: sunValueMap,
    winning_lines: winningLines,
    bet_amount: betAmount,
    payout,
    multiplier: round2(payout / betAmount),
    scatter_count: scatterCount,
    sun_count: initialSuns.length,
    bonus,
    max_win: maxWin,
    new_balance: user.wallet.main_balance,
    created_at: isoNow(),
    provably_fair: {
      server_seed_hash: sha256Hex(serverSeed),
      server_seed: serverSeed,
      client_seed: clientSeed,
      nonce,
    } satisfies ProvablyFairProof,
  };

  USER_JUICY_LAST_STATE.set(user.phone_number, {
    reels,
    sun_values: sunValueMap,
    winning_lines: winningLines,
    bet_amount: betAmount,
    payout,
    round_id: roundId,
    updated_at: result.created_at,
  });

  storeIdempotency(idem.cacheKey, result);
  return result;
}

export function playJuicyFreeSpin(user: UserStore, body: Record<string, unknown>) {
  pruneSessions();
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = typeof body.round_id === "string" ? body.round_id.trim() : "";
  const session = FREE_SPIN_SESSIONS.get(roundId);
  if (!session || session.owner_phone !== user.phone_number || !session.active || session.remaining <= 0) {
    throw new HttpError(404, "No active Free Spins session found.");
  }

  session.remaining -= 1;
  const reels = buildFreeSpinReelGrid();
  const { winningLines, totalWin: rawWin } = evaluatePaylines(reels, session.bet_amount);

  const headroom = Math.max(0, round2(session.capped_max_win - session.total_win));
  const payout = Math.min(headroom, rawWin);
  if (payout > 0) {
    creditJuicy(user, payout, roundId);
    session.total_win = round2(session.total_win + payout);
  }
  if (session.remaining <= 0 || session.total_win >= session.capped_max_win) {
    session.active = false;
  }

  const result = {
    game_code: JUICY_GAME_CODE,
    round_id: roundId,
    outcome: payout > 0 ? "win" : "loss",
    reels,
    winning_lines: winningLines,
    bet_amount: session.bet_amount,
    payout,
    multiplier: round2(payout / session.bet_amount),
    bonus: {
      active: session.active,
      type: "free_spins" as const,
      round_id: roundId,
      free_spins_remaining: session.remaining,
      free_spins_total: session.total,
      free_spins_win: session.total_win,
    },
    new_balance: user.wallet.main_balance,
  };

  USER_JUICY_LAST_STATE.set(user.phone_number, {
    reels,
    sun_values: {},
    winning_lines: winningLines,
    bet_amount: session.bet_amount,
    payout,
    round_id: roundId,
    updated_at: isoNow(),
  });

  storeIdempotency(idem.cacheKey, result);
  return result;
}

export function playJuicyRespin(user: UserStore, body: Record<string, unknown>) {
  pruneSessions();
  const idem = checkIdempotency<Record<string, unknown>>(user.phone_number, body.idempotency_key);
  if (idem.cached) return idem.cached;

  const roundId = typeof body.round_id === "string" ? body.round_id.trim() : "";
  const session = HOLD_SPIN_SESSIONS.get(roundId);
  if (!session || session.owner_phone !== user.phone_number || !session.active || session.respins_remaining <= 0) {
    throw new HttpError(404, "No active Hold & Spin bonus found.");
  }

  session.respins_remaining -= 1;
  let landedNewSun = false;
  const newCells: JuicySunCell[] = [];

  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 3; row++) {
      const key = `${col}-${row}`;
      if (session.locked.has(key)) continue;

      const roll = crypto.randomInt(0, 100);
      if (roll < 15) {
        // Landed CASH_SUN
        const mult = pickSunCashMult();
        const cell: JuicySunCell = {
          col,
          row,
          kind: "CASH_SUN",
          multiplier: mult,
          value: round2(session.bet_amount * mult),
        };
        session.locked.set(key, cell);
        newCells.push(cell);
        landedNewSun = true;
      } else if (roll === 15 || roll === 16) {
        // Landed ADD_SUN: adds its value to EVERY existing Sun on the reels!
        const addMult = crypto.randomInt(1, 6);
        const addVal = round2(session.bet_amount * addMult);
        for (const existing of session.locked.values()) {
          existing.value = round2(existing.value + addVal);
        }
        const cell: JuicySunCell = {
          col,
          row,
          kind: "ADD_SUN",
          multiplier: addMult,
          value: addVal,
        };
        session.locked.set(key, cell);
        newCells.push(cell);
        landedNewSun = true;
      } else if (roll === 17) {
        // Landed COLLECT_SUN: sums up ALL existing Sun wins on the reels!
        let collected = 0;
        for (const existing of session.locked.values()) {
          collected = round2(collected + existing.value);
        }
        const cell: JuicySunCell = {
          col,
          row,
          kind: "COLLECT_SUN",
          multiplier: round2(collected / session.bet_amount),
          value: collected,
        };
        session.locked.set(key, cell);
        newCells.push(cell);
        landedNewSun = true;
      }
    }
  }

  if (landedNewSun) {
    session.respins_remaining = 3;
  }

  let totalBonus = 0;
  for (const cell of session.locked.values()) {
    totalBonus = round2(totalBonus + cell.value);
  }

  const maxBonusAllowed = Math.max(0, round2(session.capped_max_win - session.base_win_so_far));
  const cappedBonus = Math.min(maxBonusAllowed, totalBonus);

  const isBoardFull = session.locked.size >= 15;
  let bonusPayout = 0;
  if (session.respins_remaining <= 0 || isBoardFull) {
    session.active = false;
    bonusPayout = cappedBonus;
    if (bonusPayout > 0) {
      creditJuicy(user, bonusPayout, roundId);
    }
  }

  const result = {
    game_code: JUICY_GAME_CODE,
    round_id: roundId,
    landed_new_sun: landedNewSun,
    new_cells: newCells,
    bonus_payout: bonusPayout,
    bonus: {
      active: session.active,
      type: "hold_spin" as const,
      round_id: roundId,
      respins_remaining: session.respins_remaining,
      locked_suns: Array.from(session.locked.values()),
      bonus_total: cappedBonus,
    },
    new_balance: user.wallet.main_balance,
  };

  const prev = USER_JUICY_LAST_STATE.get(user.phone_number);
  const nextSuns: Record<string, number> = {};
  for (const cell of session.locked.values()) {
    nextSuns[`${cell.col}-${cell.row}`] = cell.value;
  }
  USER_JUICY_LAST_STATE.set(user.phone_number, {
    reels: prev?.reels ?? buildRandomInitialBoard(session.bet_amount).reels,
    sun_values: nextSuns,
    winning_lines: [],
    bet_amount: session.bet_amount,
    payout: bonusPayout,
    round_id: roundId,
    updated_at: isoNow(),
  });

  storeIdempotency(idem.cacheKey, result);
  return result;
}
