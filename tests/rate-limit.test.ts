import { describe, expect, it } from "vitest";
import {
  clientIpFromHeaders,
  formatRetryAfter,
  nextRateLimitState,
  rateLimitKey,
  rateLimitMessage,
} from "@/lib/rate-limit";

describe("fixed-window rate limiter", () => {
  const windowMs = 60_000;

  it("counts hits until the limit and then blocks", () => {
    const first = nextRateLimitState(undefined, 2, windowMs, 1_000);
    expect(first.decision).toMatchObject({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(first.state).toEqual({ count: 1, resetAt: 61_000 });

    const second = nextRateLimitState(first.state, 2, windowMs, 2_000);
    expect(second.decision).toMatchObject({ allowed: true, remaining: 0 });
    expect(second.state.count).toBe(2);

    const third = nextRateLimitState(second.state, 2, windowMs, 3_000);
    expect(third.decision.allowed).toBe(false);
    expect(third.decision.remaining).toBe(0);
    expect(third.decision.retryAfterSeconds).toBe(58);
    expect(third.state).toEqual(second.state);
  });

  it("rounds retry time up to whole seconds", () => {
    const blocked = nextRateLimitState({ count: 3, resetAt: 1_500 }, 3, windowMs, 400);
    expect(blocked.decision.allowed).toBe(false);
    expect(blocked.decision.retryAfterSeconds).toBe(2);
  });

  it("starts a fresh window after resetAt", () => {
    const expired = nextRateLimitState({ count: 10, resetAt: 5_000 }, 2, windowMs, 5_000);
    expect(expired.decision.allowed).toBe(true);
    expect(expired.state).toEqual({ count: 1, resetAt: 65_000 });
  });

  it("treats limits below one as one", () => {
    const first = nextRateLimitState(undefined, 0, windowMs, 100);
    expect(first.decision.allowed).toBe(true);
    const second = nextRateLimitState(first.state, 0, windowMs, 200);
    expect(second.decision.allowed).toBe(false);
  });
});

describe("rate limit helpers", () => {
  it("reads the first forwarded IP or falls back", () => {
    const reader = (values: Record<string, string>) => ({ get: (name: string) => values[name.toLowerCase()] ?? null });
    expect(clientIpFromHeaders(reader({ "x-forwarded-for": "203.0.113.9, 10.0.0.2" }))).toBe("203.0.113.9");
    expect(clientIpFromHeaders(reader({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIpFromHeaders(reader({ "cf-connecting-ip": "192.0.2.7" }))).toBe("192.0.2.7");
    expect(clientIpFromHeaders(reader({}))).toBe("unknown");
  });

  it("hashes keys and keeps scopes separate", () => {
    const a = rateLimitKey("login", "203.0.113.9", "fan@example.com");
    const b = rateLimitKey("login", "203.0.113.9", "fan@example.com");
    const c = rateLimitKey("login", "203.0.113.10", "fan@example.com");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith("login:")).toBe(true);
    expect(a).not.toContain("fan@example.com");
  });

  it("formats wait times and messages", () => {
    expect(formatRetryAfter(1)).toBe("1 second");
    expect(formatRetryAfter(45)).toBe("45 seconds");
    expect(formatRetryAfter(60)).toBe("1 minute");
    expect(formatRetryAfter(61)).toBe("2 minutes");
    expect(rateLimitMessage("login", 600)).toBe("Too many login attempts. Try again in 10 minutes.");
    expect(rateLimitMessage("signup", 30)).toBe("Too many sign-up attempts. Try again in 30 seconds.");
    expect(rateLimitMessage("report", 120)).toBe("Too many reports. Try again in 2 minutes.");
    expect(rateLimitMessage("takedown", 3600)).toBe("Too many takedown requests. Try again in 60 minutes.");
    expect(rateLimitMessage("passwordReset", 900)).toBe("Too many password reset requests. Try again in 15 minutes.");
  });
});
