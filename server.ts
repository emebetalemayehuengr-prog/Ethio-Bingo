import crypto from "node:crypto";
import dns from "node:dns/promises";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import {
  AUDIT_EVENTS,
  BRAND,
  CARTELLA_TOTAL,
  CLAIM_GRACE_MS,
  CURRENT_QUEUE_JOIN_CUTOFF_SECONDS,
  DEPOSIT_METHODS,
  DEPOSIT_SOURCE_DOMAINS,
  ENABLE_INTERNAL_TRANSFER,
  FAQ_ITEMS,
  HttpError,
  MAX_CARDS_PER_USER,
  ROOMS,
  ROOM_EVENT_LISTENERS,
  SESSIONS,
  SIGNUP_INITIAL_BONUS_BALANCE,
  SIGNUP_INITIAL_MAIN_BALANCE,
  STAKE_DEFINITIONS,
  TRANSFER_OTP_VERIFY_TIMEOUT_SECONDS,
  TRANSFER_OTP_VERIFY_URL,
  USED_DEPOSIT_TX,
  USED_RECEIPT_LINKS,
  USERS,
  WITHDRAW_TICKETS,
  advanceRoomIfNeeded,
  appendAuditEvent,
  buildDynamicStakeOption,
  buildRoomState,
  cardNumbersSet,
  computeCalledNumbers,
  createBingoCard,
  createReferralCode,
  createSession,
  dropQueueRoundLock,
  emitRoomChanged,
  findStakeDef,
  findUserByPhone,
  getOrCreateRoom,
  getQueueMaps,
  getRoomById,
  getSessionUser,
  getUserCartellasFromMap,
  getUserMarkedNumbers,
  hasBingoForMarks,
  hashPassword,
  initializeStore,
  isBootstrapAdminPhone,
  isValidEthiopianPhone,
  isoNow,
  makePublicUser,
  normalizePhone,
  recordTransaction,
  refreshUserHolds,
  round2,
  roundIdForRoom,
  setQueueRoundLock,
  userHasCurrentQueueClaim,
  verifyPassword,
  verifyTelegramInitData,
} from "./server/bingoStore.js";
import {
  CASINO_CATALOG,
  cashoutCrashRound,
  cashoutMinesRound,
  getCasinoHistory,
  playDiceRoll,
  playPlinkoDrop,
  playRouletteSpin,
  playSlotsGamble,
  playSlotsSpin,
  revealMinesTile,
  startCrashBet,
  startMinesRound,
} from "./server/casinoEngine.js";
import {
  getJuicyState,
  playJuicyFreeSpin,
  playJuicyRespin,
  playJuicySpin,
} from "./server/juicyFruitsEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, "frontend");
const FRONTEND_DIST_DIR = path.resolve(FRONTEND_DIR, "dist");
const PORT = 3000;
const HOST = "0.0.0.0";

function extractOriginFromUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return null;
  }
}

function expandAiStudioOrigins(origin: string): string[] {
  const results = [origin];
  if (origin.includes("://ais-dev-")) {
    results.push(origin.replace("://ais-dev-", "://ais-pre-"));
  } else if (origin.includes("://ais-pre-")) {
    results.push(origin.replace("://ais-pre-", "://ais-dev-"));
  }
  return results;
}

const CONFIGURED_CORS_ORIGINS = new Set(
  [
    ...(process.env.CORS_ALLOWED_ORIGINS ?? "").split(/[,;\n]+/),
    ...(process.env.PROD_CORS_FALLBACK_ORIGINS ?? "").split(/[,;\n]+/),
    ...(process.env.APP_URL ? [process.env.APP_URL] : []),
    ...(process.env.NG_ALLOWED_HOSTS ?? "")
      .split(/[,;\s]+/)
      .flatMap((host) => {
        const clean = host.trim();
        return clean ? [`https://${clean}`, `http://${clean}`] : [];
      }),
  ]
    .map((origin) => extractOriginFromUrl(origin) ?? origin.trim().replace(/\/+$/, "").toLowerCase())
    .filter(Boolean)
    .flatMap((origin) => expandAiStudioOrigins(origin)),
);

function isLoopbackHost(hostname: string): boolean {
  const clean = hostname.toLowerCase();
  return clean === "localhost" || clean === "127.0.0.1" || clean === "::1" || clean === "[::1]";
}

function isOriginAllowedForRequest(origin: string | undefined, req: Request): boolean {
  if (!origin) return true;
  const normalizedOrigin = origin.trim().replace(/\/+$/, "").toLowerCase();
  if (CONFIGURED_CORS_ORIGINS.has(normalizedOrigin)) return true;

  let originHost = "";
  let originHostname = "";
  let originProtocol = "";
  try {
    const parsed = new URL(normalizedOrigin);
    originHost = parsed.host.toLowerCase();
    originHostname = parsed.hostname.toLowerCase();
    originProtocol = parsed.protocol;
  } catch {
    return false;
  }
  if (originProtocol !== "http:" && originProtocol !== "https:") return false;
  if (isLoopbackHost(originHostname)) return true;

  const refererOrigin = extractOriginFromUrl(typeof req.headers.referer === "string" ? req.headers.referer : undefined);
  let refererHost = "";
  if (refererOrigin) {
    try {
      refererHost = new URL(refererOrigin).host.toLowerCase();
    } catch {
      refererHost = "";
    }
  }

  const forwardedHostHeader = req.headers["x-forwarded-host"];
  const rawForwardedHost = Array.isArray(forwardedHostHeader) ? forwardedHostHeader[0] : forwardedHostHeader;
  const hostCandidates = [rawForwardedHost, req.headers.host, refererHost]
    .filter((h): h is string => typeof h === "string" && h.trim().length > 0)
    .flatMap((h) => h.split(","))
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  for (const candidate of hostCandidates) {
    const candidateHostname = candidate.replace(/:\d+$/, "");
    if (candidate === originHost || candidateHostname === originHostname) {
      return true;
    }
  }
  return false;
}

initializeStore();

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use((req, res, next) => {
  const middleware = cors({
    origin: (origin, callback) => {
      callback(null, isOriginAllowedForRequest(origin, req));
    },
    methods: ["GET", "POST", "PUT", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
    maxAge: 600,
  });
  middleware(req, res, next);
});
app.use(express.json({ limit: "2mb" }));
app.use("/api", (req, _res, next) => {
  if ((req.method === "POST" || req.method === "PUT") && req.body !== undefined) {
    if (req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
      next(new HttpError(400, "Invalid JSON object payload"));
      return;
    }
  }
  next();
});

// Async/sync route wrapper that translates HttpError to proper JSON responses
function handle(fn: (req: Request, res: Response) => unknown | Promise<unknown>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

function requireAdmin(req: Request) {
  const user = getSessionUser(req.headers.authorization);
  if (!user.is_admin) throw new HttpError(403, "Admin access required");
  return user;
}

// Receipt parsing helpers
const TX_LABEL_PATTERN =
  /\b(?:transaction(?:\s*(?:number|no|id|ref(?:erence)?))?|tx(?:n|id)?|trx|receipt(?:\s*(?:number|no|id))?|reference|ref)\b[\s:#=-]*([A-Za-z0-9-]{3,120})\b/i;
const TX_STOPWORDS = new Set([
  "ETB", "BIRR", "TELEBIRR", "CBEBIRR", "CBE", "TRANSFER", "SUCCESS", "PAYMENT",
  "FROM", "TO", "DATE", "TIME", "TX", "TRX", "REF", "ID", "NO",
]);

function normalizeTxNumber(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

function isLikelyTxToken(token: string): boolean {
  if (!/^[A-Z0-9-]{3,120}$/.test(token)) return false;
  if (TX_STOPWORDS.has(token)) return false;
  if (!/\d/.test(token)) return false;
  const hasLetter = /[A-Z]/.test(token);
  if (!hasLetter && token.length < 6) return false;
  if (/^\d{8,13}$/.test(token)) return false;
  return true;
}

function extractTxCandidate(message: string | null | undefined): string | null {
  if (!message) return null;
  const text = message.trim();
  if (!text) return null;
  const labeled = text.match(TX_LABEL_PATTERN);
  if (labeled?.[1]) {
    const candidate = normalizeTxNumber(labeled[1]);
    if (isLikelyTxToken(candidate)) return candidate;
  }
  const tokens = (text.toUpperCase().match(/[A-Z0-9-]{3,120}/g) ?? []).sort((a, b) => b.length - a.length);
  for (const tok of tokens) {
    if (isLikelyTxToken(tok)) return tok;
  }
  return null;
}

function extractReceiptLinks(message: string | null | undefined): string[] {
  if (!message) return [];
  return message.match(/https?:\/\/[^\s]+/gi) ?? [];
}

function isAllowedDomain(hostname: string, allowed: Set<string>): boolean {
  const host = hostname.toLowerCase().replace(/\.+$/, "");
  for (const domain of allowed) {
    if (host === domain || host.endsWith(`.${domain}`)) return true;
  }
  return false;
}

function validateReceiptSourceLinks(method: "telebirr" | "cbebirr", message: string | null | undefined): string[] {
  const links = extractReceiptLinks(message);
  if (!links.length) return [];
  const allowed = DEPOSIT_SOURCE_DOMAINS[method];
  for (const link of links) {
    let hostname = "";
    try {
      hostname = new URL(link).hostname;
    } catch {
      hostname = "";
    }
    if (!hostname || !isAllowedDomain(hostname, allowed)) {
      throw new HttpError(400, `Invalid receipt source link for ${method}. Use an official ${method} link.`);
    }
  }
  return links;
}

function normalizePhoneForMatch(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("251") && digits.length === 12) return `0${digits.slice(3)}`;
  if (digits.startsWith("9") && digits.length === 9) return `0${digits}`;
  if (digits.startsWith("09") && digits.length === 10) return digits;
  return digits;
}

function normalizeOwnerForMatch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function validateReceiptRecipient(
  method: (typeof DEPOSIT_METHODS)[number],
  message: string | null | undefined,
  links: string[],
): void {
  if (!message || !message.trim()) {
    throw new HttpError(400, "Receipt message is required and must show the recipient account number.");
  }
  const spaces = new Set<string>([message.trim()]);
  for (const link of links) {
    spaces.add(link);
    try {
      spaces.add(decodeURIComponent(link));
    } catch {
      // ignore
    }
  }

  const mentionedPhones = new Set<string>();
  const phoneRegex = /(?:\+?251|0)?9(?:[\s().-]*\d){8}/g;
  for (const seg of spaces) {
    for (const m of seg.match(phoneRegex) ?? []) {
      const norm = normalizePhoneForMatch(m);
      if (norm) mentionedPhones.add(norm);
    }
  }
  const assignedPhones = new Set(method.transfer_accounts.map((a) => normalizePhoneForMatch(a.phone_number)));
  for (const p of mentionedPhones) {
    if (assignedPhones.has(p)) return;
  }

  const ownerHints = Array.from(spaces).map(normalizeOwnerForMatch).filter(Boolean);
  for (const acc of method.transfer_accounts) {
    const ownerTok = normalizeOwnerForMatch(acc.owner_name);
    if (ownerTok && ownerHints.some((h) => h.includes(ownerTok))) return;
  }

  if (links.length > 0) return;

  const assignedDisplay = method.transfer_accounts.map((a) => a.phone_number).join(", ");
  throw new HttpError(
    400,
    `Receipt must show transfer to assigned account (${assignedDisplay}) or assigned recipient name.`,
  );
}

// --- Health ---
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "40bingo-api",
    time: isoNow(),
    storage: "memory",
    email_alerts_ready: false,
  });
});

// --- Auth ---
app.post(
  "/api/auth/signup",
  handle((req, res) => {
    const userName = String(req.body?.user_name ?? "").trim();
    const rawPhone = String(req.body?.phone_number ?? "").trim();
    const password = String(req.body?.password ?? "");

    if (userName.length < 2 || userName.length > 40) {
      throw new HttpError(400, "Full name must be between 2 and 40 characters");
    }
    if (!isValidEthiopianPhone(rawPhone)) {
      throw new HttpError(400, "Invalid phone number. Use 09XXXXXXXX or +2519XXXXXXXX");
    }
    if (password.length < 6 || password.length > 64) {
      throw new HttpError(400, "Password must be at least 6 characters");
    }

    const phoneNumber = normalizePhone(rawPhone);
    if (findUserByPhone(phoneNumber)) {
      throw new HttpError(409, "Phone number already registered");
    }

    const user = {
      user_name: userName,
      phone_number: phoneNumber,
      password_hash: hashPassword(password),
      referral_code: createReferralCode(),
      is_admin: isBootstrapAdminPhone(phoneNumber),
      telegram_id: null,
      telegram_username: null,
      wallet: {
        currency: "ETB",
        main_balance: SIGNUP_INITIAL_MAIN_BALANCE,
        bonus_balance: SIGNUP_INITIAL_BONUS_BALANCE,
      },
      history: [],
      bet_history: [],
      notifications: [],
    };
    USERS.set(phoneNumber, user);
    if (SIGNUP_INITIAL_MAIN_BALANCE > 0) {
      recordTransaction(user, "Deposit", SIGNUP_INITIAL_MAIN_BALANCE, "Completed");
    }
    const token = createSession(phoneNumber);
    res.json({
      message:
        SIGNUP_INITIAL_MAIN_BALANCE > 0
          ? `Account created with ${SIGNUP_INITIAL_MAIN_BALANCE} ETB trial balance.`
          : "Account created successfully.",
      token,
      user: makePublicUser(user),
      wallet: user.wallet,
    });
  }),
);

app.post(
  "/api/auth/login",
  handle((req, res) => {
    const rawPhone = String(req.body?.phone_number ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!isValidEthiopianPhone(rawPhone) || password.length < 6) {
      throw new HttpError(401, "Invalid phone number or password");
    }
    const user = findUserByPhone(rawPhone);
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new HttpError(401, "Invalid phone number or password");
    }
    if (SIGNUP_INITIAL_MAIN_BALANCE > 0 && user.history.length === 0 && user.wallet.main_balance < SIGNUP_INITIAL_MAIN_BALANCE) {
      const credit = round2(SIGNUP_INITIAL_MAIN_BALANCE - user.wallet.main_balance);
      user.wallet.main_balance = round2(user.wallet.main_balance + credit);
      recordTransaction(user, "Deposit", credit, "Completed");
    }
    const token = createSession(user.phone_number);
    res.json({
      message: "Login successful.",
      token,
      user: makePublicUser(user),
      wallet: user.wallet,
    });
  }),
);

app.post(
  "/api/auth/telegram",
  handle((req, res) => {
    const initData = String(req.body?.init_data ?? "");
    const rawLinkPhone = typeof req.body?.phone_number === "string" ? req.body.phone_number.trim() : "";
    const linkPassword = typeof req.body?.password === "string" ? req.body.password : "";
    const tgUser = verifyTelegramInitData(initData);
    const telegramId = tgUser.id;
    const username = tgUser.username?.trim() || null;
    const displayName = tgUser.first_name?.trim() || username || `tg_${telegramId}`;

    let user = Array.from(USERS.values()).find((u) => u.telegram_id === telegramId);

    if (rawLinkPhone && linkPassword) {
      if (!isValidEthiopianPhone(rawLinkPhone) || linkPassword.length < 6) {
        throw new HttpError(401, "Invalid phone number or password");
      }
      const existing = findUserByPhone(rawLinkPhone);
      if (!existing || !verifyPassword(linkPassword, existing.password_hash)) {
        throw new HttpError(401, "Invalid phone number or password");
      }
      if (existing.telegram_id !== null && existing.telegram_id !== telegramId) {
        throw new HttpError(409, "This phone account is already linked to another Telegram profile");
      }
      if (user && user.phone_number !== existing.phone_number) {
        throw new HttpError(409, "This Telegram account is already linked to another phone account");
      }
      existing.telegram_id = telegramId;
      existing.telegram_username = username;
      user = existing;
    }

    if (!user) {
      const seed = Math.abs(telegramId) % 100_000_000;
      let phone = `09${String(seed).padStart(8, "0")}`;
      let attempt = 0;
      while (USERS.has(phone) && attempt < 1000) {
        attempt++;
        phone = `09${String((seed + attempt) % 100_000_000).padStart(8, "0")}`;
      }
      user = {
        user_name: displayName,
        phone_number: phone,
        password_hash: hashPassword(crypto.randomBytes(16).toString("hex")),
        referral_code: createReferralCode(),
        is_admin: isBootstrapAdminPhone(phone),
        telegram_id: telegramId,
        telegram_username: username,
        wallet: {
          currency: "ETB",
          main_balance: SIGNUP_INITIAL_MAIN_BALANCE,
          bonus_balance: SIGNUP_INITIAL_BONUS_BALANCE,
        },
        history: [],
        bet_history: [],
        notifications: [],
      };
      USERS.set(phone, user);
      if (SIGNUP_INITIAL_MAIN_BALANCE > 0) {
        recordTransaction(user, "Deposit", SIGNUP_INITIAL_MAIN_BALANCE, "Completed");
      }
    }
    const token = createSession(user.phone_number);
    res.json({
      message: "Login successful.",
      token,
      user: makePublicUser(user),
      wallet: user.wallet,
    });
  }),
);

app.post(
  "/api/auth/logout",
  handle((req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      SESSIONS.delete(token);
    }
    res.json({ message: "Logged out" });
  }),
);

app.get(
  "/api/auth/me",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json({
      user: makePublicUser(user),
      wallet: user.wallet,
    });
  }),
);

// --- Dashboard & Notifications ---
app.get(
  "/api/dashboard",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const stakeOptions = STAKE_DEFINITIONS.map((def) => buildDynamicStakeOption(def, user.phone_number));
    res.json({
      brand: BRAND,
      user: makePublicUser(user),
      is_admin: user.is_admin,
      wallet: user.wallet,
      deposit_methods: DEPOSIT_METHODS,
      stake_options: stakeOptions,
      faq: FAQ_ITEMS,
      games: [
        { id: "bingo", title: "Bingo Game", description: "Classic live bingo room", cta: "Play" },
        { id: "spin", title: "Spin Game", description: "Quick spin mini game", cta: "Play" },
      ],
      win_notifications: user.notifications.slice(0, 20),
    });
  }),
);

app.post(
  "/api/notifications/ack",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0)
      : [];
    if (ids.length > 0) {
      const idSet = new Set(ids);
      user.notifications = user.notifications.filter((n) => !idSet.has(n.id));
    }
    res.json({ win_notifications: user.notifications.slice(0, 20) });
  }),
);

// --- Wallet & History ---
app.get(
  "/api/wallet/history",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json({ items: user.history.slice(0, 50) });
  }),
);

app.get(
  "/api/game/bet-history",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json({ items: user.bet_history.slice(0, 100) });
  }),
);

app.post(
  "/api/wallet/deposit",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const methodCode = req.body?.method as "telebirr" | "cbebirr";
    const amountRaw = Number(req.body?.amount);
    const rawTx = typeof req.body?.transaction_number === "string" ? req.body.transaction_number : "";
    const receiptMessage = typeof req.body?.receipt_message === "string" ? req.body.receipt_message : "";

    const method = DEPOSIT_METHODS.find((m) => m.code === methodCode);
    if (!method) throw new HttpError(400, "Invalid deposit method");
    const amount = round2(amountRaw);
    if (!Number.isFinite(amountRaw) || amount < 1 || amount > 20000) {
      throw new HttpError(400, "Deposit amount must be between 1 and 20,000 ETB");
    }

    let txNumber = normalizeTxNumber(rawTx);
    if (!/^[A-Z0-9-]{3,120}$/.test(txNumber)) {
      txNumber = extractTxCandidate(rawTx) ?? extractTxCandidate(receiptMessage) ?? "";
    }
    if (!txNumber) {
      throw new HttpError(400, "Transaction number is required. Paste your receipt message to auto-detect it.");
    }
    if (!/^[A-Z0-9-]{3,120}$/.test(txNumber)) {
      throw new HttpError(400, "Invalid transaction number format. Use letters, numbers, and hyphen only.");
    }

    const links = validateReceiptSourceLinks(method.code, receiptMessage);
    validateReceiptRecipient(method, receiptMessage, links);

    const existingOwner = USED_DEPOSIT_TX.get(txNumber);
    if (existingOwner) {
      if (existingOwner === user.phone_number) {
        throw new HttpError(409, "Invalid receipt: receipt is already used by this account.");
      }
      throw new HttpError(409, "Invalid receipt: receipt is already used by another account.");
    }
    const normalizedLinks = links.map((l) => l.trim().toLowerCase()).filter(Boolean);
    for (const link of normalizedLinks) {
      const owner = USED_RECEIPT_LINKS.get(link);
      if (owner) {
        if (owner === user.phone_number) {
          throw new HttpError(409, "Invalid receipt: receipt link already used by this account.");
        }
        throw new HttpError(409, "Invalid receipt: receipt link already used by another account.");
      }
    }

    USED_DEPOSIT_TX.set(txNumber, user.phone_number);
    for (const link of normalizedLinks) USED_RECEIPT_LINKS.set(link, user.phone_number);

    user.wallet.main_balance = round2(user.wallet.main_balance + amount);
    recordTransaction(user, "Deposit", amount, "Completed");
    appendAuditEvent({
      event_type: "deposit_confirmed",
      phone_number: user.phone_number,
      amount,
      status: "Completed",
      method: method.code,
      transaction_number: txNumber,
      note: "Deposit confirmed and wallet credited.",
    });

    res.json({
      message: "Deposit made successfully.",
      wallet: user.wallet,
    });
  }),
);

function isPrivateOrLoopbackIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd")) {
    return true;
  }
  const v4 = normalized.startsWith("::ffff:") ? normalized.slice(7) : normalized;
  const parts = v4.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
  if (parts[0] === 169 && parts[1] === 254) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  return false;
}

async function assertSafeTransferOtpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new HttpError(503, "Transfer OTP verification URL is invalid.");
  }
  if (parsed.protocol !== "https:") {
    throw new HttpError(503, "Transfer OTP verification URL must use HTTPS.");
  }
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new HttpError(503, "Transfer OTP verification host is not permitted.");
  }
  if (net.isIP(hostname) && isPrivateOrLoopbackIp(hostname)) {
    throw new HttpError(503, "Transfer OTP verification IP is not permitted.");
  }
  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (resolved.some((entry) => isPrivateOrLoopbackIp(entry.address))) {
      throw new HttpError(503, "Transfer OTP verification host resolves to a restricted network.");
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(502, "Unable to reach transfer OTP verification host.");
  }
  return parsed;
}

app.post(
  "/api/wallet/transfer",
  handle(async (req, res) => {
    const user = getSessionUser(req.headers.authorization);
    if (!ENABLE_INTERNAL_TRANSFER) {
      throw new HttpError(
        503,
        "Transfers are disabled in this environment until secure OTP verification is configured.",
      );
    }
    if (!TRANSFER_OTP_VERIFY_URL) {
      throw new HttpError(503, "Transfer OTP verification service is not configured.");
    }

    const rawPhone = String(req.body?.phone_number ?? "").trim();
    const otp = String(req.body?.otp ?? "").trim();
    const amountRaw = Number(req.body?.amount);

    if (!isValidEthiopianPhone(rawPhone)) {
      throw new HttpError(400, "Invalid recipient phone number. Use 09XXXXXXXX or +2519XXXXXXXX");
    }
    const targetPhone = normalizePhone(rawPhone);
    if (targetPhone === normalizePhone(user.phone_number)) {
      throw new HttpError(400, "You cannot transfer funds to your own account");
    }
    const recipient = findUserByPhone(targetPhone);
    if (!recipient) {
      throw new HttpError(404, "Recipient account not found");
    }
    const amount = round2(amountRaw);
    if (!Number.isFinite(amountRaw) || amount < 1 || amount > 50000) {
      throw new HttpError(400, "Transfer amount must be between 1 and 50,000 ETB");
    }
    if (!/^\d{4,6}$/.test(otp)) {
      throw new HttpError(400, "OTP must be 4 to 6 digits");
    }
    if (user.wallet.main_balance < amount) {
      throw new HttpError(400, "Insufficient balance");
    }

    const verifyUrl = await assertSafeTransferOtpUrl(TRANSFER_OTP_VERIFY_URL);
    let otpVerified = false;
    try {
      const verifyResp = await fetch(verifyUrl.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_number: user.phone_number,
          recipient_phone: recipient.phone_number,
          amount,
          otp,
        }),
        signal: AbortSignal.timeout(TRANSFER_OTP_VERIFY_TIMEOUT_SECONDS * 1000),
      });
      if (verifyResp.ok) {
        const body = (await verifyResp.json().catch(() => ({}))) as { verified?: boolean; ok?: boolean };
        otpVerified = body.verified === true || body.ok === true;
      }
    } catch {
      throw new HttpError(502, "Transfer OTP verification request failed.");
    }
    if (!otpVerified) {
      throw new HttpError(401, "Invalid or expired transfer OTP.");
    }

    if (user.wallet.main_balance < amount) {
      throw new HttpError(400, "Insufficient balance");
    }
    user.wallet.main_balance = round2(user.wallet.main_balance - amount);
    recipient.wallet.main_balance = round2(recipient.wallet.main_balance + amount);
    recordTransaction(user, "Transfer", amount, "Completed");
    recordTransaction(recipient, "Deposit", amount, "Completed");

    res.json({
      message: "Transfer completed successfully.",
      wallet: user.wallet,
    });
  }),
);

app.post(
  "/api/wallet/withdraw",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const bank = String(req.body?.bank ?? "").trim();
    const accountNumber = String(req.body?.account_number ?? "").trim();
    const accountHolder = String(req.body?.account_holder ?? "").trim();
    const amountRaw = Number(req.body?.amount);

    if (bank.length < 2 || bank.length > 40) throw new HttpError(400, "Invalid bank name");
    if (accountNumber.length < 6 || accountNumber.length > 20) throw new HttpError(400, "Invalid account number");
    if (accountHolder.length < 2 || accountHolder.length > 60) throw new HttpError(400, "Invalid account holder name");
    const amount = round2(amountRaw);
    if (!Number.isFinite(amountRaw) || amount < 100 || amount > 50000) {
      throw new HttpError(400, "Withdraw amount must be between 100 and 50,000 ETB");
    }

    if (user.wallet.main_balance < amount) {
      throw new HttpError(400, "Insufficient balance");
    }

    user.wallet.main_balance = round2(user.wallet.main_balance - amount);
    recordTransaction(user, "Withdraw", amount, "Pending");

    const ticket = {
      id: crypto.randomBytes(8).toString("hex"),
      phone_number: user.phone_number,
      user_name: user.user_name,
      bank,
      account_number: accountNumber,
      account_holder: accountHolder,
      amount,
      status: "Pending" as const,
      created_at: isoNow(),
      reviewed_at: null,
      reviewed_by: null,
      processing_at: null,
      processing_by: null,
      paid_at: null,
      paid_by: null,
      payout_reference: null,
      admin_note: null,
      processing_alert_sent_at: null,
    };
    WITHDRAW_TICKETS.unshift(ticket);
    appendAuditEvent({
      event_type: "withdraw_requested",
      phone_number: user.phone_number,
      amount,
      status: "Pending",
      withdraw_ticket_id: ticket.id,
      bank: ticket.bank,
      account_number: ticket.account_number,
      account_holder: ticket.account_holder,
      note: "Withdraw request submitted and waiting for admin payout.",
    });

    res.json({
      message: "Withdraw request submitted to admin. It will be reviewed shortly.",
      wallet: user.wallet,
      request_id: ticket.id,
      email_notified: false,
      sms_alert_configured: false,
      sms_notified: false,
    });
  }),
);

// --- Admin ---
app.get(
  "/api/admin/deposit-methods",
  handle((req, res) => {
    requireAdmin(req);
    res.json({ items: DEPOSIT_METHODS });
  }),
);

app.put(
  "/api/admin/deposit-methods/:method_code",
  handle((req, res) => {
    requireAdmin(req);
    const code = req.params.method_code;
    const method = DEPOSIT_METHODS.find((m) => m.code === code);
    if (!method) throw new HttpError(404, "Deposit method not found");
    const accounts = Array.isArray(req.body?.transfer_accounts) ? req.body.transfer_accounts : [];
    if (!accounts.length || accounts.length > 6) {
      throw new HttpError(400, "Provide between 1 and 6 transfer accounts");
    }

    const seen = new Set<string>();
    const normalizedAccounts: Array<{ phone_number: string; owner_name: string }> = [];
    for (const acc of accounts) {
      const phone = normalizePhone(String(acc?.phone_number ?? ""));
      const owner = String(acc?.owner_name ?? "").trim();
      if (!isValidEthiopianPhone(phone)) {
        throw new HttpError(400, `Invalid phone number: ${acc?.phone_number}`);
      }
      if (seen.has(phone)) {
        throw new HttpError(400, "Duplicate transfer account phone number in update payload.");
      }
      if (owner.length < 2 || owner.length > 60) {
        throw new HttpError(400, "Owner name must be between 2 and 60 characters.");
      }
      seen.add(phone);
      normalizedAccounts.push({ phone_number: phone, owner_name: owner });
    }
    method.transfer_accounts = normalizedAccounts;
    res.json({
      message: `${method.label} accounts updated.`,
      method,
      deposit_methods: DEPOSIT_METHODS,
    });
  }),
);

app.get(
  "/api/admin/withdraw-requests",
  handle((req, res) => {
    requireAdmin(req);
    res.json({ items: WITHDRAW_TICKETS.slice(0, 200) });
  }),
);

app.get(
  "/api/admin/deposited-records",
  handle((req, res) => {
    requireAdmin(req);
    const day = typeof req.query.day === "string" ? req.query.day.trim() : "";
    const items = AUDIT_EVENTS.filter((ev) => {
      if (ev.event_type !== "deposit_confirmed") return false;
      if (day && !ev.created_at.startsWith(day)) return false;
      return true;
    }).slice(0, 5000);
    res.json({ items });
  }),
);

app.post(
  "/api/admin/deposited-records/clear",
  handle((req, res) => {
    requireAdmin(req);
    if (!req.body?.confirm) {
      throw new HttpError(400, "Confirmation is required to clear deposited records.");
    }
    const day = typeof req.body?.day === "string" ? req.body.day.trim() : "";
    let deleted = 0;
    for (let i = AUDIT_EVENTS.length - 1; i >= 0; i--) {
      const ev = AUDIT_EVENTS[i];
      if (ev.event_type !== "deposit_confirmed") continue;
      if (day && !ev.created_at.startsWith(day)) continue;
      AUDIT_EVENTS.splice(i, 1);
      deleted++;
    }
    res.json({
      message: day ? `Cleared ${deleted} deposited records for ${day}.` : `Cleared ${deleted} deposited records.`,
      deleted,
    });
  }),
);

app.post(
  "/api/admin/withdraw-requests/:ticket_id/approve",
  handle((req, res) => {
    const admin = requireAdmin(req);
    const ticket = WITHDRAW_TICKETS.find((t) => t.id === req.params.ticket_id);
    if (!ticket) throw new HttpError(404, "Withdraw request not found");
    if (ticket.status === "Paid" || ticket.status === "Rejected") {
      throw new HttpError(400, `Request already ${ticket.status.toLowerCase()}.`);
    }
    const nowIso = isoNow();
    const moved = ticket.status === "Pending";
    if (moved) {
      ticket.status = "Processing";
      ticket.processing_at = nowIso;
      ticket.processing_by = admin.phone_number;
      ticket.reviewed_at = nowIso;
      ticket.reviewed_by = admin.phone_number;
    }
    res.json({
      message: moved
        ? "Withdraw request moved to processing. Send bank payout, then mark paid."
        : "Withdraw request is already in processing.",
      item: ticket,
      email_notified: false,
      sms_alert_configured: false,
      sms_notified: false,
      processing_alert_already_sent: true,
    });
  }),
);

app.post(
  "/api/admin/withdraw-requests/:ticket_id/mark-paid",
  handle((req, res) => {
    const admin = requireAdmin(req);
    const ticket = WITHDRAW_TICKETS.find((t) => t.id === req.params.ticket_id);
    if (!ticket) throw new HttpError(404, "Withdraw request not found");
    if (ticket.status === "Pending") {
      throw new HttpError(400, "Move request to processing before marking paid.");
    }
    if (ticket.status !== "Processing") {
      throw new HttpError(400, `Request already ${ticket.status.toLowerCase()}.`);
    }
    const payoutRef = String(req.body?.payout_reference ?? "").trim();
    if (payoutRef.length < 3) throw new HttpError(400, "Payout reference is required");
    const adminNote = typeof req.body?.admin_note === "string" ? req.body.admin_note.trim() : null;

    ticket.status = "Paid";
    ticket.paid_at = isoNow();
    ticket.paid_by = admin.phone_number;
    ticket.payout_reference = payoutRef;
    ticket.admin_note = adminNote || null;
    ticket.reviewed_at = ticket.paid_at;
    ticket.reviewed_by = admin.phone_number;

    const owner = findUserByPhone(ticket.phone_number);
    if (owner) {
      const pendingTx = owner.history.find(
        (h) => h.type === "Withdraw" && h.status === "Pending" && Math.abs(h.amount - ticket.amount) < 1e-6,
      );
      if (pendingTx) pendingTx.status = "Completed";
    }
    appendAuditEvent({
      event_type: "withdraw_paid",
      phone_number: ticket.phone_number,
      amount: ticket.amount,
      status: ticket.status,
      withdraw_ticket_id: ticket.id,
      bank: ticket.bank,
      account_number: ticket.account_number,
      account_holder: ticket.account_holder,
      actor_phone: admin.phone_number,
      note: `Payout reference: ${ticket.payout_reference}; admin note: ${ticket.admin_note ?? "-"}`,
    });
    res.json({ message: "Withdraw request marked as paid.", item: ticket, email_notified: false });
  }),
);

app.post(
  "/api/admin/withdraw-requests/:ticket_id/reject",
  handle((req, res) => {
    const admin = requireAdmin(req);
    const ticket = WITHDRAW_TICKETS.find((t) => t.id === req.params.ticket_id);
    if (!ticket) throw new HttpError(404, "Withdraw request not found");
    if (ticket.status !== "Pending" && ticket.status !== "Processing") {
      throw new HttpError(400, `Request already ${ticket.status.toLowerCase()}.`);
    }
    ticket.status = "Rejected";
    ticket.reviewed_at = isoNow();
    ticket.reviewed_by = admin.phone_number;

    const owner = findUserByPhone(ticket.phone_number);
    if (owner) {
      owner.wallet.main_balance = round2(owner.wallet.main_balance + ticket.amount);
      const pendingTx = owner.history.find(
        (h) => h.type === "Withdraw" && h.status === "Pending" && Math.abs(h.amount - ticket.amount) < 1e-6,
      );
      if (pendingTx) pendingTx.status = "Failed";
      recordTransaction(owner, "Deposit", ticket.amount, "Completed");
    }
    appendAuditEvent({
      event_type: "withdraw_rejected",
      phone_number: ticket.phone_number,
      amount: ticket.amount,
      status: ticket.status,
      withdraw_ticket_id: ticket.id,
      bank: ticket.bank,
      account_number: ticket.account_number,
      account_holder: ticket.account_holder,
      actor_phone: admin.phone_number,
      note: "Withdraw request rejected and funds refunded to wallet.",
    });
    res.json({ message: "Withdraw request rejected and refunded.", item: ticket });
  }),
);

// --- Game Routes ---
app.post(
  "/api/game/preview",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const stakeId = String(req.body?.stake_id ?? "");
    const cartellaNo = Number(req.body?.cartella_no);
    const roundId = typeof req.body?.round_id === "string" ? req.body.round_id : null;

    if (!Number.isInteger(cartellaNo) || cartellaNo < 1 || cartellaNo > CARTELLA_TOTAL) {
      throw new HttpError(400, "Invalid cartella number");
    }

    const stakeDef = findStakeDef(stakeId);
    const room = getOrCreateRoom(stakeDef.id);
    const roomState = buildRoomState(room, user.phone_number);
    const currentRoundId = roundIdForRoom(room);
    const nextRoundId = roundIdForRoom(room, room.round_number + 1);

    if (roundId && roundId !== currentRoundId && roundId !== nextRoundId) {
      throw new HttpError(409, "Round changed. Refresh and choose your cartella again.");
    }

    let queue = roomState.active_queue;
    if (roundId === currentRoundId) queue = "current";
    else if (roundId === nextRoundId) queue = "next";

    const currentClaim = userHasCurrentQueueClaim(room, user.phone_number, cartellaNo);
    if (
      queue === "current" &&
      roomState.phase === "selecting" &&
      roomState.countdown_seconds <= CURRENT_QUEUE_JOIN_CUTOFF_SECONDS &&
      !currentClaim
    ) {
      queue = "next";
    }
    if (queue === "next" && currentClaim) {
      queue = "current";
    }

    const { taken, held, heldUpdatedAt } = getQueueMaps(room, queue);
    const owner = taken.get(cartellaNo);
    if (owner && owner !== user.phone_number) {
      throw new HttpError(409, "This cartella is already taken");
    }
    const heldOwner = held.get(cartellaNo);
    if (heldOwner && heldOwner !== user.phone_number) {
      throw new HttpError(409, "This cartella is currently held by another player");
    }

    for (const [prevCard, prevOwner] of Array.from(held.entries())) {
      if (prevOwner === user.phone_number && prevCard !== cartellaNo) {
        held.delete(prevCard);
        heldUpdatedAt.delete(prevCard);
        dropQueueRoundLock(room, queue, user.phone_number, prevCard);
      }
    }

    held.set(cartellaNo, user.phone_number);
    heldUpdatedAt.set(cartellaNo, Date.now());
    setQueueRoundLock(
      room,
      queue,
      user.phone_number,
      cartellaNo,
      queue === "current" ? room.round_number : room.round_number + 1,
    );

    const previewRoomState = buildRoomState(room, user.phone_number);
    emitRoomChanged(room);
    res.json({
      stake: buildDynamicStakeOption(stakeDef, user.phone_number),
      card: createBingoCard(cartellaNo),
      room: previewRoomState,
      queue,
    });
  }),
);

app.post(
  "/api/game/join",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const stakeId = String(req.body?.stake_id ?? "");
    const cartellaNo = Number(req.body?.cartella_no);
    const roundId = typeof req.body?.round_id === "string" ? req.body.round_id : null;

    if (!Number.isInteger(cartellaNo) || cartellaNo < 1 || cartellaNo > CARTELLA_TOTAL) {
      throw new HttpError(400, "Invalid cartella number");
    }

    const stakeDef = findStakeDef(stakeId);
    const room = getOrCreateRoom(stakeDef.id);
    let roomState = buildRoomState(room, user.phone_number);
    const currentRoundId = roundIdForRoom(room);
    const nextRoundId = roundIdForRoom(room, room.round_number + 1);

    if (roundId && roundId !== currentRoundId && roundId !== nextRoundId) {
      throw new HttpError(409, "Round changed. Refresh and choose your cartella again.");
    }

    let queue = roomState.active_queue;
    if (roundId === currentRoundId) queue = "current";
    else if (roundId === nextRoundId) queue = "next";

    const currentClaim = userHasCurrentQueueClaim(room, user.phone_number, cartellaNo);
    if (
      queue === "current" &&
      roomState.phase === "selecting" &&
      roomState.countdown_seconds <= CURRENT_QUEUE_JOIN_CUTOFF_SECONDS &&
      !currentClaim
    ) {
      queue = "next";
    }
    if (queue === "next" && currentClaim) {
      queue = "current";
    }

    const { taken, held, heldUpdatedAt } = getQueueMaps(room, queue);
    const owner = taken.get(cartellaNo);
    if (owner && owner !== user.phone_number) {
      throw new HttpError(409, "This cartella is already taken");
    }
    const heldOwner = held.get(cartellaNo);
    if (heldOwner && heldOwner !== user.phone_number) {
      throw new HttpError(409, "This cartella is currently held by another player");
    }

    const userCardsInQueue = getUserCartellasFromMap(taken, user.phone_number);
    if (userCardsInQueue.includes(cartellaNo)) {
      roomState = buildRoomState(room, user.phone_number);
      const currentCards = roomState.my_cartellas.map((c) => createBingoCard(c));
      res.json({
        message: "You already own this cartella.",
        stake: buildDynamicStakeOption(stakeDef, user.phone_number),
        wallet: user.wallet,
        card: createBingoCard(cartellaNo),
        cards: currentCards,
        room: roomState,
        queue,
      });
      return;
    }

    if (userCardsInQueue.length >= MAX_CARDS_PER_USER) {
      throw new HttpError(400, `Maximum ${MAX_CARDS_PER_USER} cards per user in one game queue`);
    }

    const stakeAmount = round2(stakeDef.stake);
    if (user.wallet.main_balance < stakeAmount) {
      throw new HttpError(400, "Insufficient balance");
    }

    user.wallet.main_balance = round2(user.wallet.main_balance - stakeAmount);
    recordTransaction(user, "Bet", stakeAmount, "Completed", {
      game_code: "BINGO-01",
      round_id: queue === "current" ? currentRoundId : nextRoundId,
    });

    for (const [prevCard, prevOwner] of Array.from(held.entries())) {
      if (prevOwner === user.phone_number && prevCard !== cartellaNo) {
        held.delete(prevCard);
        heldUpdatedAt.delete(prevCard);
        dropQueueRoundLock(room, queue, user.phone_number, prevCard);
      }
    }

    taken.set(cartellaNo, user.phone_number);
    held.delete(cartellaNo);
    heldUpdatedAt.delete(cartellaNo);
    setQueueRoundLock(
      room,
      queue,
      user.phone_number,
      cartellaNo,
      queue === "current" ? room.round_number : room.round_number + 1,
    );
    room.marked_by_user_card.set(`${user.phone_number}:${cartellaNo}`, []);

    roomState = buildRoomState(room, user.phone_number);
    const currentCards = roomState.my_cartellas.map((c) => createBingoCard(c));
    emitRoomChanged(room);
    res.json({
      message: queue === "current" ? "Card purchased for current game." : "Card booked for next game.",
      stake: buildDynamicStakeOption(stakeDef, user.phone_number),
      wallet: user.wallet,
      card: createBingoCard(cartellaNo),
      cards: currentCards,
      room: roomState,
      queue,
    });
  }),
);

app.get(
  "/api/game/room-by-stake/:stake_id",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const room = getOrCreateRoom(String(req.params.stake_id ?? ""));
    refreshUserHolds(room, user.phone_number);
    const roomState = buildRoomState(room, user.phone_number);
    const cards = roomState.my_cartellas.map((c) => createBingoCard(c));
    res.json({
      room: roomState,
      card: cards[0] ?? null,
      cards,
    });
  }),
);

app.get(
  "/api/game/room/:room_id",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const room = getRoomById(String(req.params.room_id ?? ""));
    const roomState = buildRoomState(room, user.phone_number);
    const cards = roomState.my_cartellas.map((c) => createBingoCard(c));
    res.json({
      room: roomState,
      card: cards[0] ?? null,
      cards,
    });
  }),
);

app.get(
  "/api/game/stream/:room_id",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const room = getRoomById(String(req.params.room_id ?? ""));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let lastSignature = "";
    const pushSnapshot = () => {
      if (res.writableEnded || res.destroyed) return;
      const roomState = buildRoomState(room, user.phone_number);
      const signature = JSON.stringify({
        round_id: roomState.round_id,
        phase: roomState.phase,
        called: roomState.called_numbers.length,
        paid: roomState.paid_cartellas,
        held: roomState.held_cartellas,
        mine: roomState.my_cartellas,
        nextMine: roomState.next_my_cartellas,
        claimSec: roomState.claim_window_seconds,
        winners: roomState.winners.length,
        autoMark: roomState.auto_mark_called_numbers,
        marks: roomState.my_marked_numbers_by_card,
      });
      if (signature === lastSignature) return;
      lastSignature = signature;
      const cards = roomState.my_cartellas.map((c) => createBingoCard(c));
      const payload = {
        room: roomState,
        card: cards[0] ?? null,
        cards,
      };
      res.write(`event: room\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    pushSnapshot();

    const onRoomEvent = (changedRoom: { id: string }) => {
      if (changedRoom.id !== room.id) return;
      pushSnapshot();
    };
    ROOM_EVENT_LISTENERS.add(onRoomEvent);

    const pingTimer = setInterval(() => {
      if (res.writableEnded || res.destroyed) return;
      res.write(": ping\n\n");
    }, 15_000);
    pingTimer.unref?.();

    req.on("close", () => {
      clearInterval(pingTimer);
      ROOM_EVENT_LISTENERS.delete(onRoomEvent);
      if (!res.writableEnded) {
        res.end();
      }
    });
  }),
);

app.post(
  "/api/game/mark-number",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const roomId = String(req.body?.room_id ?? "");
    const number = Number(req.body?.number);
    if (typeof req.body?.marked !== "boolean") {
      throw new HttpError(400, "Invalid mark flag");
    }
    const marked = req.body.marked;
    const rawCartellaNo = req.body?.cartella_no;
    const reqCartellaNo = rawCartellaNo != null ? Number(rawCartellaNo) : null;

    if (!Number.isInteger(number) || number < 1 || number > 75) {
      throw new HttpError(400, "Invalid bingo number");
    }
    if (reqCartellaNo !== null && (!Number.isInteger(reqCartellaNo) || reqCartellaNo < 1 || reqCartellaNo > CARTELLA_TOTAL)) {
      throw new HttpError(400, "Invalid cartella number");
    }

    const room = getRoomById(roomId);
    const roomState = buildRoomState(room, user.phone_number);

    if (roomState.phase !== "playing") {
      throw new HttpError(400, "Game is not in playing phase");
    }

    const myCartella = reqCartellaNo ?? roomState.my_cartella;
    if (myCartella === null) {
      throw new HttpError(400, "Join a cartella before marking numbers");
    }
    if (!roomState.my_cartellas.includes(myCartella)) {
      throw new HttpError(400, "You do not own this card");
    }
    if (!roomState.called_numbers.includes(number)) {
      throw new HttpError(400, "This number has not been called yet");
    }
    if (!cardNumbersSet(myCartella).has(number)) {
      throw new HttpError(400, "This number is not on your card");
    }

    const marks = new Set(getUserMarkedNumbers(room, user.phone_number, myCartella));
    if (marked) marks.add(number);
    else marks.delete(number);
    room.marked_by_user_card.set(`${user.phone_number}:${myCartella}`, Array.from(marks).sort((a, b) => a - b));

    const updatedState = buildRoomState(room, user.phone_number);
    emitRoomChanged(room);
    res.json({
      message: "Mark updated",
      room: updatedState,
    });
  }),
);

app.post(
  "/api/game/auto-mark",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const roomId = String(req.body?.room_id ?? "");
    const enabled = Boolean(req.body?.enabled);

    const room = getRoomById(roomId);
    const roomState = buildRoomState(room, user.phone_number);
    const hasPresence =
      roomState.my_cartellas.length > 0 ||
      roomState.next_my_cartellas.length > 0 ||
      roomState.my_held_cartella !== null;
    if (!hasPresence) {
      throw new HttpError(400, "Join or hold a cartella before changing auto-mark preference");
    }
    room.user_auto_mark_enabled.set(user.phone_number, enabled);
    const updatedState = buildRoomState(room, user.phone_number);
    emitRoomChanged(room);
    res.json({
      message: enabled ? "Auto-mark enabled" : "Auto-mark disabled",
      room: updatedState,
    });
  }),
);

app.post(
  "/api/game/claim-bingo",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    const roomId = String(req.body?.room_id ?? "");
    const rawCartellaNo = req.body?.cartella_no;
    const reqCartellaNo = rawCartellaNo != null ? Number(rawCartellaNo) : null;

    if (reqCartellaNo !== null && (!Number.isInteger(reqCartellaNo) || reqCartellaNo < 1 || reqCartellaNo > CARTELLA_TOTAL)) {
      throw new HttpError(400, "Invalid cartella number");
    }

    const room = getRoomById(roomId);
    let roomState = buildRoomState(room, user.phone_number);

    if (roomState.phase === "selecting") {
      throw new HttpError(400, "Game has not started yet");
    }

    if (roomState.phase === "finished") {
      const winner = roomState.winners.length
        ? roomState.winners.map((w) => `${w.user_name} (#${w.cartella_no})`).join(", ")
        : roomState.winner_name || "Unknown";
      res.json({
        message: `Game already finished. Winner: ${winner}`,
        wallet: user.wallet,
        room: roomState,
      });
      return;
    }

    const myCartella = reqCartellaNo ?? roomState.my_cartella;
    if (myCartella === null) {
      throw new HttpError(400, "Join a cartella before claiming bingo");
    }
    if (!roomState.my_cartellas.includes(myCartella)) {
      throw new HttpError(400, "You do not own this card");
    }

    const calledForClaim =
      room.claim_window_reference_ms !== null
        ? computeCalledNumbers(room, room.claim_window_reference_ms)
        : roomState.called_numbers;
    const marksForCard = roomState.my_marked_numbers_by_card[String(myCartella)] ?? [];
    if (!hasBingoForMarks(myCartella, calledForClaim, marksForCard)) {
      throw new HttpError(400, "No completed bingo line yet");
    }

    const nowMs = Date.now();
    if (room.claim_window_ends_at_ms === null) {
      room.claim_window_ends_at_ms = nowMs + CLAIM_GRACE_MS;
      room.claim_window_reference_ms = nowMs;
    }

    const exists = room.pending_claims.some(
      (c) => c.phone_number === user.phone_number && c.cartella_no === myCartella,
    );
    if (!exists) {
      room.pending_claims.push({
        phone_number: user.phone_number,
        cartella_no: myCartella,
        claimed_at_ms: nowMs,
      });
    }

    roomState = buildRoomState(room, user.phone_number);
    emitRoomChanged(room);
    res.json({
      message: "Bingo claim accepted! Verifying any simultaneous claims...",
      wallet: user.wallet,
      room: roomState,
    });
  }),
);

// --- Casino Originals API (Server-Authoritative RNG + Idempotency + Provably Fair) ---
app.get(
  "/api/casino/games",
  handle((req, res) => {
    getSessionUser(req.headers.authorization);
    res.json({ items: CASINO_CATALOG });
  }),
);

app.get(
  "/api/casino/history",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json({ items: getCasinoHistory(user.phone_number) });
  }),
);

app.post(
  "/api/casino/slots/spin",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playSlotsSpin(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/slots/gamble",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playSlotsGamble(user, req.body ?? {}));
  }),
);

app.get(
  "/api/casino/juicy/state",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(getJuicyState(user));
  }),
);

app.post(
  "/api/casino/juicy/spin",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playJuicySpin(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/juicy/freespin",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playJuicyFreeSpin(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/juicy/respin",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playJuicyRespin(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/crash/bet",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(startCrashBet(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/crash/cashout",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(cashoutCrashRound(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/roulette/spin",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playRouletteSpin(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/mines/start",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(startMinesRound(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/mines/reveal",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(revealMinesTile(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/mines/cashout",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(cashoutMinesRound(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/dice/roll",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playDiceRoll(user, req.body ?? {}));
  }),
);

app.post(
  "/api/casino/plinko/drop",
  handle((req, res) => {
    const user = getSessionUser(req.headers.authorization);
    res.json(playPlinkoDrop(user, req.body ?? {}));
  }),
);

app.use("/api/casino", (_req, res) => {
  res.status(404).json({ detail: "Casino endpoint not found." });
});
app.use("/api", (_req, res) => {
  res.status(404).json({ detail: "API endpoint not found." });
});

// Express JSON error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ detail: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[api error]", err);
  res.status(500).json({ detail: message });
});

// Background 1-second room ticker
const ticker = setInterval(() => {
  for (const room of ROOMS.values()) {
    try {
      advanceRoomIfNeeded(room);
    } catch (err) {
      console.error(`[room ticker error] ${room.id}`, err);
    }
  }
}, 1000);
ticker.unref?.();

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProd || !fs.existsSync(FRONTEND_DIST_DIR)) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      root: FRONTEND_DIR,
      configFile: path.resolve(FRONTEND_DIR, "vite.config.ts"),
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.use((_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST_DIR, "index.html"));
    });
  }

  const httpServer = app.listen(PORT, HOST, () => {
    console.log(`40bingo server listening on http://${HOST}:${PORT}`);
  });

  httpServer.on("error", (err) => {
    console.error("[server listen error]", err);
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(ticker);
    httpServer.close(() => {
      void (viteServer ? viteServer.close() : Promise.resolve()).finally(() => {
        process.exit(0);
      });
    });
    setTimeout(() => process.exit(0), 1500).unref?.();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

void startServer();
