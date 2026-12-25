"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { updatePayoutAction, type FormState } from "@/app/actions";

export default function PayoutForm({
  method,
  details,
  payoutsLive,
}: {
  method: string;
  details: string;
  payoutsLive: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(updatePayoutAction, {});

  return (
    <form action={formAction} className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-white">Payout details</h2>
          <p className="mt-1 text-sm text-white/50">
            {payoutsLive
              ? "Payouts are enabled. Make sure your details are correct."
              : "Payouts are not connected yet. Save your details now and we will use them when cashouts open."}
          </p>
        </div>
        <span
          className={`badge ${
            payoutsLive
              ? "border border-emerald-300/30 bg-emerald-400/15 text-emerald-200"
              : "border border-amber-300/25 bg-amber-400/10 text-amber-200"
          }`}
        >
          {payoutsLive ? "Payouts enabled" : "Payouts coming soon"}
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="payoutMethod" className="label">
            Preferred method
          </label>
          <select id="payoutMethod" name="payoutMethod" defaultValue={method} className="field">
            <option value="">Choose a method…</option>
            <option value="paypal">PayPal</option>
            <option value="stripe">Stripe (when connected)</option>
            <option value="bank_transfer">Bank transfer (manual)</option>
          </select>
        </div>
        <div>
          <label htmlFor="payoutDetails" className="label">
            Payout details
          </label>
          <input
            id="payoutDetails"
            name="payoutDetails"
            defaultValue={details}
            maxLength={600}
            className="field"
            placeholder="PayPal email, or payout notes"
            autoComplete="off"
          />
          <p className="hint">Stored on your channel only. Never shown to fans.</p>
        </div>
      </div>

      {state.error && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-2.5 text-sm text-emerald-100">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> {state.message}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Saving…" : "Save payout details"}
        </button>
        <p className="text-xs text-white/40">
          {payoutsLive
            ? "Cashouts are reviewed before they are sent."
            : "No money moves from this page yet. Stripe or PayPal cashouts come later."}
        </p>
      </div>
    </form>
  );
}
