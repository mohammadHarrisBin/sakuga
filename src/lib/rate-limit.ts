import crypto from "node:crypto";
import { getDb } from "./db";

export type RateLimitRule = { limit: number; windowSeconds: number };

/** Limits for the public forms. Tune them here; every caller uses the same keys. */
export const RATE_LIMITS = {
  login: { limit: 10, windowSeconds: 10 * 60 },
  loginIp: { limit: 40, windowSeconds: 10 * 60 },
  signup: { limit: 5, windowSeconds: 60 * 60 },
  report: { limit: 5, windowSeconds: 10 * 60 },
  takedown: { limit: 3, windowSeconds: 60 * 60 },
  passwordReset: { limit: 5, windowSeconds: 15 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitState = { count: number; resetAt: number };

export type RateLimitDecision = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

/**
 * Pure fixed-window step. Counts one hit when allowed, or keeps the exhausted
 * window and reports how long the caller must wait.
 */
export function nextRateLimitState(
  previous: RateLimitState | undefined,
  limit: number,
  windowMs: number,
  nowMs: number,
): { state: RateLimitState; decision: RateLimitDecision } {
  const safeLimit = Math.max(1, Math.floor(limit));
  const active = previous && previous.resetAt > nowMs ? previous : { count: 0, resetAt: nowMs + windowMs };
  if (active.count >= safeLimit) {
    return {
      state: active,
      decision: {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((active.resetAt - nowMs) / 1000)),
        resetAt: active.resetAt,
      },
    };
  }
  const state = { count: active.count + 1, resetAt: active.resetAt };
  return {
    state,
    decision: {
      allowed: true,
      remaining: Math.max(0, safeLimit - state.count),
      retryAfterSeconds: 0,
      resetAt: state.resetAt,
    },
  };
}

type HeaderReader = { get(name: string): string | null };

/** Best-effort client IP from proxy headers. Caddy/Nginx overwrite X-Forwarded-For for you. */
export function clientIpFromHeaders(headersToRead: HeaderReader): string {
  for (const name of ["x-forwarded-for", "x-real-ip", "cf-connecting-ip"]) {
    const raw = headersToRead.get(name);
    if (!raw) continue;
    const first = raw.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "unknown";
}

export function rateLimitKey(scope: string, ...parts: string[]): string {
  const hash = crypto.createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 32);
  return `${scope}:${hash}`;
}

export function formatRetryAfter(seconds: number): string {
  const safe = Math.max(1, Math.ceil(seconds));
  if (safe < 60) return `${safe} second${safe === 1 ? "" : "s"}`;
  const minutes = Math.ceil(safe / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export function rateLimitMessage(kind: "login" | "signup" | "report" | "takedown" | "passwordReset", retryAfterSeconds: number): string {
  const subject =
    kind === "login"
      ? "login attempts"
      : kind === "signup"
        ? "sign-up attempts"
        : kind === "report"
          ? "reports"
          : kind === "passwordReset"
            ? "password reset requests"
            : "takedown requests";
  return `Too many ${subject}. Try again in ${formatRetryAfter(retryAfterSeconds)}.`;
}

/** Fixed-window limiter stored in SQLite so limits survive restarts on a single server. */
export function consumeRateLimit(key: string, rule: RateLimitRule, nowMs = Date.now()): RateLimitDecision {
  const db = getDb();
  const windowMs = rule.windowSeconds * 1000;
  return db.transaction(() => {
    const row = db.prepare("SELECT count, reset_at AS resetAt FROM rate_limits WHERE key = ?").get(key) as
      | RateLimitState
      | undefined;
    const { state, decision } = nextRateLimitState(row, rule.limit, windowMs, nowMs);
    db.prepare(
      "INSERT INTO rate_limits (key, count, reset_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET count = excluded.count, reset_at = excluded.reset_at",
    ).run(key, state.count, state.resetAt);
    db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").run(nowMs);
    return decision;
  })();
}
