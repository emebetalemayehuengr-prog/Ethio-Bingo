import crypto from "node:crypto";

export type WalletState = {
  currency: string;
  main_balance: number;
  bonus_balance: number;
};

export type TransactionType = "Deposit" | "Withdraw" | "Transfer" | "Bet" | "Win" | "Refund";
export type TransactionStatus = "Completed" | "Pending" | "Failed";

export type TransactionRecord = {
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  created_at: string;
  game_code?: string;
  round_id?: string;
};

export type BingoCard = {
  card_no: number;
  grid: Array<Array<number | string>>;
};

export type BetHistoryRecord = {
  id: string;
  stake: number;
  game_winning: number;
  winner_cards: number[];
  your_cards: number[];
  date: string;
  result: "Won" | "Lost";
  payout: number;
  called_numbers: number[];
  preview_card: BingoCard | null;
};

export type UserProfile = {
  user_name: string;
  phone_number: string;
  referral_code: string;
  is_admin: boolean;
};

export type WinNotification = {
  id: string;
  room_id: string;
  round_id: string;
  stake: number;
  result: "Won" | "Lost" | "NoWinner";
  payout: number;
  winner_cards: number[];
  your_cards: number[];
  created_at: string;
};

export type UserStore = {
  user_name: string;
  phone_number: string;
  password_hash: string;
  referral_code: string;
  is_admin: boolean;
  telegram_id: number | null;
  telegram_username: string | null;
  wallet: WalletState;
  history: TransactionRecord[];
  bet_history: BetHistoryRecord[];
  notifications: WinNotification[];
};

export type DepositAccount = {
  phone_number: string;
  owner_name: string;
};

export type DepositMethod = {
  code: "telebirr" | "cbebirr";
  label: string;
  logo_url: string | null;
  transfer_accounts: DepositAccount[];
  instruction_steps: string[];
  receipt_example: string;
};

export type WithdrawTicket = {
  id: string;
  phone_number: string;
  user_name: string;
  bank: string;
  account_number: string;
  account_holder: string;
  amount: number;
  status: "Pending" | "Processing" | "Paid" | "Rejected" | "Approved";
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  processing_at: string | null;
  processing_by: string | null;
  paid_at: string | null;
  paid_by: string | null;
  payout_reference: string | null;
  admin_note: string | null;
  processing_alert_sent_at: string | null;
};

export type AuditEvent = {
  id: string;
  event_type: "deposit_confirmed" | "withdraw_requested" | "withdraw_paid" | "withdraw_rejected";
  created_at: string;
  phone_number: string;
  amount: number;
  status: string;
  method: string | null;
  transaction_number: string | null;
  withdraw_ticket_id: string | null;
  bank: string | null;
  account_number: string | null;
  account_holder: string | null;
  actor_phone: string | null;
  note: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

export type StakeOption = {
  id: string;
  stake: number;
  status: "countdown" | "playing" | "none";
  countdown_seconds: number | null;
  possible_win: number | null;
  bonus: boolean;
  room_phase: "selecting" | "playing" | "finished" | null;
  my_cards_current: number;
  my_cards_next: number;
  open_available: boolean;
};

export type WinnerEntry = {
  phone_number: string;
  user_name: string;
  cartella_no: number;
  payout: number;
  card: BingoCard;
};

export type ClaimEntry = {
  phone_number: string;
  cartella_no: number;
  claimed_at_ms: number;
};

export type RoomStore = {
  id: string;
  stake_id: string;
  stake: number;
  card_price: number;
  round_number: number;
  players_seed: number;
  started_at_ms: number;
  called_sequence: number[];
  taken_cartellas: Map<number, string>;
  held_cartellas: Map<number, string>;
  held_updated_at: Map<number, number>;
  next_taken_cartellas: Map<number, string>;
  next_held_cartellas: Map<number, string>;
  next_held_updated_at: Map<number, number>;
  marked_by_user_card: Map<string, number[]>;
  ended_at_ms: number | null;
  winner_phone: string | null;
  winner_cartella: number | null;
  winner_payout: number | null;
  house_commission: number | null;
  pending_claims: ClaimEntry[];
  claim_window_ends_at_ms: number | null;
  claim_window_reference_ms: number | null;
  winners: WinnerEntry[];
  result_until_ms: number | null;
  queue_round_locks: Map<string, number>;
  user_auto_mark_enabled: Map<string, boolean>;
};

export type RoomState = {
  id: string;
  round_id: string;
  next_round_id: string;
  stake: number;
  card_price: number;
  players: number;
  phase: "selecting" | "playing" | "finished";
  countdown_seconds: number;
  call_countdown_seconds: number;
  server_time_ms: number;
  next_call_at_ms: number | null;
  cartella_total: number;
  paid_cartellas: number[];
  simulated_paid_cartellas: number[];
  display_paid_count: number;
  current_paid_count: number;
  real_paid_count: number;
  simulated_paid_count: number;
  current_total_sales: number;
  current_house_commission: number;
  current_distributable: number;
  held_cartellas: number[];
  unavailable_cartellas: number[];
  my_cartella: number | null;
  my_cartellas: number[];
  next_my_cartellas: number[];
  my_held_cartella: number | null;
  active_queue: "current" | "next";
  called_numbers: number[];
  latest_number: number | null;
  my_marked_numbers: number[];
  my_marked_numbers_by_card: Record<string, number[]>;
  auto_mark_called_numbers: boolean;
  winner_name: string | null;
  winner_cartella: number | null;
  winner_payout: number | null;
  house_commission: number | null;
  winners: WinnerEntry[];
  claim_window_seconds: number;
  announcement_seconds: number;
};

export type SessionRecord = {
  phone_number: string;
  created_at: string;
  expires_at_ms: number;
};

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function envFlag(name: string, defaultVal: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return defaultVal;
  return ["1", "true", "yes", "on"].includes(raw.trim().toLowerCase());
}

function envInt(name: string, defaultVal: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return defaultVal;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) ? parsed : defaultVal;
}

function envFloat(name: string, defaultVal: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return defaultVal;
  const parsed = Number.parseFloat(raw.trim());
  return Number.isFinite(parsed) ? parsed : defaultVal;
}

function envList(name: string): string[] {
  const raw = process.env[name] ?? "";
  return raw
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const BRAND = {
  name: "40bingo",
  tagline: "Play smart. Win fair.",
  primary: "#391066",
  accent: "#ffd400",
  surface: "#a693c8",
};

export const CARTELLA_TOTAL = 200;
export const CALL_INTERVAL_MS = 5000;
export const SELECT_PHASE_SECONDS = 43;
export const CURRENT_QUEUE_JOIN_CUTOFF_SECONDS = Math.max(0, envInt("CURRENT_QUEUE_JOIN_CUTOFF_SECONDS", 5));
export const HOLD_TTL_MS = 120_000;
export const HOLD_HEARTBEAT_MS = 8_000;
export const DEMO_START_BALANCE = 700.0;
export const HOUSE_COMMISSION_RATE = 0.15;
export const RESULT_ANNOUNCE_SECONDS = 15;
export const MAX_CARDS_PER_USER = 10;
export const CLAIM_GRACE_MS = Math.max(2, envInt("CLAIM_GRACE_SECONDS", 2)) * 1000;
export const FINAL_CALL_AUTO_CLOSE_MS =
  Math.max(2, envInt("FINAL_CALL_AUTO_CLOSE_SECONDS", 20)) * 1000;

export const SESSION_TTL_MS = Math.max(300, envInt("SESSION_TTL_SECONDS", 86400)) * 1000;
export const SESSION_ACTIVITY_REFRESH_WINDOW_MS = Math.max(
  60_000,
  Math.min(SESSION_TTL_MS - 60_000, envInt("SESSION_ACTIVITY_REFRESH_WINDOW_SECONDS", 900) * 1000),
);

export const ENABLE_DEMO_SEED = envFlag("ENABLE_DEMO_SEED", true);
export const ENABLE_SIMULATED_ACTIVITY = envFlag("ENABLE_SIMULATED_ACTIVITY", true);
export const ENABLE_AUTO_MARK_CALLED_NUMBERS = envFlag("ENABLE_AUTO_MARK_CALLED_NUMBERS", true);
export const ENABLE_INTERNAL_TRANSFER = envFlag("ENABLE_INTERNAL_TRANSFER", false);
export const SIGNUP_INITIAL_MAIN_BALANCE = Math.max(50, envFloat("SIGNUP_INITIAL_MAIN_BALANCE", 50));
export const SIGNUP_INITIAL_BONUS_BALANCE = envFloat("SIGNUP_INITIAL_BONUS_BALANCE", 0);
export const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
export const ADMIN_BOOTSTRAP_PHONES = envList("ADMIN_BOOTSTRAP_PHONES");
export const TRANSFER_OTP_VERIFY_URL = (process.env.TRANSFER_OTP_VERIFY_URL ?? "").trim();
export const TRANSFER_OTP_VERIFY_TIMEOUT_SECONDS = Math.max(
  1,
  Math.min(30, envInt("TRANSFER_OTP_VERIFY_TIMEOUT_SECONDS", 6)),
);

const SIMULATED_SELECTING_MAX_PAID = Math.max(0, envInt("SIMULATED_SELECTING_MAX_PAID", 60));
const SIMULATED_PLAYING_MAX_PAID = Math.max(
  SIMULATED_SELECTING_MAX_PAID,
  envInt("SIMULATED_PLAYING_MAX_PAID", 120),
);
const SIMULATED_SELECTING_STEP_SECONDS = Math.max(1, envInt("SIMULATED_SELECTING_STEP_SECONDS", 3));
const SIMULATED_SELECTING_CARDS_PER_STEP = Math.max(1, envInt("SIMULATED_SELECTING_CARDS_PER_STEP", 2));
const SIMULATED_PLAYING_CARDS_PER_CALL = Math.max(1, envInt("SIMULATED_PLAYING_CARDS_PER_CALL", 1));
const SIMULATED_BOT_POOL_SIZE = Math.max(120, envInt("SIMULATED_BOT_POOL_SIZE", 220));
const SIMULATED_PHONE_START = Math.max(10_000_000, Math.min(99_999_999, envInt("SIMULATED_PHONE_START", 96000000)));
const SIMULATED_USER_TAG = "__simulated_bot__";
const SIMULATED_PASSWORD_HASH = "simbot$disabled";
const SIMULATED_HIGH_TRAFFIC_ROUND_PERCENT = Math.max(
  0,
  Math.min(100, envInt("SIMULATED_HIGH_TRAFFIC_ROUND_PERCENT", 35)),
);
const SIMULATED_HIGH_TRAFFIC_TARGET = Math.max(
  100,
  Math.min(CARTELLA_TOTAL, envInt("SIMULATED_HIGH_TRAFFIC_TARGET", 100)),
);

const SIMULATED_FIRST_NAMES = [
  "Abebe", "Abel", "Alemu", "Amanuel", "Aschalew", "Assefa", "Ayele", "Bereket", "Bekele", "Biniam",
  "Birhanu", "Daniel", "Dawit", "Demissie", "Dereje", "Elias", "Endale", "Eshetu", "Eyob", "Fasil",
  "Fekadu", "Fikru", "Getachew", "Getahun", "Haile", "Henok", "Kedir", "Kassahun", "Kebede", "Kidus",
  "Lidetu", "Mekonnen", "Merga", "Mesfin", "Mohammed", "Mulugeta", "Nebiyu", "Natnael", "Nega", "Nigatu",
  "Seifu", "Solomon", "Tamirat", "Yohannes", "Teshome", "Yared",
];
const SIMULATED_LAST_NAMES = [
  "Abate", "Abebe", "Alemayehu", "Amanuel", "Asfaw", "Assefa", "Ayalew", "Belay", "Bekele", "Birhane",
  "Demeke", "Desta", "Fikre", "Getachew", "Getahun", "Girma", "Hailemariam", "Kassa", "Kebede", "Legesse",
  "Mamo", "Mekuria", "Molla", "Negash", "Tadesse", "Tekle", "Wolde", "Yilma", "Yohannes", "Zerihun",
];

export const FAQ_ITEMS = [
  {
    id: "faq-1",
    question: "How does playing work?",
    answer:
      "Choose a stake, pick one cartella number from 1 to 200, confirm card, and wait for live calls. ዋጋ (stake) ይምረጡ፣ ከ1 እስከ 200 አንድ ካርቴላ ቁጥር ይምረጡ፣ ካርድን ያረጋግጡ እና የቀጥታ ጥሪዎችን ይጠብቁ።",
  },
  {
    id: "faq-2",
    question: "How do I deposit?",
    answer:
      "Open Deposit, choose Telebirr or CBE Birr, transfer to the listed account, then submit the transaction number. Deposit ይክፈቱ፣ Telebirr ወይም CBE Birr ይምረጡ፣ ወደ ተዘረዘረው መለያ ያስተላልፉ እና የግብይት ቁጥር ያስገቡ።",
  },
  {
    id: "faq-3",
    question: "How do I withdraw?",
    answer:
      "Use Withdraw, add your bank details, request amount, verify OTP, then submit your withdrawal. Withdraw ይጠቀሙ፣ የባንክ መረጃዎን ያስገቡ፣ መጠን ይጠይቁ፣ OTP ያረጋግጡ እና ጥያቄውን ያስገቡ።",
  },
];

export const DEPOSIT_METHODS: DepositMethod[] = [
  {
    code: "telebirr",
    label: "Telebirr Deposit",
    logo_url: "/providers/telebirr.svg",
    transfer_accounts: [
      { phone_number: "+251945811613", owner_name: "ERGO" },
      { phone_number: "0923794255", owner_name: "KIYA" },
    ],
    instruction_steps: [
      "Open Telebirr app and dial *127#.",
      "Transfer to one of the listed account numbers.",
      "Copy the transaction number from your receipt.",
      "Submit it in 40bingo Transaction Checker.",
    ],
    receipt_example: "CA999DASAD",
  },
  {
    code: "cbebirr",
    label: "CBE Birr Deposit",
    logo_url: "/providers/cbebirr.png",
    transfer_accounts: [
      { phone_number: "+251945811613", owner_name: "ERGO" },
      { phone_number: "0923794255", owner_name: "KIYA" },
    ],
    instruction_steps: [
      "Open CBE Birr app and dial *847#.",
      "Transfer to one of the listed account numbers.",
      "Copy the transaction number from your receipt.",
      "Submit it in 40bingo Transaction Checker.",
    ],
    receipt_example: "CAA2K819ZY",
  },
];

export const STAKE_DEFINITIONS: Array<{
  id: string;
  stake: number;
  initialStatus: "countdown" | "playing" | "none";
  bonus: boolean;
}> = [
  { id: "stake-10", stake: 10, initialStatus: "countdown", bonus: true },
  { id: "stake-20", stake: 20, initialStatus: "playing", bonus: false },
  { id: "stake-30", stake: 30, initialStatus: "countdown", bonus: false },
  { id: "stake-50", stake: 50, initialStatus: "playing", bonus: false },
  { id: "stake-80", stake: 80, initialStatus: "none", bonus: false },
  { id: "stake-100", stake: 100, initialStatus: "countdown", bonus: true },
  { id: "stake-150", stake: 150, initialStatus: "none", bonus: false },
  { id: "stake-200", stake: 200, initialStatus: "none", bonus: false },
  { id: "stake-300", stake: 300, initialStatus: "none", bonus: false },
];

export const DEPOSIT_SOURCE_DOMAINS: Record<"telebirr" | "cbebirr", Set<string>> = {
  telebirr: new Set(["telebirr.et", "telebirr.com.et", "ethiotelecom.et"]),
  cbebirr: new Set(["cbebirr.com.et", "commercialbankofethiopia.com", "cbe.com.et"]),
};

// In-memory store (ephemeral runtime storage)
export const USERS = new Map<string, UserStore>();
export const SESSIONS = new Map<string, SessionRecord>();
export const ROOMS = new Map<string, RoomStore>();
export const USED_DEPOSIT_TX = new Map<string, string>();
export const USED_RECEIPT_LINKS = new Map<string, string>();
export const WITHDRAW_TICKETS: WithdrawTicket[] = [];
export const AUDIT_EVENTS: AuditEvent[] = [];

export type RoomEventListener = (room: RoomStore) => void;
export const ROOM_EVENT_LISTENERS = new Set<RoomEventListener>();
const EMITTING_ROOM_IDS = new Set<string>();

export function emitRoomChanged(room: RoomStore): void {
  if (EMITTING_ROOM_IDS.has(room.id)) return;
  EMITTING_ROOM_IDS.add(room.id);
  try {
    for (const listener of Array.from(ROOM_EVENT_LISTENERS)) {
      try {
        listener(room);
      } catch (err) {
        console.error("[room event listener error]", err);
      }
    }
  } finally {
    EMITTING_ROOM_IDS.delete(room.id);
  }
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function isoNow(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function normalizePhone(phoneNumber: string): string {
  const value = phoneNumber.trim().replace(/[\s\-()]/g, "");
  if (value.startsWith("2519") && value.length === 12) return `0${value.slice(3)}`;
  if (value.startsWith("9") && value.length === 9) return `0${value}`;
  if (value.startsWith("+2519") && value.length === 13) return `0${value.slice(4)}`;
  return value;
}

export function isValidEthiopianPhone(phone: string): boolean {
  return /^(09\d{8}|\+2519\d{8})$/.test(phone);
}

export function phoneVariants(phoneNumber: string): string[] {
  const cleaned = phoneNumber.trim().replace(/[\s\-()]/g, "");
  const variants: string[] = [];
  const add = (v: string) => {
    if (v && !variants.includes(v)) variants.push(v);
  };
  add(cleaned);
  const normalized = normalizePhone(cleaned);
  add(normalized);
  if (normalized.startsWith("09") && normalized.length === 10) {
    add(`+251${normalized.slice(1)}`);
  }
  if (cleaned.startsWith("+2519") && cleaned.length === 13) {
    add(cleaned.slice(1));
  }
  if (cleaned.startsWith("2519") && cleaned.length === 12) {
    add(`+2519${cleaned.slice(4)}`);
  }
  if (cleaned.startsWith("9") && cleaned.length === 9) {
    add(`+251${cleaned}`);
  }
  return variants;
}

export function findUserByPhone(phoneNumber: string): UserStore | undefined {
  for (const candidate of phoneVariants(phoneNumber)) {
    const user = USERS.get(candidate);
    if (user) return user;
  }
  const normalized = normalizePhone(phoneNumber);
  for (const user of USERS.values()) {
    if (normalizePhone(user.phone_number) === normalized) return user;
  }
  return undefined;
}

export function hashPassword(rawPassword: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto.pbkdf2Sync(rawPassword, salt, 150_000, 32, "sha256").toString("hex");
  return `${salt}$${digest}`;
}

export function verifyPassword(rawPassword: string, storedHash: string): boolean {
  const idx = storedHash.indexOf("$");
  if (idx === -1) {
    const a = Buffer.from(rawPassword);
    const b = Buffer.from(storedHash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const salt = storedHash.slice(0, idx);
  const digestHex = storedHash.slice(idx + 1);
  const checkHex = crypto.pbkdf2Sync(rawPassword, salt, 150_000, 32, "sha256").toString("hex");
  const a = Buffer.from(checkHex, "utf8");
  const b = Buffer.from(digestHex, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createReferralCode(): string {
  const used = new Set(Array.from(USERS.values()).map((u) => u.referral_code));
  while (true) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    if (!used.has(code)) return code;
  }
}

export function isBootstrapAdminPhone(phoneNumber: string): boolean {
  if (!ADMIN_BOOTSTRAP_PHONES.length) return false;
  const normalized = normalizePhone(phoneNumber);
  return ADMIN_BOOTSTRAP_PHONES.some((p) => normalizePhone(p) === normalized);
}

export function makePublicUser(user: UserStore): UserProfile {
  return {
    user_name: user.user_name,
    phone_number: user.phone_number,
    referral_code: user.referral_code,
    is_admin: user.is_admin,
  };
}

export function createSession(phoneNumber: string): string {
  const now = Date.now();
  if (SESSIONS.size > 1000) {
    for (const [existingToken, rec] of SESSIONS.entries()) {
      if (now >= rec.expires_at_ms) SESSIONS.delete(existingToken);
    }
  }
  const token = crypto.randomBytes(32).toString("base64url");
  SESSIONS.set(token, {
    phone_number: phoneNumber,
    created_at: new Date(now).toISOString().replace(/\.\d{3}Z$/, "Z"),
    expires_at_ms: now + SESSION_TTL_MS,
  });
  return token;
}

export function getSessionUser(authHeader: string | undefined): UserStore {
  if (!authHeader) throw new HttpError(401, "Authentication required");
  if (!authHeader.startsWith("Bearer ")) throw new HttpError(401, "Invalid auth header");
  const token = authHeader.slice("Bearer ".length).trim();
  const record = SESSIONS.get(token);
  if (!record) throw new HttpError(401, "Session expired");
  const now = Date.now();
  if (now >= record.expires_at_ms) {
    SESSIONS.delete(token);
    throw new HttpError(401, "Session expired");
  }
  if (record.expires_at_ms - now <= SESSION_ACTIVITY_REFRESH_WINDOW_MS) {
    record.expires_at_ms = now + SESSION_TTL_MS;
  }
  const user = USERS.get(record.phone_number);
  if (!user) throw new HttpError(401, "User not found");
  return user;
}

export function recordTransaction(
  user: UserStore,
  type: TransactionType,
  amount: number,
  status: TransactionStatus,
  meta?: { game_code?: string; round_id?: string },
): void {
  user.history.unshift({
    type,
    amount: round2(amount),
    status,
    created_at: isoNow(),
    ...(meta?.game_code ? { game_code: meta.game_code } : {}),
    ...(meta?.round_id ? { round_id: meta.round_id } : {}),
  });
  if (user.history.length > 200) user.history.length = 200;
}

export function appendAuditEvent(params: {
  event_type: AuditEvent["event_type"];
  phone_number: string;
  amount: number;
  status: string;
  method?: string | null;
  transaction_number?: string | null;
  withdraw_ticket_id?: string | null;
  bank?: string | null;
  account_number?: string | null;
  account_holder?: string | null;
  actor_phone?: string | null;
  note?: string | null;
}): void {
  AUDIT_EVENTS.unshift({
    id: crypto.randomBytes(10).toString("hex"),
    event_type: params.event_type,
    created_at: isoNow(),
    phone_number: params.phone_number,
    amount: round2(params.amount),
    status: params.status,
    method: params.method ?? null,
    transaction_number: params.transaction_number ?? null,
    withdraw_ticket_id: params.withdraw_ticket_id ?? null,
    bank: params.bank ?? null,
    account_number: params.account_number ?? null,
    account_holder: params.account_holder ?? null,
    actor_phone: params.actor_phone ?? null,
    note: params.note ?? null,
    updated_at: null,
    updated_by: null,
  });
  if (AUDIT_EVENTS.length > 5000) AUDIT_EVENTS.length = 5000;
}

// Seeded PRNG (mulberry32) for deterministic bingo cards and simulated activity
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleRange(rng: () => number, start: number, endInclusive: number, count: number): number[] {
  const pool: number[] = [];
  for (let i = start; i <= endInclusive; i++) pool.push(i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function sampleFromArray<T>(rng: () => number, items: T[], count: number): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

const CARD_CACHE = new Map<number, BingoCard>();
const CARD_NUMBERS_CACHE = new Map<number, Set<number>>();

export function createBingoCard(cartellaNo: number): BingoCard {
  const cached = CARD_CACHE.get(cartellaNo);
  if (cached) return cached;

  const rng = createSeededRng(cartellaNo * 97 + 13);
  const bCol = sampleRange(rng, 1, 15, 5);
  const iCol = sampleRange(rng, 16, 30, 5);
  const nCol = sampleRange(rng, 31, 45, 5);
  const gCol = sampleRange(rng, 46, 60, 5);
  const oCol = sampleRange(rng, 61, 75, 5);

  const grid: Array<Array<number | string>> = [];
  for (let r = 0; r < 5; r++) {
    grid.push([bCol[r], iCol[r], nCol[r], gCol[r], oCol[r]]);
  }
  grid[2][2] = "FREE";
  const card: BingoCard = { card_no: cartellaNo, grid };
  CARD_CACHE.set(cartellaNo, card);
  return card;
}

export function cardNumbersSet(cartellaNo: number): Set<number> {
  const cached = CARD_NUMBERS_CACHE.get(cartellaNo);
  if (cached) return cached;
  const card = createBingoCard(cartellaNo);
  const set = new Set<number>();
  for (const row of card.grid) {
    for (const val of row) {
      if (typeof val === "number") set.add(val);
    }
  }
  CARD_NUMBERS_CACHE.set(cartellaNo, set);
  return set;
}

export function hasBingoForMarks(
  cartellaNo: number,
  calledNumbers: number[],
  markedNumbers: number[],
): boolean {
  const calledSet = new Set(calledNumbers);
  const markedSet = new Set(markedNumbers);
  const card = createBingoCard(cartellaNo);

  const isHit = (val: number | string) => {
    if (val === "FREE") return true;
    return typeof val === "number" && calledSet.has(val) && markedSet.has(val);
  };

  // Rows
  for (let r = 0; r < 5; r++) {
    if (card.grid[r].every(isHit)) return true;
  }
  // Cols
  for (let c = 0; c < 5; c++) {
    let ok = true;
    for (let r = 0; r < 5; r++) {
      if (!isHit(card.grid[r][c])) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  // Diagonals
  if ([0, 1, 2, 3, 4].every((i) => isHit(card.grid[i][i]))) return true;
  if ([0, 1, 2, 3, 4].every((i) => isHit(card.grid[i][4 - i]))) return true;
  return false;
}

function generateCalledSequence(): number[] {
  const seq = Array.from({ length: 75 }, (_, i) => i + 1);
  for (let i = seq.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [seq[i], seq[j]] = [seq[j], seq[i]];
  }
  return seq;
}

function markKey(phoneNumber: string, cartellaNo: number): string {
  return `${phoneNumber}:${cartellaNo}`;
}

export function roundIdForRoom(room: RoomStore, roundNumber?: number): string {
  return `${room.id}:r${roundNumber ?? room.round_number}`;
}

function queueLockKey(queue: "current" | "next", phoneNumber: string, cartellaNo: number): string {
  return `${queue}:${phoneNumber}:${cartellaNo}`;
}

export function userHasCurrentQueueClaim(
  room: RoomStore,
  phoneNumber: string,
  cartellaNo: number,
): boolean {
  const lockRound = room.queue_round_locks.get(queueLockKey("current", phoneNumber, cartellaNo));
  return (
    lockRound === room.round_number ||
    room.taken_cartellas.get(cartellaNo) === phoneNumber ||
    room.held_cartellas.get(cartellaNo) === phoneNumber
  );
}

export function getUserCartellasFromMap(map: Map<number, string>, phoneNumber: string): number[] {
  const res: number[] = [];
  for (const [cardNo, owner] of map.entries()) {
    if (owner === phoneNumber) res.push(cardNo);
  }
  return res.sort((a, b) => a - b);
}

function getUserHeldCartellaFromMap(map: Map<number, string>, phoneNumber: string): number | null {
  const holds: number[] = [];
  for (const [cardNo, owner] of map.entries()) {
    if (owner === phoneNumber) holds.push(cardNo);
  }
  holds.sort((a, b) => a - b);
  return holds.length ? holds[0] : null;
}

export function getUserMarkedNumbers(room: RoomStore, phoneNumber: string, cartellaNo: number): number[] {
  const key = markKey(phoneNumber, cartellaNo);
  const raw = room.marked_by_user_card.get(key);
  if (!raw || raw.length === 0) return [];
  const clean = Array.from(new Set(raw.filter((n) => Number.isInteger(n) && n >= 1 && n <= 75))).sort(
    (a, b) => a - b,
  );
  if (clean.length !== raw.length) {
    room.marked_by_user_card.set(key, clean);
  }
  return clean;
}

export function getUserAutoMarkEnabled(room: RoomStore, phoneNumber: string): boolean {
  const pref = room.user_auto_mark_enabled.get(phoneNumber);
  return pref === undefined ? ENABLE_AUTO_MARK_CALLED_NUMBERS : pref;
}

function computeEffectiveMarksForUserCard(
  room: RoomStore,
  phoneNumber: string,
  cartellaNo: number,
  calledSet: Set<number>,
  autoMarkEnabled: boolean,
): number[] {
  const key = markKey(phoneNumber, cartellaNo);
  const existing = getUserMarkedNumbers(room, phoneNumber, cartellaNo);
  if (autoMarkEnabled) {
    const cardNums = cardNumbersSet(cartellaNo);
    const nextMarks = Array.from(calledSet)
      .filter((n) => cardNums.has(n))
      .sort((a, b) => a - b);
    room.marked_by_user_card.set(key, nextMarks);
    return nextMarks;
  }
  return existing;
}

function isSimulatedUser(user: UserStore | undefined): boolean {
  if (!user) return false;
  return (user.telegram_username ?? "").startsWith(`${SIMULATED_USER_TAG}:`);
}

function isSimulatedPhone(phoneNumber: string | undefined | null): boolean {
  if (!phoneNumber) return false;
  return isSimulatedUser(USERS.get(phoneNumber));
}

function isSuspiciousSimulatedPhone(phoneNumber: string): boolean {
  const digits = phoneNumber.replace(/\D/g, "");
  if (digits.length !== 10 || !digits.startsWith("09")) return true;
  const tail = digits.slice(2);
  if (new Set(tail).size <= 2) return true;
  const badTokens = ["000000", "111111", "123456", "654321", "012345", "987654", "999999"];
  if (badTokens.some((tok) => tail.includes(tok))) return true;
  const asc = "0123456789";
  const desc = "9876543210";
  for (let i = 0; i <= asc.length - 6; i++) {
    const ascSeq = asc.slice(i, i + 6);
    const descSeq = desc.slice(i, i + 6);
    if (tail.includes(ascSeq) || tail.includes(descSeq)) {
      return true;
    }
  }
  return false;
}

function hashInt32(text: string): number {
  const hex = crypto.createHash("sha256").update(text).digest("hex").slice(0, 8);
  return Number.parseInt(hex, 16) >>> 0;
}

function generateSimulatedPhone(index: number): string {
  const seed = hashInt32(`${SIMULATED_PHONE_START}:${index}`);
  const marker = `${SIMULATED_USER_TAG}:${index}`;
  for (let attempt = 0; attempt < 50_000; attempt++) {
    const tail = 10_000_000 + ((seed + attempt * 104729) % 90_000_000);
    const candidate = `09${String(tail).padStart(8, "0")}`;
    if (isSuspiciousSimulatedPhone(candidate)) continue;
    const existing = USERS.get(candidate);
    if (existing && existing.telegram_username !== marker) continue;
    return candidate;
  }
  return `09${String(10_000_000 + index).padStart(8, "0")}`;
}

function getOrCreateSimulatedUser(index: number): UserStore {
  const marker = `${SIMULATED_USER_TAG}:${index}`;
  for (const u of USERS.values()) {
    if (u.telegram_username === marker) return u;
  }
  const first = SIMULATED_FIRST_NAMES[index % SIMULATED_FIRST_NAMES.length];
  const last = SIMULATED_LAST_NAMES[Math.floor(index / SIMULATED_FIRST_NAMES.length) % SIMULATED_LAST_NAMES.length];
  const phone = generateSimulatedPhone(index);
  const simUser: UserStore = {
    user_name: `${first} ${last}`,
    phone_number: phone,
    password_hash: SIMULATED_PASSWORD_HASH,
    referral_code: createReferralCode(),
    is_admin: false,
    telegram_id: null,
    telegram_username: marker,
    wallet: { currency: "ETB", main_balance: 0, bonus_balance: 0 },
    history: [],
    bet_history: [],
    notifications: [],
  };
  USERS.set(phone, simUser);
  return simUser;
}

function getSimulatedOwnerPhone(room: RoomStore, queue: "current" | "next", cartellaNo: number): string {
  const roundSeed = `${room.id}:${queue}:${new Date(room.started_at_ms).toISOString()}`;
  const offset = hashInt32(roundSeed) % SIMULATED_BOT_POOL_SIZE;
  const index = (offset + cartellaNo - 1) % SIMULATED_BOT_POOL_SIZE;
  return getOrCreateSimulatedUser(index).phone_number;
}

export function createRoom(stakeDef: (typeof STAKE_DEFINITIONS)[number]): RoomStore {
  const now = Date.now();
  const offsetMs = stakeDef.initialStatus === "playing" ? SELECT_PHASE_SECONDS * 1000 : 0;
  return {
    id: `room-${stakeDef.id}`,
    stake_id: stakeDef.id,
    stake: stakeDef.stake,
    card_price: stakeDef.stake,
    round_number: 1,
    players_seed: crypto.randomInt(36, 121),
    started_at_ms: now - offsetMs,
    called_sequence: generateCalledSequence(),
    taken_cartellas: new Map(),
    held_cartellas: new Map(),
    held_updated_at: new Map(),
    next_taken_cartellas: new Map(),
    next_held_cartellas: new Map(),
    next_held_updated_at: new Map(),
    marked_by_user_card: new Map(),
    ended_at_ms: null,
    winner_phone: null,
    winner_cartella: null,
    winner_payout: null,
    house_commission: null,
    pending_claims: [],
    claim_window_ends_at_ms: null,
    claim_window_reference_ms: null,
    winners: [],
    result_until_ms: null,
    queue_round_locks: new Map(),
    user_auto_mark_enabled: new Map(),
  };
}

export function findStakeDef(stakeId: string) {
  const stake = STAKE_DEFINITIONS.find((s) => s.id === stakeId);
  if (!stake) throw new HttpError(404, "Stake option not found");
  if (stake.initialStatus === "none") throw new HttpError(400, "Stake room is not active yet");
  return stake;
}

export function getOrCreateRoom(stakeId: string): RoomStore {
  const stakeDef = findStakeDef(stakeId);
  let room = ROOMS.get(stakeDef.id);
  if (!room) {
    room = createRoom(stakeDef);
    ROOMS.set(stakeDef.id, room);
  }
  return room;
}

export function getRoomById(roomId: string): RoomStore {
  for (const r of ROOMS.values()) {
    if (r.id === roomId) return r;
  }
  if (roomId.startsWith("room-")) {
    const stakeId = roomId.slice("room-".length);
    const def = STAKE_DEFINITIONS.find((s) => s.id === stakeId && s.initialStatus !== "none");
    if (def) return getOrCreateRoom(def.id);
  }
  throw new HttpError(404, "Room not found");
}

export function computeCalledNumbers(room: RoomStore, referenceMs: number): number[] {
  const elapsedSec = Math.floor((referenceMs - room.started_at_ms) / 1000);
  if (elapsedSec < SELECT_PHASE_SECONDS) return [];
  const playElapsedMs = (elapsedSec - SELECT_PHASE_SECONDS) * 1000;
  const callCount = Math.max(0, Math.min(Math.floor(playElapsedMs / CALL_INTERVAL_MS), room.called_sequence.length));
  return room.called_sequence.slice(0, callCount);
}

function computeCallCountdownSeconds(room: RoomStore, referenceMs: number): number {
  if (room.ended_at_ms !== null) return 0;
  const elapsedTotalSec = Math.max(0, (referenceMs - room.started_at_ms) / 1000);
  if (elapsedTotalSec < SELECT_PHASE_SECONDS) return 0;
  const playElapsedSec = Math.max(0, elapsedTotalSec - SELECT_PHASE_SECONDS);
  const callCount = computeCalledNumbers(room, referenceMs).length;
  if (callCount >= room.called_sequence.length) return 0;
  const nextCallAtSec = (callCount + 1) * (CALL_INTERVAL_MS / 1000);
  const secondsLeft = Math.max(0, nextCallAtSec - playElapsedSec);
  return Math.max(1, Math.ceil(secondsLeft - 1e-9));
}

function pruneHoldMap(
  heldMap: Map<number, string>,
  heldUpdatedAt: Map<number, number>,
  takenMap: Map<number, string>,
): void {
  const now = Date.now();
  for (const [cardNo, owner] of Array.from(heldMap.entries())) {
    const updatedAt = heldUpdatedAt.get(cardNo);
    if (takenMap.has(cardNo) || !updatedAt || now - updatedAt > HOLD_TTL_MS || !USERS.has(owner)) {
      heldMap.delete(cardNo);
      heldUpdatedAt.delete(cardNo);
    }
  }
}

function pruneHolds(room: RoomStore): void {
  pruneHoldMap(room.held_cartellas, room.held_updated_at, room.taken_cartellas);
  pruneHoldMap(room.next_held_cartellas, room.next_held_updated_at, room.next_taken_cartellas);
}

export function refreshUserHolds(room: RoomStore, phoneNumber: string): void {
  const now = Date.now();
  for (const [heldMap, updatedMap] of [
    [room.held_cartellas, room.held_updated_at],
    [room.next_held_cartellas, room.next_held_updated_at],
  ] as const) {
    for (const [cardNo, owner] of heldMap.entries()) {
      if (owner !== phoneNumber) continue;
      const last = updatedMap.get(cardNo);
      if (last !== undefined && now - last < HOLD_HEARTBEAT_MS) continue;
      updatedMap.set(cardNo, now);
    }
  }
}

function pruneQueueRoundLocks(room: RoomStore): void {
  const validKeys = new Set<string>();
  for (const [c, o] of room.taken_cartellas.entries()) validKeys.add(queueLockKey("current", o, c));
  for (const [c, o] of room.held_cartellas.entries()) validKeys.add(queueLockKey("current", o, c));
  for (const [c, o] of room.next_taken_cartellas.entries()) validKeys.add(queueLockKey("next", o, c));
  for (const [c, o] of room.next_held_cartellas.entries()) validKeys.add(queueLockKey("next", o, c));
  for (const key of Array.from(room.queue_round_locks.keys())) {
    if (!validKeys.has(key)) room.queue_round_locks.delete(key);
  }
}

export function getQueueMaps(room: RoomStore, queue: "current" | "next") {
  if (queue === "next") {
    return {
      taken: room.next_taken_cartellas,
      held: room.next_held_cartellas,
      heldUpdatedAt: room.next_held_updated_at,
    };
  }
  return {
    taken: room.taken_cartellas,
    held: room.held_cartellas,
    heldUpdatedAt: room.held_updated_at,
  };
}

function computeSimulatedTarget(
  room: RoomStore,
  phase: "selecting" | "playing" | "finished",
  countdownSeconds: number,
  calledNumbers: number[],
): number {
  if (!ENABLE_SIMULATED_ACTIVITY || phase === "finished") return 0;
  if (phase === "selecting") {
    const elapsedSelect = Math.max(0, SELECT_PHASE_SECONDS - Math.max(0, countdownSeconds));
    const stepIndex = Math.floor(elapsedSelect / SIMULATED_SELECTING_STEP_SECONDS);
    const baseline = Math.min(SIMULATED_SELECTING_MAX_PAID, stepIndex * SIMULATED_SELECTING_CARDS_PER_STEP);
    const crowdSeed = hashInt32(`${room.id}:${new Date(room.started_at_ms).toISOString()}`) % 100;
    if (crowdSeed < SIMULATED_HIGH_TRAFFIC_ROUND_PERCENT) {
      const rampWindow = Math.max(1, SELECT_PHASE_SECONDS - 2);
      const progress = Math.min(1, elapsedSelect / rampWindow);
      const burst = Math.round(SIMULATED_HIGH_TRAFFIC_TARGET * progress);
      return Math.max(baseline, burst);
    }
    return baseline;
  }
  const baseline = Math.min(CARTELLA_TOTAL, SIMULATED_SELECTING_MAX_PAID);
  const playingTarget = baseline + calledNumbers.length * SIMULATED_PLAYING_CARDS_PER_CALL;
  return Math.min(CARTELLA_TOTAL, SIMULATED_PLAYING_MAX_PAID, playingTarget);
}

function ensureSimulatedActivity(room: RoomStore, nowMs: number): void {
  if (!ENABLE_SIMULATED_ACTIVITY || room.ended_at_ms !== null) return;
  const elapsedSec = Math.max(0, Math.floor((nowMs - room.started_at_ms) / 1000));
  // Freeze simulated card entries once calling starts so the prize pool never shifts mid-round.
  if (elapsedSec >= SELECT_PHASE_SECONDS) return;

  const phase = "selecting" as const;
  const countdown = SELECT_PHASE_SECONDS - elapsedSec;
  const target = computeSimulatedTarget(room, phase, countdown, []);
  if (target <= 0) return;

  let currentSimCount = 0;
  for (const owner of room.taken_cartellas.values()) {
    if (isSimulatedPhone(owner)) currentSimCount++;
  }
  const deficit = target - currentSimCount;
  if (deficit <= 0) return;

  const available: number[] = [];
  for (let c = 1; c <= CARTELLA_TOTAL; c++) {
    if (!room.taken_cartellas.has(c) && !room.held_cartellas.has(c)) {
      available.push(c);
    }
  }
  if (!available.length) return;

  const seed = hashInt32(`${room.id}:current:${room.started_at_ms}:${target}:${room.taken_cartellas.size}`);
  const rng = createSeededRng(seed);
  const chosen = sampleFromArray(rng, available, Math.min(deficit, available.length));
  for (const cardNo of chosen) {
    if (room.taken_cartellas.has(cardNo)) continue;
    const ownerPhone = getSimulatedOwnerPhone(room, "current", cardNo);
    room.taken_cartellas.set(cardNo, ownerPhone);
    if (!room.marked_by_user_card.has(markKey(ownerPhone, cardNo))) {
      room.marked_by_user_card.set(markKey(ownerPhone, cardNo), []);
    }
  }
}

function injectSimulatedClaims(room: RoomStore, nowMs: number): void {
  if (!ENABLE_SIMULATED_ACTIVITY || room.ended_at_ms !== null) return;
  if ((nowMs - room.started_at_ms) / 1000 < SELECT_PHASE_SECONDS) return;

  // Never let simulated bots join or dilute a claim window opened by a real player.
  const realClaimPresent = room.pending_claims.some((c) => !isSimulatedPhone(c.phone_number));
  if (realClaimPresent) return;

  const refMs = room.claim_window_reference_ms ?? nowMs;
  const calledNumbers = computeCalledNumbers(room, refMs);
  if (!calledNumbers.length) return;
  const calledSet = new Set(calledNumbers);

  const maxNewClaims = room.claim_window_ends_at_ms === null ? 1 : 2;
  const existingKeys = new Set(room.pending_claims.map((c) => `${c.phone_number}:${c.cartella_no}`));

  let added = 0;
  const sortedEntries = Array.from(room.taken_cartellas.entries()).sort((a, b) => a[0] - b[0]);
  for (const [cardNo, ownerPhone] of sortedEntries) {
    if (!isSimulatedPhone(ownerPhone)) continue;
    const key = `${ownerPhone}:${cardNo}`;
    if (existingKeys.has(key)) continue;
    const cardNums = cardNumbersSet(cardNo);
    const marks = Array.from(calledSet).filter((n) => cardNums.has(n));
    if (!hasBingoForMarks(cardNo, calledNumbers, marks)) continue;
    room.pending_claims.push({
      phone_number: ownerPhone,
      cartella_no: cardNo,
      claimed_at_ms: nowMs,
    });
    existingKeys.add(key);
    added++;
    if (room.claim_window_ends_at_ms === null) {
      room.claim_window_ends_at_ms = nowMs + CLAIM_GRACE_MS;
      room.claim_window_reference_ms = nowMs;
    }
    if (added >= maxNewClaims) break;
  }
}

function recordBetHistoryForRound(
  room: RoomStore,
  nowMs: number,
  calledNumbers: number[],
  winners: WinnerEntry[],
  gameWinning: number,
): void {
  const byUserCards = new Map<string, number[]>();
  for (const [cardNo, owner] of room.taken_cartellas.entries()) {
    const list = byUserCards.get(owner) ?? [];
    list.push(cardNo);
    byUserCards.set(owner, list);
  }
  const winnerCards = Array.from(new Set(winners.map((w) => w.cartella_no))).sort((a, b) => a - b);
  const payoutsByPhone = new Map<string, number>();
  for (const w of winners) {
    payoutsByPhone.set(w.phone_number, round2((payoutsByPhone.get(w.phone_number) ?? 0) + w.payout));
  }

  const dateStr = new Date(nowMs).toISOString().slice(0, 10);
  const roundId = roundIdForRoom(room);
  const createdAt = isoNow();
  for (const [ownerPhone, cards] of byUserCards.entries()) {
    if (isSimulatedPhone(ownerPhone)) continue;
    const user = USERS.get(ownerPhone);
    if (!user) continue;
    const sortedCards = cards.slice().sort((a, b) => a - b);
    const payout = round2(payoutsByPhone.get(ownerPhone) ?? 0);
    const entryId = `${room.id}:${nowMs}:${ownerPhone}:${user.bet_history.length + 1}`;
    user.bet_history.unshift({
      id: entryId,
      stake: room.stake,
      game_winning: round2(gameWinning),
      winner_cards: winnerCards,
      your_cards: sortedCards,
      date: dateStr,
      result: payout > 0 ? "Won" : "Lost",
      payout,
      called_numbers: calledNumbers.slice(),
      preview_card: sortedCards.length ? createBingoCard(sortedCards[0]) : null,
    });
    if (user.bet_history.length > 200) user.bet_history.length = 200;

    user.notifications.unshift({
      id: `notif:${entryId}`,
      room_id: room.id,
      round_id: roundId,
      stake: room.stake,
      result: winners.length === 0 ? "NoWinner" : payout > 0 ? "Won" : "Lost",
      payout,
      winner_cards: winnerCards,
      your_cards: sortedCards,
      created_at: createdAt,
    });
    if (user.notifications.length > 50) user.notifications.length = 50;
  }
}

function refundUnplayedCardsForRound(room: RoomStore): void {
  const refundByPhone = new Map<string, number>();
  for (const [cardNo, ownerPhone] of room.taken_cartellas.entries()) {
    if (isSimulatedPhone(ownerPhone)) continue;
    if (!USERS.has(ownerPhone)) continue;
    const marks = getUserMarkedNumbers(room, ownerPhone, cardNo);
    if (marks.length > 0) continue;
    refundByPhone.set(ownerPhone, round2((refundByPhone.get(ownerPhone) ?? 0) + room.card_price));
  }
  for (const [phone, amount] of refundByPhone.entries()) {
    if (amount <= 0) continue;
    const user = USERS.get(phone);
    if (!user) continue;
    user.wallet.main_balance = round2(user.wallet.main_balance + amount);
    recordTransaction(user, "Refund", amount, "Completed");
  }
}

function finalizeClaimWindowIfNeeded(room: RoomStore, nowMs: number): void {
  if (room.ended_at_ms !== null) return;
  if (room.claim_window_ends_at_ms === null) return;
  if (nowMs < room.claim_window_ends_at_ms) return;

  if (!room.pending_claims.length) {
    room.claim_window_ends_at_ms = null;
    room.claim_window_reference_ms = null;
    return;
  }

  const refMs = room.claim_window_reference_ms ?? room.claim_window_ends_at_ms;
  const calledNumbers = computeCalledNumbers(room, refMs);
  const calledSet = new Set(calledNumbers);

  const validClaims: ClaimEntry[] = [];
  const seen = new Set<string>();

  for (const claim of room.pending_claims) {
    const key = `${claim.phone_number}:${claim.cartella_no}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (room.taken_cartellas.get(claim.cartella_no) !== claim.phone_number) continue;
    if (!USERS.has(claim.phone_number)) continue;

    let marks: number[];
    if (isSimulatedPhone(claim.phone_number)) {
      const cardNums = cardNumbersSet(claim.cartella_no);
      marks = Array.from(calledSet).filter((n) => cardNums.has(n));
    } else {
      marks = getUserMarkedNumbers(room, claim.phone_number, claim.cartella_no);
    }

    if (hasBingoForMarks(claim.cartella_no, calledNumbers, marks)) {
      validClaims.push(claim);
    }
  }

  if (!validClaims.length) {
    room.pending_claims = [];
    room.claim_window_ends_at_ms = null;
    room.claim_window_reference_ms = null;
    return;
  }

  const totalSales = round2(room.taken_cartellas.size * room.card_price);
  const houseCommission = round2(totalSales * HOUSE_COMMISSION_RATE);
  const distributable = round2(totalSales - houseCommission);
  const splitCount = validClaims.length;
  const basePayout = splitCount > 0 ? round2(distributable / splitCount) : 0;

  const winners: WinnerEntry[] = [];
  let assigned = 0;

  validClaims.forEach((claim, idx) => {
    let payout = basePayout;
    if (idx === splitCount - 1) payout = round2(distributable - assigned);
    assigned += payout;
    const winnerUser = USERS.get(claim.phone_number);
    if (!winnerUser) return;

    if (!isSimulatedPhone(claim.phone_number)) {
      winnerUser.wallet.main_balance = round2(winnerUser.wallet.main_balance + payout);
      recordTransaction(winnerUser, "Win", payout, "Completed");
    }
    winners.push({
      phone_number: claim.phone_number,
      user_name: winnerUser.user_name,
      cartella_no: claim.cartella_no,
      payout,
      card: createBingoCard(claim.cartella_no),
    });
  });

  if (!winners.length) {
    room.pending_claims = [];
    room.claim_window_ends_at_ms = null;
    room.claim_window_reference_ms = null;
    return;
  }

  recordBetHistoryForRound(room, nowMs, calledNumbers, winners, distributable);
  refundUnplayedCardsForRound(room);

  room.winners = winners;
  room.ended_at_ms = nowMs;
  room.winner_phone = winners[0].phone_number;
  room.winner_cartella = winners[0].cartella_no;
  room.winner_payout = winners[0].payout;
  room.house_commission = houseCommission;
  room.result_until_ms = nowMs + RESULT_ANNOUNCE_SECONDS * 1000;
  room.pending_claims = [];
  room.claim_window_ends_at_ms = null;
  room.claim_window_reference_ms = null;
}

function endRoomIfCallsComplete(room: RoomStore, nowMs: number): void {
  if (room.ended_at_ms !== null || room.claim_window_ends_at_ms !== null) return;
  const elapsedMs = nowMs - room.started_at_ms;
  if (elapsedMs < SELECT_PHASE_SECONDS * 1000) return;
  const totalRoundMs = SELECT_PHASE_SECONDS * 1000 + room.called_sequence.length * CALL_INTERVAL_MS;
  if (elapsedMs < totalRoundMs + FINAL_CALL_AUTO_CLOSE_MS) return;

  const calledNumbers = computeCalledNumbers(room, nowMs);
  recordBetHistoryForRound(room, nowMs, calledNumbers, [], 0);
  refundUnplayedCardsForRound(room);

  room.winners = [];
  room.ended_at_ms = nowMs;
  room.winner_phone = null;
  room.winner_cartella = null;
  room.winner_payout = null;
  room.house_commission = null;
  room.result_until_ms = nowMs + RESULT_ANNOUNCE_SECONDS * 1000;
  room.pending_claims = [];
  room.claim_window_ends_at_ms = null;
  room.claim_window_reference_ms = null;
}

function startNextRound(room: RoomStore, nowMs: number): void {
  const nextRoundNumber = room.round_number + 1;
  const nextLocks = new Map<string, number>();

  for (const [cardNo, owner] of room.next_taken_cartellas.entries()) {
    const inherited = room.queue_round_locks.get(queueLockKey("next", owner, cardNo));
    nextLocks.set(queueLockKey("current", owner, cardNo), inherited ?? nextRoundNumber);
  }
  for (const [cardNo, owner] of room.next_held_cartellas.entries()) {
    if (room.next_taken_cartellas.has(cardNo)) continue;
    const inherited = room.queue_round_locks.get(queueLockKey("next", owner, cardNo));
    nextLocks.set(queueLockKey("current", owner, cardNo), inherited ?? nextRoundNumber);
  }

  room.started_at_ms = nowMs;
  room.round_number = nextRoundNumber;
  room.called_sequence = generateCalledSequence();
  room.taken_cartellas = new Map(room.next_taken_cartellas);
  room.next_taken_cartellas.clear();

  room.held_cartellas = new Map();
  room.held_updated_at = new Map();
  for (const [cardNo, owner] of room.next_held_cartellas.entries()) {
    if (!room.taken_cartellas.has(cardNo)) {
      room.held_cartellas.set(cardNo, owner);
      room.held_updated_at.set(cardNo, room.next_held_updated_at.get(cardNo) ?? nowMs);
    }
  }
  room.next_held_cartellas.clear();
  room.next_held_updated_at.clear();

  room.marked_by_user_card.clear();
  room.ended_at_ms = null;
  room.winner_phone = null;
  room.winner_cartella = null;
  room.winner_payout = null;
  room.house_commission = null;
  room.pending_claims = [];
  room.claim_window_ends_at_ms = null;
  room.claim_window_reference_ms = null;
  room.winners = [];
  room.result_until_ms = null;
  room.queue_round_locks = nextLocks;
}

export function advanceRoomIfNeeded(room: RoomStore): void {
  const nowMs = Date.now();
  const prevRound = room.round_number;
  const prevEnded = room.ended_at_ms;
  const prevTaken = room.taken_cartellas.size;
  const prevClaimEnds = room.claim_window_ends_at_ms;
  const prevCalledCount =
    room.ended_at_ms === null ? computeCalledNumbers(room, nowMs).length : room.called_sequence.length;
  const prevPhase =
    room.ended_at_ms !== null
      ? "finished"
      : Math.floor((nowMs - room.started_at_ms) / 1000) < SELECT_PHASE_SECONDS
        ? "selecting"
        : "playing";

  ensureSimulatedActivity(room, nowMs);
  injectSimulatedClaims(room, nowMs);
  finalizeClaimWindowIfNeeded(room, nowMs);
  endRoomIfCallsComplete(room, nowMs);
  if (room.ended_at_ms !== null && room.result_until_ms !== null && nowMs >= room.result_until_ms) {
    startNextRound(room, nowMs);
  }

  const nextCalledCount =
    room.ended_at_ms === null ? computeCalledNumbers(room, nowMs).length : room.called_sequence.length;
  const nextPhase =
    room.ended_at_ms !== null
      ? "finished"
      : Math.floor((nowMs - room.started_at_ms) / 1000) < SELECT_PHASE_SECONDS
        ? "selecting"
        : "playing";

  const changed =
    prevRound !== room.round_number ||
    prevEnded !== room.ended_at_ms ||
    prevTaken !== room.taken_cartellas.size ||
    prevClaimEnds !== room.claim_window_ends_at_ms ||
    prevPhase !== nextPhase ||
    prevCalledCount !== nextCalledCount;

  if (changed) {
    emitRoomChanged(room);
  }
}

export function buildRoomState(room: RoomStore, userPhone: string): RoomState {
  advanceRoomIfNeeded(room);
  pruneHolds(room);
  pruneQueueRoundLocks(room);

  const nowMs = Date.now();
  const refMs = room.ended_at_ms ?? nowMs;
  const elapsedSec = Math.max(0, Math.floor((refMs - room.started_at_ms) / 1000));

  let phase: "selecting" | "playing" | "finished";
  let countdownSeconds = 0;
  let callCountdownSeconds = 0;
  let calledNumbers: number[];

  if (room.ended_at_ms !== null) {
    phase = "finished";
    calledNumbers = computeCalledNumbers(room, refMs);
  } else if (elapsedSec < SELECT_PHASE_SECONDS) {
    phase = "selecting";
    countdownSeconds = SELECT_PHASE_SECONDS - elapsedSec;
    calledNumbers = [];
  } else {
    phase = "playing";
    calledNumbers = computeCalledNumbers(room, nowMs);
    callCountdownSeconds = computeCallCountdownSeconds(room, nowMs);
  }

  let nextCallAtMs: number | null = null;
  if (phase === "playing" && callCountdownSeconds > 0 && calledNumbers.length < room.called_sequence.length) {
    nextCallAtMs =
      room.started_at_ms + SELECT_PHASE_SECONDS * 1000 + (calledNumbers.length + 1) * CALL_INTERVAL_MS;
  }

  const myCartellas = getUserCartellasFromMap(room.taken_cartellas, userPhone);
  const nextMyCartellas = getUserCartellasFromMap(room.next_taken_cartellas, userPhone);
  const myCartella = myCartellas.length ? myCartellas[0] : null;
  const autoMarkEnabled = getUserAutoMarkEnabled(room, userPhone);

  const calledSet = new Set(calledNumbers);
  const myMarkedByCard: Record<string, number[]> = {};
  for (const c of myCartellas) {
    myMarkedByCard[String(c)] = computeEffectiveMarksForUserCard(room, userPhone, c, calledSet, autoMarkEnabled);
  }
  const myMarkedNumbers = myCartella !== null ? myMarkedByCard[String(myCartella)] ?? [] : [];

  const activeQueue: "current" | "next" = phase === "selecting" ? "current" : "next";
  const { taken: queueTaken, held: queueHeld } = getQueueMaps(room, activeQueue);

  const paidCartellas = Array.from(queueTaken.keys()).sort((a, b) => a - b);
  const simulatedPaidCartellas = Array.from(queueTaken.entries())
    .filter(([, owner]) => isSimulatedPhone(owner))
    .map(([c]) => c)
    .sort((a, b) => a - b);

  const displayPaidCount = paidCartellas.length;
  const currentPaidCount = room.taken_cartellas.size;
  let realPaidCount = 0;
  for (const owner of room.taken_cartellas.values()) {
    if (!isSimulatedPhone(owner)) realPaidCount++;
  }
  const simulatedPaidCount = Math.max(0, currentPaidCount - realPaidCount);
  const currentTotalSales = round2(currentPaidCount * room.card_price);
  const currentHouseCommission = round2(currentTotalSales * HOUSE_COMMISSION_RATE);
  const currentDistributable = round2(currentTotalSales - currentHouseCommission);

  const heldCartellas = Array.from(queueHeld.keys())
    .filter((c) => !queueTaken.has(c))
    .sort((a, b) => a - b);

  const unavailableSet = new Set<number>();
  for (const [c, owner] of queueTaken.entries()) {
    if (owner !== userPhone) unavailableSet.add(c);
  }
  for (const [c, owner] of queueHeld.entries()) {
    if (owner !== userPhone) unavailableSet.add(c);
  }
  const unavailableCartellas = Array.from(unavailableSet).sort((a, b) => a - b);
  const myHeldCartella = getUserHeldCartellaFromMap(queueHeld, userPhone);

  const winnerEntry = room.winners[0] ?? null;
  const winnerUser = room.winner_phone ? USERS.get(room.winner_phone) : undefined;
  const claimWindowSeconds =
    room.claim_window_ends_at_ms !== null && nowMs < room.claim_window_ends_at_ms
      ? Math.max(0, Math.ceil((room.claim_window_ends_at_ms - nowMs) / 1000))
      : 0;
  const announcementSeconds =
    room.result_until_ms !== null && nowMs < room.result_until_ms
      ? Math.max(0, Math.floor((room.result_until_ms - nowMs) / 1000))
      : 0;

  return {
    id: room.id,
    round_id: roundIdForRoom(room),
    next_round_id: roundIdForRoom(room, room.round_number + 1),
    stake: room.stake,
    card_price: room.card_price,
    players: room.players_seed + room.taken_cartellas.size + room.next_taken_cartellas.size,
    phase,
    countdown_seconds: countdownSeconds,
    call_countdown_seconds: callCountdownSeconds,
    server_time_ms: nowMs,
    next_call_at_ms: nextCallAtMs,
    cartella_total: CARTELLA_TOTAL,
    paid_cartellas: paidCartellas,
    simulated_paid_cartellas: simulatedPaidCartellas,
    display_paid_count: displayPaidCount,
    current_paid_count: currentPaidCount,
    real_paid_count: realPaidCount,
    simulated_paid_count: simulatedPaidCount,
    current_total_sales: currentTotalSales,
    current_house_commission: currentHouseCommission,
    current_distributable: currentDistributable,
    held_cartellas: heldCartellas,
    unavailable_cartellas: unavailableCartellas,
    my_cartella: myCartella,
    my_cartellas: myCartellas,
    next_my_cartellas: nextMyCartellas,
    my_held_cartella: myHeldCartella,
    active_queue: activeQueue,
    called_numbers: calledNumbers,
    latest_number: calledNumbers.length ? calledNumbers[calledNumbers.length - 1] : null,
    my_marked_numbers: myMarkedNumbers,
    my_marked_numbers_by_card: myMarkedByCard,
    auto_mark_called_numbers: autoMarkEnabled,
    winner_name: winnerEntry ? winnerEntry.user_name : winnerUser?.user_name ?? null,
    winner_cartella: winnerEntry ? winnerEntry.cartella_no : room.winner_cartella,
    winner_payout: winnerEntry ? winnerEntry.payout : room.winner_payout,
    house_commission: room.house_commission,
    winners: room.winners,
    claim_window_seconds: claimWindowSeconds,
    announcement_seconds: announcementSeconds,
  };
}

export function buildDynamicStakeOption(
  stakeDef: (typeof STAKE_DEFINITIONS)[number],
  userPhone: string,
): StakeOption {
  if (stakeDef.initialStatus === "none") {
    return {
      id: stakeDef.id,
      stake: stakeDef.stake,
      status: "none",
      countdown_seconds: null,
      possible_win: null,
      bonus: stakeDef.bonus,
      room_phase: null,
      my_cards_current: 0,
      my_cards_next: 0,
      open_available: false,
    };
  }
  const room = getOrCreateRoom(stakeDef.id);
  const roomState = buildRoomState(room, userPhone);
  const paidCount = roomState.phase === "playing" ? roomState.current_paid_count : roomState.display_paid_count;
  const possibleWin = Math.round(paidCount * stakeDef.stake * (1 - HOUSE_COMMISSION_RATE));

  const status: StakeOption["status"] = roomState.phase === "playing" ? "playing" : "countdown";
  const countdownSeconds =
    roomState.phase === "playing"
      ? null
      : roomState.phase === "selecting"
        ? roomState.countdown_seconds
        : roomState.announcement_seconds;

  return {
    id: stakeDef.id,
    stake: stakeDef.stake,
    status,
    countdown_seconds: countdownSeconds,
    possible_win: possibleWin,
    bonus: stakeDef.bonus,
    room_phase: roomState.phase,
    my_cards_current: roomState.my_cartellas.length,
    my_cards_next: roomState.next_my_cartellas.length,
    open_available: roomState.phase === "playing" && roomState.my_cartellas.length > 0,
  };
}

export function setQueueRoundLock(
  room: RoomStore,
  queue: "current" | "next",
  phoneNumber: string,
  cartellaNo: number,
  roundNumber: number,
): void {
  room.queue_round_locks.set(queueLockKey(queue, phoneNumber, cartellaNo), roundNumber);
}

export function dropQueueRoundLock(
  room: RoomStore,
  queue: "current" | "next",
  phoneNumber: string,
  cartellaNo: number,
): void {
  room.queue_round_locks.delete(queueLockKey(queue, phoneNumber, cartellaNo));
}

export function seedDemoUsers(): void {
  const demos = [
    {
      user_name: "Fraol",
      phone_number: "0913885322",
      password: "123456",
      referral_code: "300021",
      is_admin: false,
      main_balance: DEMO_START_BALANCE,
      bonus_balance: 50.0,
      history: [
        { type: "Deposit" as const, amount: 100, status: "Completed" as const, created_at: "2026-02-20T19:02:13Z" },
        { type: "Deposit" as const, amount: 200, status: "Completed" as const, created_at: "2026-02-20T18:37:22Z" },
        { type: "Deposit" as const, amount: 100, status: "Completed" as const, created_at: "2026-02-20T18:20:33Z" },
      ],
    },
    {
      user_name: "Getu",
      phone_number: "0912000001",
      password: "123456",
      referral_code: "332690",
      is_admin: false,
      main_balance: DEMO_START_BALANCE,
      bonus_balance: 35.0,
      history: [
        { type: "Deposit" as const, amount: 150, status: "Completed" as const, created_at: "2026-02-21T09:10:13Z" },
        { type: "Deposit" as const, amount: 120, status: "Completed" as const, created_at: "2026-02-20T16:37:22Z" },
      ],
    },
    {
      user_name: "40bingo Admin",
      phone_number: "0969801746",
      password: "123456",
      referral_code: "680174",
      is_admin: true,
      main_balance: DEMO_START_BALANCE,
      bonus_balance: 0.0,
      history: [],
    },
  ];

  for (const d of demos) {
    if (USERS.has(d.phone_number)) continue;
    USERS.set(d.phone_number, {
      user_name: d.user_name,
      phone_number: d.phone_number,
      password_hash: hashPassword(d.password),
      referral_code: d.referral_code,
      is_admin: d.is_admin,
      telegram_id: null,
      telegram_username: null,
      wallet: { currency: "ETB", main_balance: d.main_balance, bonus_balance: d.bonus_balance },
      history: d.history,
      bet_history: [],
      notifications: [],
    });
  }
}

export function initializeStore(): void {
  if (ENABLE_DEMO_SEED) {
    seedDemoUsers();
  }
  for (const def of STAKE_DEFINITIONS) {
    if (def.initialStatus !== "none") {
      getOrCreateRoom(def.id);
    }
  }
}

export function verifyTelegramInitData(initData: string): { id: number; username?: string; first_name?: string } {
  if (!TELEGRAM_BOT_TOKEN) {
    throw new HttpError(500, "Telegram bot token is not configured on server.");
  }
  const params = new URLSearchParams(initData);
  const hashValue = (params.get("hash") ?? "").trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(hashValue)) {
    throw new HttpError(401, "Invalid Telegram initData signature.");
  }
  params.delete("hash");

  const entries = Array.from(params.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(TELEGRAM_BOT_TOKEN).digest();
  const expectedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  const a = Buffer.from(expectedHash, "utf8");
  const b = Buffer.from(hashValue, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new HttpError(401, "Invalid Telegram initData signature.");
  }

  const authDateRaw = params.get("auth_date") ?? "";
  if (!/^\d+$/.test(authDateRaw)) {
    throw new HttpError(401, "Invalid Telegram initData: missing auth_date.");
  }
  const authTs = Number.parseInt(authDateRaw, 10);
  if (Math.abs(Math.floor(Date.now() / 1000) - authTs) > 86400) {
    throw new HttpError(401, "Expired Telegram session payload.");
  }

  const userRaw = params.get("user");
  if (!userRaw) throw new HttpError(401, "Invalid Telegram initData: missing user.");
  let userData: { id?: number; username?: string; first_name?: string };
  try {
    userData = JSON.parse(userRaw);
  } catch {
    throw new HttpError(401, "Invalid Telegram user payload.");
  }
  const numericId = Number(userData.id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    throw new HttpError(401, "Invalid Telegram user payload: missing id.");
  }

  return { id: numericId, username: userData.username, first_name: userData.first_name };
}
