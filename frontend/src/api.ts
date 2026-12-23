import type {
  AuthResponse,
  BetHistoryRecord,
  CasinoGame,
  CasinoLaunchResponse,
  CasinoPlayResponse,
  DashboardResponse,
  DepositMethod,
  DepositedRecord,
  JoinStakeResponse,
  PreviewCardResponse,
  RoomSyncResponse,
  TransactionRecord,
  UserProfile,
  Wallet,
  WinNotification,
  WithdrawTicket,
} from "./types";

type RuntimeConfig = {
  API_BASE?: string;
};

const runtimeApiBase = (window as Window & { __RUNTIME_CONFIG__?: RuntimeConfig }).__RUNTIME_CONFIG__?.API_BASE?.trim();
const normalizedRuntimeApiBase = runtimeApiBase ? runtimeApiBase.replace(/\/+$/, "") : "";

const envApiBase = (import.meta.env.VITE_API_BASE as string | undefined)?.trim();
const normalizedEnvApiBase = envApiBase ? envApiBase.replace(/\/+$/, "") : "";

const inferApiBase = () => {
  const { protocol, hostname, port } = window.location;
  if (port === "5188") {
    return `${protocol}//${hostname}:8012`;
  }
  return "";
};

const isSameOriginFullStackHost = (() => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.endsWith(".run.app")
  );
})();

const API_BASE = isSameOriginFullStackHost
  ? ""
  : normalizedRuntimeApiBase || normalizedEnvApiBase || inferApiBase();
const TOKEN_KEY = "40bingo_token";
const LEGACY_TOKEN_KEY = "ethio_bingo_token";
const REQUEST_TIMEOUT_MS = 12000;
const AUTH_REQUEST_TIMEOUT_MS = 45000;
const READ_REQUEST_TIMEOUT_MS = 15000;
const DASHBOARD_REQUEST_TIMEOUT_MS = 30000;
const GAME_READ_REQUEST_TIMEOUT_MS = 15000;
const GAME_WRITE_REQUEST_TIMEOUT_MS = 25000;
const GAME_JOIN_REQUEST_TIMEOUT_MS = 25000;
const GAME_CLAIM_REQUEST_TIMEOUT_MS = 45000;
const TRANSPORT_RETRY_LIMIT = 1;
const DASHBOARD_TRANSPORT_RETRY_LIMIT = 2;
const CLAIM_TRANSPORT_RETRY_LIMIT = 1;
const AUTH_RECOVERY_TIMEOUT_MS = 7000;
const AUTH_RECOVERY_RETRY_LIMIT = 1;
const AUTH_SESSION_PROBE_PATH = "/api/auth/me";
const AUTH_ENDPOINT_PREFIXES = ["/api/auth/login", "/api/auth/signup", "/api/auth/telegram", "/api/auth/logout"];

export class ApiRequestError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.detail = detail;
  }
}

export function isApiRequestError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError;
}

function readStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function removeStorageItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

const tokenFromStorage =
  readStorageItem(TOKEN_KEY) ?? readStorageItem(LEGACY_TOKEN_KEY) ?? "";
if (tokenFromStorage && !readStorageItem(TOKEN_KEY)) {
  writeStorageItem(TOKEN_KEY, tokenFromStorage);
  removeStorageItem(LEGACY_TOKEN_KEY);
}
let authToken = tokenFromStorage;
let authRecoveryPromise: Promise<boolean> | null = null;
let authExpiredTokenNotified = "";

export function getAuthToken() {
  return authToken;
}

export function setAuthToken(token: string | null) {
  authToken = token ?? "";
  if (authToken) {
    authExpiredTokenNotified = "";
    writeStorageItem(TOKEN_KEY, authToken);
    removeStorageItem(LEGACY_TOKEN_KEY);
  } else {
    removeStorageItem(TOKEN_KEY);
    removeStorageItem(LEGACY_TOKEN_KEY);
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

const normalizePath = (path: string) => {
  const queryIndex = path.indexOf("?");
  return queryIndex >= 0 ? path.slice(0, queryIndex) : path;
};

const isAuthEndpointPath = (path: string) => {
  const normalized = normalizePath(path);
  return normalized === AUTH_SESSION_PROBE_PATH || AUTH_ENDPOINT_PREFIXES.some((prefix) => normalized.startsWith(prefix));
};

const isGameEndpointPath = (path: string) => normalizePath(path).startsWith("/api/game/");
const isGameJoinEndpointPath = (path: string) => normalizePath(path) === "/api/game/join";
const isGameClaimEndpointPath = (path: string) => normalizePath(path) === "/api/game/claim-bingo";
const isDashboardEndpointPath = (path: string) => normalizePath(path) === "/api/dashboard";

const normalizeMethod = (method?: string) => (method ?? "GET").toUpperCase();

const isRetrySafeMethod = (method?: string) => {
  const normalized = normalizeMethod(method);
  return normalized === "GET" || normalized === "HEAD";
};

const getRequestTimeoutForPath = (path: string, method?: string) => {
  if (isAuthEndpointPath(path)) return AUTH_REQUEST_TIMEOUT_MS;
  if (isGameClaimEndpointPath(path)) return GAME_CLAIM_REQUEST_TIMEOUT_MS;
  if (isGameJoinEndpointPath(path)) return GAME_JOIN_REQUEST_TIMEOUT_MS;
  if (!isRetrySafeMethod(method)) {
    if (isGameEndpointPath(path)) return GAME_WRITE_REQUEST_TIMEOUT_MS;
    return REQUEST_TIMEOUT_MS;
  }
  if (isDashboardEndpointPath(path)) return DASHBOARD_REQUEST_TIMEOUT_MS;
  if (isGameEndpointPath(path)) return GAME_READ_REQUEST_TIMEOUT_MS;
  return READ_REQUEST_TIMEOUT_MS;
};

const getTransportRetryLimitForPath = (path: string) => {
  if (isGameClaimEndpointPath(path)) return CLAIM_TRANSPORT_RETRY_LIMIT;
  if (isDashboardEndpointPath(path)) return DASHBOARD_TRANSPORT_RETRY_LIMIT;
  return TRANSPORT_RETRY_LIMIT;
};

const notifyAuthExpired = () => {
  if (!authToken) return;
  if (authExpiredTokenNotified === authToken) return;
  authExpiredTokenNotified = authToken;
  clearAuthToken();
  window.dispatchEvent(new CustomEvent("auth:expired"));
};

async function performFetch(
  path: string,
  options: RequestInit | undefined,
  headers: Record<string, string>,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: options?.credentials ?? "same-origin",
      cache: options?.cache ?? "no-store",
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        API_BASE || isAuthEndpointPath(path)
          ? "Server is taking too long to respond (it may be waking up). Please try again in a moment."
          : "Request timed out. Check your connection.",
      );
    }
    if (err instanceof TypeError || (err instanceof Error && /failed to fetch|networkerror|load failed/i.test(err.message))) {
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      throw new Error(
        offline
          ? "You're offline. Check your connection and try again."
          : "Network error. Unable to reach the server. Check your connection and try again.",
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

let warmUpAttempted = false;
export function warmUpBackend(): void {
  if (warmUpAttempted || typeof window === "undefined" || !API_BASE) return;
  warmUpAttempted = true;
  // Simple GET with no custom headers avoids a CORS preflight and wakes sleeping hosts (e.g., Render).
  void fetch(`${API_BASE}/api/health`, {
    method: "GET",
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
  }).catch(() => undefined);
}
warmUpBackend();

async function probeAuthSessionRecovery(): Promise<boolean> {
  if (!authToken) return false;
  if (authRecoveryPromise) return authRecoveryPromise;
  const tokenAtStart = authToken;
  authRecoveryPromise = (async () => {
    const probeHeaders: Record<string, string> = {
      Authorization: `Bearer ${tokenAtStart}`,
    };
    try {
      const response = await performFetch(
        AUTH_SESSION_PROBE_PATH,
        {
          method: "GET",
          cache: "no-store",
        },
        probeHeaders,
        AUTH_RECOVERY_TIMEOUT_MS,
      );
      if (authToken !== tokenAtStart) {
        return Boolean(authToken);
      }
      return response.ok;
    } catch {
      return false;
    }
  })().finally(() => {
    authRecoveryPromise = null;
  });
  return authRecoveryPromise;
}

async function request<T>(
  path: string,
  options?: RequestInit,
  authRetryAttempt: number = 0,
  transportRetryAttempt: number = 0,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await performFetch(path, options, headers, getRequestTimeoutForPath(path, options?.method));
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : "";
    const retryableMethod = isRetrySafeMethod(options?.method) || isGameClaimEndpointPath(path);
    const canRetryTransport =
      transportRetryAttempt < getTransportRetryLimitForPath(path) &&
      retryableMethod &&
      (message.includes("timed out") || message.includes("network error") || message.includes("offline"));
    if (canRetryTransport) {
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      return request<T>(path, options, authRetryAttempt, transportRetryAttempt + 1);
    }
    throw err;
  }

  if (!response.ok) {
    if (
      (response.status === 502 || response.status === 503 || response.status === 504) &&
      isRetrySafeMethod(options?.method) &&
      transportRetryAttempt < getTransportRetryLimitForPath(path)
    ) {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      return request<T>(path, options, authRetryAttempt, transportRetryAttempt + 1);
    }
    if (response.status === 401) {
      const canRecoverSession =
        authRetryAttempt < AUTH_RECOVERY_RETRY_LIMIT && !isAuthEndpointPath(path) && Boolean(authToken);
      if (canRecoverSession) {
        const recovered = await probeAuthSessionRecovery();
        if (recovered) {
          return request<T>(path, options, authRetryAttempt + 1, transportRetryAttempt);
        }
      }
      notifyAuthExpired();
    }
    const errorBody = (await response.json().catch(() => ({}))) as { detail?: unknown; error?: unknown };
    let detail =
      response.status === 502 || response.status === 503 || response.status === 504
        ? "Server is warming up. Please try again in a moment."
        : "Request failed";
    if (typeof errorBody.detail === "string") {
      detail = errorBody.detail;
    } else if (typeof errorBody.error === "string") {
      detail = errorBody.error;
    } else if (Array.isArray(errorBody.detail) && errorBody.detail.length > 0) {
      const first = errorBody.detail[0] as { loc?: Array<string | number>; msg?: string };
      const errPath =
        Array.isArray(first?.loc) && first.loc.length
          ? first.loc.filter((part) => part !== "body").join(".")
          : "";
      if (typeof first?.msg === "string") {
        detail = errPath ? `${errPath}: ${first.msg}` : first.msg;
      }
    }
    throw new ApiRequestError(detail, response.status, errorBody?.detail ?? null);
  }

  return response.json() as Promise<T>;
}

export function signup(payload: { user_name: string; phone_number: string; password: string }) {
  return request<AuthResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: { phone_number: string; password: string }) {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginWithTelegram(payload: { init_data: string; phone_number?: string; password?: string }) {
  return request<AuthResponse>("/api/auth/telegram", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout() {
  return request<{ message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export function fetchMe() {
  return request<{ user: UserProfile; wallet: Wallet }>("/api/auth/me");
}

export function fetchDashboard() {
  return request<DashboardResponse>("/api/dashboard");
}

export function fetchHistory() {
  return request<{ items: TransactionRecord[] }>("/api/wallet/history");
}

export function fetchBetHistory() {
  return request<{ items: BetHistoryRecord[] }>("/api/game/bet-history");
}

export function fetchCasinoGames() {
  return request<{ items: CasinoGame[] }>("/api/casino/games");
}

export function playCasinoGame(payload: { game_id: string; stake: number }) {
  return request<CasinoPlayResponse>("/api/casino/play", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function launchCasinoGame(payload: {
  game_id: string;
  device?: "mobile" | "desktop" | "auto";
  locale?: string;
  return_url?: string;
}) {
  return request<CasinoLaunchResponse>("/api/casino/launch", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitDeposit(payload: {
  method: "telebirr" | "cbebirr";
  amount: number;
  transaction_number: string;
  receipt_message?: string;
}) {
  return request<{ message: string; wallet: Wallet }>("/api/wallet/deposit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitTransfer(payload: { phone_number: string; amount: number; otp: string }) {
  return request<{ message: string; wallet: Wallet }>("/api/wallet/transfer", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitWithdraw(payload: {
  bank: string;
  account_number: string;
  account_holder: string;
  amount: number;
}) {
  return request<{ message: string; wallet: Wallet; request_id: string }>("/api/wallet/withdraw", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchAdminDepositMethods() {
  return request<{ items: DepositMethod[] }>("/api/admin/deposit-methods");
}

export function updateAdminDepositMethod(
  methodCode: "telebirr" | "cbebirr",
  payload: { transfer_accounts: Array<{ phone_number: string; owner_name: string }> },
) {
  return request<{ message: string; method: DepositMethod; deposit_methods: DepositMethod[] }>(
    `/api/admin/deposit-methods/${methodCode}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

export function fetchAdminWithdrawRequests() {
  return request<{ items: WithdrawTicket[] }>("/api/admin/withdraw-requests");
}

export function fetchAdminDepositedRecords() {
  return request<{ items: DepositedRecord[] }>("/api/admin/deposited-records");
}

export function clearAdminDepositedRecords(payload: { confirm: boolean; day?: string | null }) {
  return request<{ message: string; deleted: number }>("/api/admin/deposited-records/clear", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function approveAdminWithdrawRequest(ticketId: string) {
  return request<{ message: string; item: WithdrawTicket }>(`/api/admin/withdraw-requests/${ticketId}/approve`, {
    method: "POST",
  });
}

export function markPaidAdminWithdrawRequest(
  ticketId: string,
  payload: { payout_reference: string; admin_note?: string },
) {
  return request<{ message: string; item: WithdrawTicket }>(`/api/admin/withdraw-requests/${ticketId}/mark-paid`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function rejectAdminWithdrawRequest(ticketId: string) {
  return request<{ message: string; item: WithdrawTicket }>(`/api/admin/withdraw-requests/${ticketId}/reject`, {
    method: "POST",
  });
}

export function previewCard(stakeId: string, cartellaNo: number, roundId?: string) {
  return request<PreviewCardResponse>("/api/game/preview", {
    method: "POST",
    body: JSON.stringify({ stake_id: stakeId, cartella_no: cartellaNo, round_id: roundId ?? null }),
  });
}

export function joinStake(stakeId: string, cartellaNo: number, roundId?: string) {
  return request<JoinStakeResponse>("/api/game/join", {
    method: "POST",
    body: JSON.stringify({ stake_id: stakeId, cartella_no: cartellaNo, round_id: roundId ?? null }),
  });
}

export function fetchStakeRoom(stakeId: string) {
  return request<RoomSyncResponse>(`/api/game/room-by-stake/${stakeId}`);
}
export function syncRoom(roomId: string) {
  return request<RoomSyncResponse>(`/api/game/room/${roomId}`);
}

export function markNumber(roomId: string, number: number, marked: boolean) {
  return request<{ message: string; room: RoomSyncResponse["room"] }>("/api/game/mark-number", {
    method: "POST",
    body: JSON.stringify({ room_id: roomId, number, marked }),
  });
}

export function markNumberForCard(roomId: string, number: number, marked: boolean, cartellaNo: number) {
  return request<{ message: string; room: RoomSyncResponse["room"] }>("/api/game/mark-number", {
    method: "POST",
    body: JSON.stringify({ room_id: roomId, number, marked, cartella_no: cartellaNo }),
  });
}

export function setAutoMarkPreference(roomId: string, enabled: boolean) {
  return request<{ message: string; room: RoomSyncResponse["room"] }>("/api/game/auto-mark", {
    method: "POST",
    body: JSON.stringify({ room_id: roomId, enabled }),
  });
}

export function claimBingo(roomId: string, cartellaNo?: number) {
  return request<{ message: string; room: RoomSyncResponse["room"]; wallet?: Wallet }>("/api/game/claim-bingo", {
    method: "POST",
    body: JSON.stringify({ room_id: roomId, cartella_no: cartellaNo }),
  });
}

export function ackWinNotifications(ids: string[]) {
  return request<{ win_notifications: WinNotification[] }>("/api/notifications/ack", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

export function subscribeToRoomStream(
  roomId: string,
  onSync: (payload: RoomSyncResponse) => void,
  onStatus?: (connected: boolean) => void,
): () => void {
  let closed = false;
  let controller: AbortController | null = null;
  let reconnectTimer: number | null = null;
  let backoffMs = 1000;

  const scheduleReconnect = () => {
    if (closed) return;
    onStatus?.(false);
    const delay = backoffMs;
    backoffMs = Math.min(backoffMs * 2, 8000);
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void connect();
    }, delay);
  };

  const connect = async () => {
    if (closed || !authToken || !roomId) return;
    controller = new AbortController();
    try {
      const response = await fetch(`${API_BASE}/api/game/stream/${encodeURIComponent(roomId)}`, {
        method: "GET",
        headers: {
          Accept: "text/event-stream",
          Authorization: `Bearer ${authToken}`,
        },
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status === 401) {
        onStatus?.(false);
        notifyAuthExpired();
        return;
      }

      if (!response.ok || !response.body) {
        scheduleReconnect();
        return;
      }

      backoffMs = 1000;
      onStatus?.(true);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        let boundaryIndex = buffer.indexOf("\n\n");
        while (boundaryIndex !== -1) {
          const rawEvent = buffer.slice(0, boundaryIndex);
          buffer = buffer.slice(boundaryIndex + 2);
          boundaryIndex = buffer.indexOf("\n\n");

          if (!rawEvent.trim()) continue;
          let eventType = "message";
          const dataLines: string[] = [];
          for (const line of rawEvent.split("\n")) {
            if (line.startsWith(":")) continue;
            if (line.startsWith("event:")) {
              eventType = line.slice("event:".length).trim();
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice("data:".length).trimStart());
            }
          }
          if (dataLines.length > 0 && (eventType === "room" || eventType === "message")) {
            try {
              const parsed = JSON.parse(dataLines.join("\n")) as RoomSyncResponse;
              if (parsed?.room) {
                onSync(parsed);
              }
            } catch {
              // ignore malformed chunk
            }
          }
        }
      }

      if (!closed) {
        scheduleReconnect();
      }
    } catch (err) {
      if (closed || (err instanceof DOMException && err.name === "AbortError")) return;
      scheduleReconnect();
    }
  };

  void connect();

  return () => {
    closed = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    controller?.abort();
    controller = null;
    onStatus?.(false);
  };
}


