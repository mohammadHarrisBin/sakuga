"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { formatUsd } from "@/lib/pricing";

export default function CheckoutClient({
  episodeId,
  priceCents,
  mode,
  canceled,
  nextPath,
}: {
  episodeId: string;
  priceCents: number;
  mode: "test" | "stripe";
  canceled: boolean;
  nextPath: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ episodeId }),
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      {canceled && (
        <p role="status" className="mb-4 rounded-xl border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 text-sm text-amber-100">
          Checkout was canceled. You have not been charged.
        </p>
      )}

      {mode === "test" ? (
        <>
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-fuchsia-300/25 bg-fuchsia-500/10 px-4 py-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-200" aria-hidden="true" />
            <div className="text-xs leading-relaxed text-fuchsia-50/90">
              <strong className="font-extrabold text-white">Test mode.</strong> No Stripe keys are configured, so this
              checkout simulates a purchase. No real money moves. The sale is recorded and you get full access.
            </div>
          </div>

          <fieldset className="space-y-4" disabled={busy}>
            <legend className="sr-only">Test payment details</legend>
            <div>
              <label htmlFor="test-card" className="label">
                Card number
              </label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
                <input
                  id="test-card"
                  className="field pl-10 tabular-nums"
                  value="4242 4242 4242 4242"
                  readOnly
                  aria-describedby="test-card-hint"
                />
              </div>
              <p id="test-card-hint" className="hint">Test card. Nothing is charged.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="test-expiry" className="label">
                  Expiry
                </label>
                <input id="test-expiry" className="field tabular-nums" value="12 / 34" readOnly />
              </div>
              <div>
                <label htmlFor="test-cvc" className="label">
                  CVC
                </label>
                <input id="test-cvc" className="field tabular-nums" value="123" readOnly />
              </div>
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </p>
          )}

          <button type="button" onClick={startCheckout} disabled={busy} className="btn btn-primary btn-lg mt-5 w-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
            {busy ? "Completing test purchase…" : `Pay ${formatUsd(priceCents)} in test mode`}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-white/35">
            A paid purchase is recorded for your account. You can watch this episode forever.
          </p>
        </>
      ) : (
        <>
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.08] px-4 py-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-emerald-50/85">
              <strong className="font-extrabold text-white">Secure checkout by Stripe.</strong> You will finish payment on
              Stripe&apos;s hosted page and return here for instant access.
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </p>
          )}
          <button type="button" onClick={startCheckout} disabled={busy} className="btn btn-primary btn-lg mt-5 w-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CreditCard className="h-4 w-4" aria-hidden="true" />}
            {busy ? "Opening Stripe…" : `Continue to Stripe · ${formatUsd(priceCents)}`}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-white/35">
            One-time payment. No subscription. Card details never touch Sakuga servers.
          </p>
        </>
      )}
    </div>
  );
}
