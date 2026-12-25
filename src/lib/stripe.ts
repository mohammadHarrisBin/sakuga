import crypto from "node:crypto";

export type PaymentMode = "stripe" | "test";

export function getStripeKey(): string | null {
  const key = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  return key.startsWith("sk_") ? key : null;
}

/** Real Stripe Checkout is used only when a secret key is configured. */
export function paymentMode(): PaymentMode {
  return getStripeKey() ? "stripe" : "test";
}

export function siteOrigin(request?: Request): string {
  if (request) {
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ?? request.headers.get("host");
    if (host) return `${proto || "http"}://${host}`;
  }
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/$/, "");
  return configured || "http://localhost:3000";
}

export type StripeCheckoutSession = {
  id: string;
  url: string | null;
  payment_status?: string;
  status?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  client_reference_id?: string | null;
  metadata?: Record<string, string> | null;
};

async function stripeRequest(
  pathname: string,
  init: { method: "GET" | "POST"; body?: URLSearchParams | string },
): Promise<StripeCheckoutSession> {
  const key = getStripeKey();
  if (!key) throw new Error("Stripe is not configured.");
  const response = await fetch(`https://api.stripe.com/v1${pathname}`, {
    method: init.method,
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
      "stripe-version": "2025-10-29.clover",
    },
    body: init.body ? init.body.toString() : undefined,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as StripeCheckoutSession & {
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(json.error?.message || `Stripe request failed (${response.status}).`);
  }
  return json;
}

export async function createStripeCheckout(input: {
  episodeId: string;
  userId: string;
  buyerEmail: string;
  episodeTitle: string;
  showTitle: string;
  description: string;
  amountCents: number;
  origin: string;
}): Promise<{ id: string; url: string }> {
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${input.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&episode=${encodeURIComponent(input.episodeId)}`);
  params.set("cancel_url", `${input.origin}/checkout/${encodeURIComponent(input.episodeId)}?canceled=1`);
  params.set("customer_email", input.buyerEmail);
  params.set("client_reference_id", input.userId);
  params.set("metadata[episode_id]", input.episodeId);
  params.set("metadata[user_id]", input.userId);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(input.amountCents));
  params.set(
    "line_items[0][price_data][product_data][name]",
    `${input.showTitle} — ${input.episodeTitle}`.slice(0, 250),
  );
  const description = input.description.trim().slice(0, 300);
  if (description) params.set("line_items[0][price_data][product_data][description]", description);
  params.set("custom_text[submit][message]", "One-time purchase. Watch as often as you like.");

  const session = await stripeRequest("/checkout/sessions", {
    method: "POST",
    body: params.toString().replace(/%7BCHECKOUT_SESSION_ID%7D/g, "{CHECKOUT_SESSION_ID}"),
  });
  if (!session.id || !session.url) throw new Error("Stripe did not return a checkout URL.");
  return { id: session.id, url: session.url };
}

export async function retrieveStripeCheckout(sessionId: string): Promise<StripeCheckoutSession> {
  return stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}`, { method: "GET" });
}

/**
 * Verify a Stripe webhook signature (header format: t=timestamp,v1=signature).
 * Uses the raw request body and STRIPE_WEBHOOK_SECRET.
 */
export function verifyStripeSignature(payload: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2);
  const signatures = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
  });
}
