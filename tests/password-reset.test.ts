import { describe, expect, it } from "vitest";
import {
  RESET_TOKEN_MINUTES,
  buildResetUrl,
  hashResetToken,
  newResetToken,
  passwordProblem,
  resetEmailText,
  resetTokenStatus,
} from "@/lib/password-reset";
import { devMailLogLines } from "@/lib/mail";

describe("password reset tokens", () => {
  it("creates random URL-safe tokens and stores only their hash", () => {
    const a = newResetToken();
    const b = newResetToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a.length).toBeGreaterThanOrEqual(40);
    expect(hashResetToken(a)).toBe(hashResetToken(a));
    expect(hashResetToken(a)).not.toBe(hashResetToken(b));
    expect(hashResetToken(a)).not.toBe(a);
    expect(hashResetToken(a)).toHaveLength(64);
    expect(RESET_TOKEN_MINUTES).toBe(30);
  });

  it("accepts a token only before expiry and only once", () => {
    const expiresAt = "2026-12-19T12:30:00.000Z";
    const expiryMs = Date.parse(expiresAt);
    expect(resetTokenStatus(null)).toBe("invalid");
    expect(resetTokenStatus(undefined)).toBe("invalid");
    expect(resetTokenStatus({ usedAt: null, expiresAt }, expiryMs - 60_000)).toBe("valid");
    expect(resetTokenStatus({ usedAt: null, expiresAt }, expiryMs - 1)).toBe("valid");
    expect(resetTokenStatus({ usedAt: null, expiresAt }, expiryMs)).toBe("expired");
    expect(resetTokenStatus({ usedAt: null, expiresAt }, expiryMs + 5_000)).toBe("expired");
    expect(resetTokenStatus({ usedAt: "2026-12-19T12:00:00.000Z", expiresAt }, expiryMs - 60_000)).toBe("used");
    expect(resetTokenStatus({ usedAt: "2026-12-19T12:00:00.000Z", expiresAt }, expiryMs + 5_000)).toBe("used");
    expect(resetTokenStatus({ usedAt: null, expiresAt: "nope" })).toBe("expired");
  });

  it("builds an absolute reset URL and encodes the token", () => {
    expect(buildResetUrl("https://sakuga.example", "abc_123-XYZ")).toBe(
      "https://sakuga.example/reset-password?token=abc_123-XYZ",
    );
    expect(buildResetUrl("https://sakuga.example///", "a b/c")).toBe(
      "https://sakuga.example/reset-password?token=a%20b%2Fc",
    );
    expect(buildResetUrl("http://localhost:3000/", "tok")).toBe("http://localhost:3000/reset-password?token=tok");
  });
});

describe("new password validation", () => {
  it("requires 8 to 200 characters and a matching confirmation", () => {
    expect(passwordProblem("short", "short")).toBe("Password must be at least 8 characters.");
    expect(passwordProblem("x".repeat(201), "x".repeat(201))).toBe("Password is too long.");
    expect(passwordProblem("round4-password", "round4-password!")).toBe("Passwords do not match.");
    expect(passwordProblem("round4-password", "round4-password")).toBeNull();
  });
});

describe("dev mail adapter content", () => {
  it("writes a clear message with the reset link and expiry", () => {
    const url = "https://sakuga.example/reset-password?token=abc";
    const text = resetEmailText({ to: "fan@example.com", displayName: "Demo Fan", resetUrl: url, expiresMinutes: 30 });
    expect(text).toContain("Hi Demo Fan,");
    expect(text).toContain(url);
    expect(text).toContain("30 minutes");
    expect(text).toContain("works once");
    const lines = devMailLogLines({ to: "fan@example.com", displayName: "Demo Fan", resetUrl: url, expiresMinutes: 30 });
    expect(lines[0]).toContain("[mail:dev]");
    expect(lines[0]).toContain("fan@example.com");
    expect(lines.some((line) => line.includes(url))).toBe(true);
  });
});
