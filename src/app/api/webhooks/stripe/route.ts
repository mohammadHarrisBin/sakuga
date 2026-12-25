import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { recordPaidPurchase } from "@/lib/payments";
import { verifyStripeSignature } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StripeEvent = {
  type?: string;
  data?: {
    object?: {
      id?: string;
      payment_status?: string;
      amount_total?: number | null;
      metadata?: Record<string, string> | null;
    };
  };
};

/** Stripe webhook endpoint. Configure it to send checkout.session.completed. */
export const POST = withApiLogging("POST /api/webhooks/stripe", async (request) => {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim();
  if (!secret) {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET is not configured." }, { status: 503 });
  }
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!verifyStripeSignature(payload, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const session = event.data?.object;
  if (
    event.type === "checkout.session.completed" &&
    session?.payment_status === "paid" &&
    session.metadata?.episode_id &&
    session.metadata?.user_id &&
    session.amount_total
  ) {
    recordPaidPurchase({
      userId: session.metadata.user_id,
      episodeId: session.metadata.episode_id,
      amountCents: session.amount_total,
      provider: "stripe",
      providerRef: session.id ?? "",
    });
  }
  return NextResponse.json({ received: true });
});
