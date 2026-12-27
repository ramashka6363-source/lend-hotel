import { createHash, randomBytes } from "node:crypto";

import { jsonError } from "./http";

export type RateLimitRule = {
  scope: string;
  /** Максимум запросов с одного IP за окно. */
  limit: number;
  windowMs: number;
  /** Общий предохранитель на процесс, чтобы ограничить нагрузку на Apps Script. */
  globalLimit: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
  limit: number;
  remaining: number;
  resetAtSeconds: number;
};

type ScopeState = {
  byClient: Map<string, number[]>;
  global: number[];
  lastSweep: number;
};

type RateLimitStore = {
  salt: string;
  scopes: Map<string, ScopeState>;
};

type GlobalWithRateLimit = typeof globalThis & {
  __lendHotelRateLimit?: RateLimitStore;
};

function getStore(): RateLimitStore {
  const globalStore = globalThis as GlobalWithRateLimit;
  if (!globalStore.__lendHotelRateLimit) {
    globalStore.__lendHotelRateLimit = {
      salt: randomBytes(16).toString("hex"),
      scopes: new Map(),
    };
  }
  return globalStore.__lendHotelRateLimit;
}

function getClientFingerprint(request: Request, salt: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const forwardedIp = forwarded?.split(",")[0]?.trim();
  const address = forwardedIp || request.headers.get("x-real-ip")?.trim() || "unknown";

  return createHash("sha256").update(`${salt}:${address}`).digest("hex");
}

function prune(timestamps: number[], cutoff: number): void {
  while (timestamps.length > 0 && timestamps[0] <= cutoff) {
    timestamps.shift();
  }
}

/**
 * Простое скользящее окно в памяти процесса. Защищает от всплесков запросов
 * с одного IP и от перегрузки Apps Script. Не заменяет распределённый лимитер
 * при нескольких экземплярах приложения.
 */
export function enforceRateLimit(request: Request, rule: RateLimitRule): RateLimitResult {
  const now = Date.now();
  const cutoff = now - rule.windowMs;
  const store = getStore();

  let state = store.scopes.get(rule.scope);
  if (!state) {
    state = { byClient: new Map(), global: [], lastSweep: now };
    store.scopes.set(rule.scope, state);
  }

  if (now - state.lastSweep > rule.windowMs) {
    state.lastSweep = now;
    prune(state.global, cutoff);
    for (const [key, timestamps] of state.byClient) {
      prune(timestamps, cutoff);
      if (timestamps.length === 0) {
        state.byClient.delete(key);
      }
    }
  }

  const key = getClientFingerprint(request, store.salt);
  const clientTimestamps = state.byClient.get(key) ?? [];
  prune(clientTimestamps, cutoff);
  prune(state.global, cutoff);

  let retryAfterMs = 0;
  if (clientTimestamps.length >= rule.limit) {
    retryAfterMs = clientTimestamps[0] + rule.windowMs - now;
  } else if (state.global.length >= rule.globalLimit) {
    retryAfterMs = state.global[0] + rule.windowMs - now;
  }

  if (retryAfterMs > 0) {
    state.byClient.set(key, clientTimestamps);
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
      limit: rule.limit,
      remaining: 0,
      resetAtSeconds: Math.ceil((now + retryAfterMs) / 1000),
    };
  }

  clientTimestamps.push(now);
  state.global.push(now);
  state.byClient.set(key, clientTimestamps);

  return {
    allowed: true,
    retryAfterSeconds: 0,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - clientTimestamps.length),
    resetAtSeconds: Math.ceil((now + rule.windowMs) / 1000),
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetAtSeconds),
  };

  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }

  return headers;
}

export function withRateLimitHeaders(response: Response, result: RateLimitResult): Response {
  for (const [name, value] of Object.entries(rateLimitHeaders(result))) {
    response.headers.set(name, value);
  }
  return response;
}

export function rateLimitExceededResponse(result: RateLimitResult): Response {
  return jsonError(
    429,
    {
      code: "RATE_LIMITED",
      message: "Слишком много запросов. Подождите немного и попробуйте снова.",
    },
    rateLimitHeaders(result),
  );
}
