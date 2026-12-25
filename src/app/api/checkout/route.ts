import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { getEpisodeById, getPurchase } from "@/lib/episodes";
import { recordPaidPurchase, recordPendingPurchase } from "@/lib/payments";
import { logError } from "@/lib/logger";
import { createStripeCheckout, paymentMode, siteOrigin } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Start checkout for a paid episode.
 * - Stripe mode: creates a real Checkout Session and returns its hosted URL.
 * - Test mode: records a simulated paid purchase and returns the watch URL.
 */
export const POST = withApiLogging("POST /api/checkout", async (request, _ctx, requestId) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to buy this episode." }, { status: 401 });

  let body: { episodeId?: string };
  try {
    body = (await request.json()) as { episodeId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const episodeId = typeof body.episodeId === "string" ? body.episodeId : "";
  const episode = getEpisodeById(episodeId);
  if (!episode || episode.status !== "published" || episode.ownerSuspendedAt) {
    return NextResponse.json({ error: "That episode is not available." }, { status: 404 });
  }

  // Free, own, or already-owned episodes never need a payment.
  if (episode.priceCents <= 0 || episode.channelId === user.channel.id) {
    return NextResponse.json({ url: `/watch/${episode.id}` });
  }
  if (getPurchase(user.id, episode.id)?.status === "paid") {
    return NextResponse.json({ url: `/watch/${episode.id}?purchased=1` });
  }

  if (paymentMode() === "stripe") {
    try {
      const session = await createStripeCheckout({
        episodeId: episode.id,
        userId: user.id,
        buyerEmail: user.email,
        episodeTitle: episode.title,
        showTitle: episode.showTitle,
        description: episode.description,
        amountCents: episode.priceCents,
        origin: siteOrigin(request),
      });
      recordPendingPurchase({
        userId: user.id,
        episodeId: episode.id,
        amountCents: episode.priceCents,
        provider: "stripe",
        providerRef: session.id,
      });
      return NextResponse.json({ url: session.url, mode: "stripe" });
    } catch (err) {
      logError("checkout.stripe_failed", err, { requestId, episodeId: episode.id });
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not start Stripe Checkout. Try again." },
        { status: 502 },
      );
    }
  }

  // Test mode: works end to end without any payment keys.
  recordPaidPurchase({
    userId: user.id,
    episodeId: episode.id,
    amountCents: episode.priceCents,
    provider: "test",
    providerRef: `test_${crypto.randomUUID()}`,
  });
  return NextResponse.json({ url: `/watch/${episode.id}?purchased=1`, mode: "test" });
});
