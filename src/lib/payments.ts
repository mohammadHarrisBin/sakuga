import { getDb, newId, nowIso } from "./db";
import { calculateSplit } from "./pricing";
import { getStripeKey, retrieveStripeCheckout } from "./stripe";

export function payoutsEnabled(): boolean {
  return (process.env.PAYOUTS_ENABLED ?? "").trim().toLowerCase() === "true";
}

export type PaidPurchaseInput = {
  userId: string;
  episodeId: string;
  amountCents: number;
  provider: string;
  providerRef: string;
};

/**
 * Record a completed paid sale and add the episode to the buyer's library.
 * Idempotent: repeated webhook/return-page calls update the same row once.
 * Returns the episode id, or null when the episode does not exist.
 */
export function recordPaidPurchase(input: PaidPurchaseInput): string | null {
  const db = getDb();
  const tx = db.transaction(() => {
    const episode = db
      .prepare("SELECT id, price_cents AS priceCents FROM episodes WHERE id = ? AND status != 'deleted'")
      .get(input.episodeId) as { id: string; priceCents: number } | undefined;
    if (!episode) return null;
    if (episode.priceCents <= 0) return null;

    const split = calculateSplit(input.amountCents);
    const paidAt = nowIso();
    const existing = db
      .prepare("SELECT id, status FROM purchases WHERE user_id = ? AND episode_id = ?")
      .get(input.userId, input.episodeId) as { id: string; status: string } | undefined;

    if (existing) {
      db.prepare(
        `UPDATE purchases
         SET amount_cents = ?, platform_fee_cents = ?, net_cents = ?, provider = ?, provider_ref = ?,
             status = 'paid', paid_at = COALESCE(paid_at, ?)
         WHERE id = ?`,
      ).run(split.grossCents, split.feeCents, split.netCents, input.provider, input.providerRef, paidAt, existing.id);
    } else {
      db.prepare(
        `INSERT INTO purchases (id, user_id, episode_id, amount_cents, platform_fee_cents, net_cents, provider, provider_ref, status, created_at, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`,
      ).run(
        newId("pur"),
        input.userId,
        input.episodeId,
        split.grossCents,
        split.feeCents,
        split.netCents,
        input.provider,
        input.providerRef,
        paidAt,
        paidAt,
      );
    }
    db.prepare("INSERT OR IGNORE INTO library_items (user_id, episode_id, created_at) VALUES (?, ?, ?)").run(
      input.userId,
      input.episodeId,
      paidAt,
    );
    return input.episodeId;
  });
  return tx();
}

/** Create or refresh a pending purchase while a Stripe Checkout Session is open. */
export function recordPendingPurchase(input: {
  userId: string;
  episodeId: string;
  amountCents: number;
  provider: string;
  providerRef: string;
}): void {
  const db = getDb();
  const split = calculateSplit(input.amountCents);
  const existing = db
    .prepare("SELECT id, status FROM purchases WHERE user_id = ? AND episode_id = ?")
    .get(input.userId, input.episodeId) as { id: string; status: string } | undefined;
  if (existing?.status === "paid") return;
  if (existing) {
    db.prepare(
      `UPDATE purchases
       SET amount_cents = ?, platform_fee_cents = ?, net_cents = ?, provider = ?, provider_ref = ?, status = 'pending'
       WHERE id = ?`,
    ).run(split.grossCents, split.feeCents, split.netCents, input.provider, input.providerRef, existing.id);
    return;
  }
  db.prepare(
    `INSERT INTO purchases (id, user_id, episode_id, amount_cents, platform_fee_cents, net_cents, provider, provider_ref, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
  ).run(
    newId("pur"),
    input.userId,
    input.episodeId,
    split.grossCents,
    split.feeCents,
    split.netCents,
    input.provider,
    input.providerRef,
    nowIso(),
  );
}

export type CompleteCheckoutResult =
  | { ok: true; episodeId: string }
  | { ok: false; reason: "not_paid" | "invalid" | "mismatch" | "unsupported" };

/**
 * Verify a Stripe Checkout Session with Stripe and record the sale.
 * Used by /checkout/success and the webhook, so payment is only trusted after
 * Stripe itself reports payment_status = "paid".
 */
export async function completeStripeCheckout(
  sessionId: string,
  expectedUserId?: string,
): Promise<CompleteCheckoutResult> {
  if (!getStripeKey()) return { ok: false, reason: "unsupported" };
  let session;
  try {
    session = await retrieveStripeCheckout(sessionId);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const episodeId = session.metadata?.episode_id;
  const userId = session.metadata?.user_id;
  if (!episodeId || !userId) return { ok: false, reason: "invalid" };
  if (expectedUserId && userId !== expectedUserId) return { ok: false, reason: "mismatch" };
  if (session.payment_status !== "paid" || !session.amount_total) return { ok: false, reason: "not_paid" };

  const recorded = recordPaidPurchase({
    userId,
    episodeId,
    amountCents: session.amount_total,
    provider: "stripe",
    providerRef: session.id,
  });
  if (!recorded) return { ok: false, reason: "invalid" };
  return { ok: true, episodeId: recorded };
}
