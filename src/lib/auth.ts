import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb, newId, nowIso } from "./db";
import { slugify } from "./utils";

export const SESSION_COOKIE = "sakuga_session";
const SESSION_DAYS = 30;

export type AuthChannel = {
  id: string;
  name: string;
  slug: string;
  avatarColor: string;
  bannerColor: string;
  bio: string;
};

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  role: "viewer" | "admin";
  channel: AuthChannel;
};

type SessionRow = {
  user_id: string;
  email: string;
  display_name: string;
  role: "viewer" | "admin";
  channel_id: string;
  channel_name: string;
  channel_slug: string;
  avatar_color: string;
  banner_color: string;
  channel_bio: string;
};

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure:
      (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://") ||
      (process.env.RENDER_EXTERNAL_URL ?? "").startsWith("https://"),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.user_id, u.email, u.display_name, u.role,
              c.id AS channel_id, c.name AS channel_name, c.slug AS channel_slug,
              c.avatar_color, c.banner_color, c.bio AS channel_bio
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN channels c ON c.user_id = u.id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.suspended_at IS NULL`,
    )
    .get(hashToken(token), nowIso()) as SessionRow | undefined;

  if (!row) return null;

  return {
    id: row.user_id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    channel: {
      id: row.channel_id,
      name: row.channel_name,
      slug: row.channel_slug,
      avatarColor: row.avatar_color,
      bannerColor: row.banner_color,
      bio: row.channel_bio,
    },
  };
});

/** Viewer shape used by access checks. */
export function viewerFromUser(user: CurrentUser | null): Viewer | null {
  if (!user) return null;
  return { id: user.id, role: user.role, channelId: user.channel.id };
}

export type Viewer = { id: string; role: "viewer" | "admin"; channelId: string };

export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/?notice=admin-only");
  return user;
}

export async function createSession(userId: string): Promise<void> {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(nowIso());
  db.prepare(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(newId("sess"), userId, hashToken(token), expires, nowIso());
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  }
  store.delete(SESSION_COOKIE);
}

export function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "admin@sakuga.test";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

export function uniqueChannelSlug(base: string): string {
  const db = getDb();
  const root = slugify(base) || "creator";
  let candidate = root;
  let n = 2;
  while (db.prepare("SELECT 1 FROM channels WHERE slug = ?").get(candidate)) {
    candidate = `${root}-${n}`;
    n += 1;
  }
  return candidate;
}

const AVATAR_COLORS = ["#8b5cf6", "#e11d48", "#22d3ee", "#f472b6", "#f59e0b", "#34d399"];

export function ensureChannel(userId: string, displayName: string): AuthChannel {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM channels WHERE user_id = ?").get(userId) as
    | { id: string; name: string; slug: string; avatar_color: string; banner_color: string; bio: string }
    | undefined;
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      slug: existing.slug,
      avatarColor: existing.avatar_color,
      bannerColor: existing.banner_color,
      bio: existing.bio,
    };
  }
  const id = newId("ch");
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const slug = uniqueChannelSlug(displayName);
  db.prepare(
    "INSERT INTO channels (id, user_id, name, slug, bio, avatar_color, banner_color, created_at) VALUES (?, ?, ?, ?, '', ?, ?, ?)",
  ).run(id, userId, displayName, slug, color, "#2e1065", nowIso());
  return { id, name: displayName, slug, avatarColor: color, bannerColor: "#2e1065", bio: "" };
}

export type AuthResult = { ok: true; userId: string; next: string } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
  next?: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const password = input.password;

  if (!EMAIL_RE.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (displayName.length < 2 || displayName.length > 50) {
    return { ok: false, error: "Display name must be 2–50 characters." };
  }
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (password.length > 200) return { ok: false, error: "Password is too long." };

  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
  if (exists) return { ok: false, error: "An account with that email already exists. Try logging in." };

  const id = newId("user");
  const passwordHash = await bcrypt.hash(password, 10);
  const role = isAdminEmail(email) ? "admin" : "viewer";
  try {
    db.transaction(() => {
      db.prepare(
        "INSERT INTO users (id, email, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      ).run(id, email, passwordHash, displayName, role, nowIso());
      ensureChannel(id, displayName);
    })();
  } catch {
    return { ok: false, error: "Could not create that account. Try a different email." };
  }

  await createSession(id);
  return { ok: true, userId: id, next: input.next || "/" };
}

export async function loginUser(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const db = getDb();
  const user = db.prepare("SELECT id, password_hash, role, suspended_at AS suspendedAt FROM users WHERE email = ?").get(email) as
    | { id: string; password_hash: string; role: string; suspendedAt: string | null }
    | undefined;
  if (!user) return { ok: false, error: "Email or password is incorrect." };

  const valid = await bcrypt.compare(input.password, user.password_hash);
  if (!valid) return { ok: false, error: "Email or password is incorrect." };
  if (user.suspendedAt) {
    return { ok: false, error: "This account is suspended. Contact support if you think this is a mistake." };
  }

  // Keep admin access in sync with the ADMIN_EMAILS allowlist.
  const shouldBeAdmin = isAdminEmail(email);
  if (shouldBeAdmin && user.role !== "admin") {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
  }

  await createSession(user.id);
  return { ok: true, userId: user.id, next: input.next || "/" };
}
