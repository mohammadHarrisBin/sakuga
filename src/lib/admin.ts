import { getDb, newId, nowIso } from "./db";

export type AdminUserRow = {
  id: string;
  email: string;
  displayName: string;
  role: "viewer" | "admin";
  createdAt: string;
  suspendedAt: string | null;
  channelId: string;
  channelName: string;
  channelSlug: string;
  episodeCount: number;
  purchaseCount: number;
};

export type AdminAuditRow = {
  id: string;
  adminName: string;
  adminEmail: string;
  action: string;
  targetUserId: string | null;
  targetName: string | null;
  targetEmail: string | null;
  detail: string;
  createdAt: string;
};

export type SuspensionCheck = { ok: true } | { ok: false; error: string };

/** Rules for suspend/unsuspend. Kept pure so the admin UI and tests share one source of truth. */
export function checkSuspensionChange(input: {
  actorId: string;
  targetId: string;
  targetRole: "viewer" | "admin";
  targetSuspended: boolean;
  suspend: boolean;
}): SuspensionCheck {
  if (input.actorId === input.targetId) {
    return { ok: false, error: "You cannot suspend your own account." };
  }
  if (input.targetRole === "admin") {
    return { ok: false, error: "Admin accounts cannot be suspended." };
  }
  if (input.suspend && input.targetSuspended) {
    return { ok: false, error: "That account is already suspended." };
  }
  if (!input.suspend && !input.targetSuspended) {
    return { ok: false, error: "That account is not suspended." };
  }
  return { ok: true };
}

function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export function normalizeUserQuery(query: string | null | undefined): string {
  return (query ?? "").trim().slice(0, 80);
}

/** Users for the admin table: profile, channel, paid purchase count and episode count. */
export function listAdminUsers(query?: string | null): AdminUserRow[] {
  const q = normalizeUserQuery(query);
  const where = q ? "WHERE (u.display_name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')" : "";
  const params = q ? [likePattern(q), likePattern(q)] : [];
  return getDb()
    .prepare(
      `SELECT u.id, u.email, u.display_name AS displayName, u.role, u.created_at AS createdAt,
              u.suspended_at AS suspendedAt,
              c.id AS channelId, c.name AS channelName, c.slug AS channelSlug,
              (SELECT COUNT(*) FROM episodes e WHERE e.channel_id = c.id AND e.status != 'deleted') AS episodeCount,
              (SELECT COUNT(*) FROM purchases p WHERE p.user_id = u.id AND p.status = 'paid') AS purchaseCount
       FROM users u
       JOIN channels c ON c.user_id = u.id
       ${where}
       ORDER BY (u.suspended_at IS NOT NULL) DESC, u.created_at DESC, u.id ASC`,
    )
    .all(...params) as AdminUserRow[];
}

export function logAdminAction(input: {
  adminUserId: string;
  action: string;
  detail: string;
  targetUserId?: string | null;
}): void {
  getDb()
    .prepare(
      "INSERT INTO admin_audit_log (id, admin_user_id, action, target_user_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(newId("audit"), input.adminUserId, input.action, input.targetUserId ?? null, input.detail.slice(0, 400), nowIso());
}

/**
 * Suspend or unsuspend a normal user. Suspending also deletes all sessions so the
 * account is signed out everywhere at once. Every change writes an audit log row.
 */
export function setUserSuspension(
  adminUserId: string,
  targetUserId: string,
  suspend: boolean,
): { ok: true; channelSlug: string | null } | { ok: false; error: string } {
  const db = getDb();
  const target = db
    .prepare(
      `SELECT u.id, u.email, u.role, u.suspended_at AS suspendedAt, c.slug AS channelSlug
       FROM users u LEFT JOIN channels c ON c.user_id = u.id WHERE u.id = ?`,
    )
    .get(targetUserId) as
    | { id: string; email: string; role: "viewer" | "admin"; suspendedAt: string | null; channelSlug: string | null }
    | undefined;
  if (!target) return { ok: false, error: "That user no longer exists." };

  const check = checkSuspensionChange({
    actorId: adminUserId,
    targetId: target.id,
    targetRole: target.role,
    targetSuspended: !!target.suspendedAt,
    suspend,
  });
  if (!check.ok) return check;

  const now = nowIso();
  db.transaction(() => {
    if (suspend) {
      db.prepare("UPDATE users SET suspended_at = ? WHERE id = ?").run(now, target.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      // Any pending reset links stop working for a suspended account.
      db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL").run(now, target.id);
    } else {
      db.prepare("UPDATE users SET suspended_at = NULL WHERE id = ?").run(target.id);
    }
    db.prepare(
      "INSERT INTO admin_audit_log (id, admin_user_id, action, target_user_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      newId("audit"),
      adminUserId,
      suspend ? "user.suspended" : "user.unsuspended",
      target.id,
      `${suspend ? "Suspended" : "Unsuspended"} ${target.email}`,
      now,
    );
  })();

  return { ok: true, channelSlug: target.channelSlug };
}

export function listAuditLog(limit = 10): AdminAuditRow[] {
  return getDb()
    .prepare(
      `SELECT a.id, a.action, a.target_user_id AS targetUserId, a.detail, a.created_at AS createdAt,
              au.display_name AS adminName, au.email AS adminEmail,
              tu.display_name AS targetName, tu.email AS targetEmail
       FROM admin_audit_log a
       JOIN users au ON au.id = a.admin_user_id
       LEFT JOIN users tu ON tu.id = a.target_user_id
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ?`,
    )
    .all(Math.max(1, Math.min(50, Math.floor(limit)))) as AdminAuditRow[];
}

export function auditActionLabel(action: string): string {
  switch (action) {
    case "user.suspended":
      return "Suspended account";
    case "user.unsuspended":
      return "Unsuspended account";
    case "episode.takedown":
      return "Took down episode";
    case "episode.restored":
      return "Restored episode";
    default:
      return action;
  }
}
