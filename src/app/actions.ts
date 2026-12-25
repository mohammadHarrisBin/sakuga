"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { destroySession, loginUser, registerUser, requireAdmin, requireUser } from "@/lib/auth";
import {
  clientIpFromHeaders,
  consumeRateLimit,
  RATE_LIMITS,
  rateLimitKey,
  rateLimitMessage,
} from "@/lib/rate-limit";
import { getDb, nowIso } from "@/lib/db";
import { safeNextPath } from "@/lib/utils";
import { getEpisodeById } from "@/lib/episodes";
import { logAdminAction, setUserSuspension } from "@/lib/admin";
import { siteUrl } from "@/lib/seo";
import { sendPasswordResetEmail } from "@/lib/mail";
import { runServerAction } from "@/lib/action-log";
import { logError } from "@/lib/logger";
import {
  RESET_TOKEN_MINUTES,
  buildResetUrl,
  consumePasswordResetToken,
  createPasswordResetToken,
  passwordProblem,
} from "@/lib/password-reset";

export type FormState = { error?: string; message?: string; ok?: boolean };

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runServerAction("loginAction", async () => {
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const next = safeNextPath(String(formData.get("next") ?? ""), "/");
    if (!email.trim() || !password) return { error: "Enter your email and password." };
    const ip = clientIpFromHeaders(await headers());
    const perAccount = consumeRateLimit(rateLimitKey("login", ip, email.trim().toLowerCase()), RATE_LIMITS.login);
    if (!perAccount.allowed) return { error: rateLimitMessage("login", perAccount.retryAfterSeconds) };
    const perIp = consumeRateLimit(rateLimitKey("login-ip", ip), RATE_LIMITS.loginIp);
    if (!perIp.allowed) return { error: rateLimitMessage("login", perIp.retryAfterSeconds) };
    const result = await loginUser({ email, password, next });
    if (!result.ok) return { error: result.error };
    redirect(result.next);
  });
}

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runServerAction("signupAction", async () => {
    const displayName = String(formData.get("displayName") ?? "");
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirmPassword") ?? "");
    const rawNext = String(formData.get("next") ?? "").trim();
    const next = rawNext ? safeNextPath(rawNext, "/studio") : "/studio?welcome=1";

    const ip = clientIpFromHeaders(await headers());
    const limit = consumeRateLimit(rateLimitKey("signup", ip), RATE_LIMITS.signup);
    if (!limit.allowed) return { error: rateLimitMessage("signup", limit.retryAfterSeconds) };
    if (password !== confirm) return { error: "Passwords do not match." };
    const result = await registerUser({ email, password, displayName, next });
    if (!result.ok) return { error: result.error };
    redirect(result.next);
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_REQUEST_MESSAGE = `If an account exists for that email, a password reset link is on its way. The link expires in ${RESET_TOKEN_MINUTES} minutes.`;

/** Request a reset link. The reply is always the same for real, unknown, and suspended emails. */
export async function requestPasswordResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runServerAction("requestPasswordResetAction", async (requestId) => {
    const email = String(formData.get("email") ?? "").trim();
    if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

    const ip = clientIpFromHeaders(await headers());
    const limit = consumeRateLimit(rateLimitKey("password-reset", ip), RATE_LIMITS.passwordReset);
    if (!limit.allowed) return { error: rateLimitMessage("passwordReset", limit.retryAfterSeconds) };

    try {
      const created = createPasswordResetToken(email);
      if (created) {
        await sendPasswordResetEmail({
          to: created.email,
          displayName: created.displayName,
          resetUrl: buildResetUrl(siteUrl(), created.token),
        });
      }
    } catch (err) {
      // Still show the generic reply so a failed lookup or mail step cannot leak account state.
      logError("password_reset.request_failed", err, { requestId });
    }
    return { ok: true, message: RESET_REQUEST_MESSAGE };
  });
}

/** Set a new password from a valid single-use token, then send the fan to log in. */
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runServerAction("resetPasswordAction", async () => {
    const token = String(formData.get("token") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirmPassword") ?? "");
    const problem = passwordProblem(password, confirm);
    if (problem) return { error: problem };
    const result = await consumePasswordResetToken(token, password);
    if (!result.ok) return { error: result.error };
    redirect("/login?reset=1");
  });
}

export async function logoutAction(): Promise<void> {
  return runServerAction("logoutAction", async () => {
    await destroySession();
    redirect("/");
  });
}

export async function updatePayoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runServerAction("updatePayoutAction", async () => {
    const user = await requireUser("/studio/earnings");
    const method = String(formData.get("payoutMethod") ?? "").trim();
    const details = String(formData.get("payoutDetails") ?? "").trim();
    const allowed = ["", "paypal", "stripe", "bank_transfer"];
    if (!allowed.includes(method)) return { error: "Choose a payout method." };
    if (method && details.length < 3) return { error: "Add your payout details (for example, your PayPal email)." };
    if (details.length > 600) return { error: "Payout details must be 600 characters or fewer." };

    getDb()
      .prepare("UPDATE channels SET payout_method = ?, payout_details = ? WHERE id = ?")
      .run(method, details, user.channel.id);
    revalidatePath("/studio/earnings");
    return {
      ok: true,
      message: method
        ? "Payout details saved. We will use them when cashouts go live."
        : "Payout details cleared.",
    };
  });
}

export async function takeDownEpisodeAction(formData: FormData): Promise<void> {
  return runServerAction("takeDownEpisodeAction", async () => {
    const admin = await requireAdmin();
    const episodeId = String(formData.get("episodeId") ?? "");
    if (!episodeId) return;
    const db = getDb();
    const now = nowIso();
    const episode = getEpisodeById(episodeId);
    db.transaction(() => {
      db.prepare("UPDATE episodes SET status = 'removed', updated_at = ? WHERE id = ? AND status != 'deleted'").run(
        now,
        episodeId,
      );
      db.prepare("UPDATE reports SET status = 'resolved', resolved_at = ? WHERE episode_id = ? AND status = 'open'").run(
        now,
        episodeId,
      );
      logAdminAction({
        adminUserId: admin.id,
        action: "episode.takedown",
        detail: `Took down "${episode?.title ?? episodeId}" (${episodeId})`,
      });
    })();
    revalidatePath("/admin");
    revalidatePath("/browse");
    revalidatePath("/");
  });
}

export async function restoreEpisodeAction(formData: FormData): Promise<void> {
  return runServerAction("restoreEpisodeAction", async () => {
    const admin = await requireAdmin();
    const episodeId = String(formData.get("episodeId") ?? "");
    if (!episodeId) return;
    const episode = getEpisodeById(episodeId);
    const db = getDb();
    const restore = db.transaction(() => {
      const result = db
        .prepare("UPDATE episodes SET status = 'published', updated_at = ? WHERE id = ? AND status = 'removed'")
        .run(nowIso(), episodeId);
      if (result.changes > 0) {
        logAdminAction({
          adminUserId: admin.id,
          action: "episode.restored",
          detail: `Restored "${episode?.title ?? episodeId}" (${episodeId})`,
        });
      }
    });
    restore();
    revalidatePath("/admin");
    revalidatePath("/browse");
    revalidatePath("/");
  });
}

export async function setUserSuspendedAction(formData: FormData): Promise<void> {
  return runServerAction("setUserSuspendedAction", async () => {
    const admin = await requireAdmin();
    const userId = String(formData.get("userId") ?? "");
    const suspend = String(formData.get("suspend") ?? "") === "1";
    if (!userId) return;
    const result = setUserSuspension(admin.id, userId, suspend);
    revalidatePath("/admin");
    if (result.ok) {
      revalidatePath("/creators");
      revalidatePath("/");
      if (result.channelSlug) revalidatePath(`/c/${result.channelSlug}`);
    }
  });
}

export async function resolveReportAction(formData: FormData): Promise<void> {
  return runServerAction("resolveReportAction", async () => {
    await requireAdmin();
    const reportId = String(formData.get("reportId") ?? "");
    const status = String(formData.get("resolution") ?? "resolved") === "dismissed" ? "dismissed" : "resolved";
    if (!reportId) return;
    getDb().prepare("UPDATE reports SET status = ?, resolved_at = ? WHERE id = ? AND status = 'open'").run(status, nowIso(), reportId);
    revalidatePath("/admin");
  });
}

export async function resolveTakedownAction(formData: FormData): Promise<void> {
  return runServerAction("resolveTakedownAction", async () => {
    await requireAdmin();
    const takedownId = String(formData.get("takedownId") ?? "");
    const status = String(formData.get("resolution") ?? "resolved") === "rejected" ? "rejected" : "resolved";
    if (!takedownId) return;
    getDb()
      .prepare("UPDATE takedowns SET status = ?, resolved_at = ? WHERE id = ? AND status = 'open'")
      .run(status, nowIso(), takedownId);
    revalidatePath("/admin");
  });
}
