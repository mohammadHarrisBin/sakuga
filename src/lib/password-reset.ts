import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb, newId, nowIso } from "./db";

export const RESET_TOKEN_MINUTES = 30;
const RESET_TOKEN_BYTES = 32;

export function newResetToken(): string {
  return crypto.randomBytes(RESET_TOKEN_BYTES).toString("base64url");
}

export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export type ResetTokenStatus = "valid" | "used" | "expired" | "invalid";

/** Decide whether a stored token row can still be used at `nowMs`. */
export function resetTokenStatus(
  row: { usedAt: string | null; expiresAt: string } | null | undefined,
  nowMs: number = Date.now(),
): ResetTokenStatus {
  if (!row) return "invalid";
  if (row.usedAt) return "used";
  const expires = Date.parse(row.expiresAt);
  if (Number.isNaN(expires) || expires <= nowMs) return "expired";
  return "valid";
}

/** Absolute reset URL built from the public site origin. */
export function buildResetUrl(origin: string, token: string): string {
  const base = origin.trim().replace(/\/+$/, "");
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

/** Validation shared by the reset form and its server action. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 200) return "Password is too long.";
  if (password !== confirm) return "Passwords do not match.";
  return null;
}

export type PasswordResetEmail = {
  to: string;
  displayName: string;
  resetUrl: string;
  expiresMinutes: number;
};

/** Plain-text body used by the dev log adapter (and ready for a real mail provider later). */
export function resetEmailText(input: PasswordResetEmail): string {
  return [
    `Hi ${input.displayName || "there"},`,
    "",
    "We got a request to reset your Sakuga password.",
    `Open this link within ${input.expiresMinutes} minutes to choose a new one:`,
    input.resetUrl,
    "",
    "The link works once. If you did not ask for this, you can ignore this email.",
  ].join("\n");
}

type ResetRow = { id: string; userId: string; email: string; displayName: string; usedAt: string | null; expiresAt: string };

/**
 * Create a single-use token for an active account. Any earlier unused token for
 * the account is invalidated. Returns null for unknown or suspended accounts, so
 * callers can show the same response either way.
 */
export function createPasswordResetToken(rawEmail: string): { token: string; email: string; displayName: string } | null {
  const email = rawEmail.trim().toLowerCase();
  const db = getDb();
  const user = db
    .prepare("SELECT id, email, display_name AS displayName FROM users WHERE email = ? AND suspended_at IS NULL")
    .get(email) as { id: string; email: string; displayName: string } | undefined;
  if (!user) return null;

  const token = newResetToken();
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + RESET_TOKEN_MINUTES * 60 * 1000).toISOString();
  db.transaction(() => {
    db.prepare("DELETE FROM password_reset_tokens WHERE expires_at <= ?").run(createdAt);
    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL").run(createdAt, user.id);
    db.prepare(
      "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)",
    ).run(newId("reset"), user.id, hashResetToken(token), expiresAt, createdAt);
  })();
  return { token, email: user.email, displayName: user.displayName };
}

/** Look up a token by its raw value. The raw token is never stored. */
export function findPasswordResetToken(rawToken: string): ResetRow | null {
  if (!rawToken || rawToken.length > 200) return null;
  const row = getDb()
    .prepare(
      `SELECT t.id, t.user_id AS userId, u.email, u.display_name AS displayName,
              t.used_at AS usedAt, t.expires_at AS expiresAt
       FROM password_reset_tokens t
       JOIN users u ON u.id = t.user_id
       WHERE t.token_hash = ?`,
    )
    .get(hashResetToken(rawToken)) as ResetRow | undefined;
  return row ?? null;
}

/**
 * Use a token once: set the new password, mark the token used, revoke all other
 * tokens for the account, and sign the account out everywhere.
 */
export async function consumePasswordResetToken(
  rawToken: string,
  newPassword: string,
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const db = getDb();
  const row = findPasswordResetToken(rawToken);
  const status = resetTokenStatus(row);
  if (!row || status !== "valid") {
    return {
      ok: false,
      error: "This reset link is invalid or has expired. Request a new one to try again.",
    };
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const now = nowIso();
  let consumed = false;
  db.transaction(() => {
    // Re-check inside the transaction so two requests cannot both use one token.
    const fresh = db
      .prepare("SELECT used_at AS usedAt, expires_at AS expiresAt FROM password_reset_tokens WHERE id = ?")
      .get(row.id) as { usedAt: string | null; expiresAt: string } | undefined;
    if (resetTokenStatus(fresh) !== "valid") return;
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, row.userId);
    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?").run(now, row.id);
    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL").run(now, row.userId);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(row.userId);
    consumed = true;
  })();
  if (!consumed) {
    return {
      ok: false,
      error: "This reset link is invalid or has expired. Request a new one to try again.",
    };
  }
  return { ok: true, email: row.email };
}
