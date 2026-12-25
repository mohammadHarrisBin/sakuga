"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import { requestPasswordResetAction, resetPasswordAction, type FormState } from "@/app/actions";

export function ForgotPasswordForm({ logMode }: { logMode: boolean }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(requestPasswordResetAction, {});

  if (state.ok && state.message) {
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3.5 text-sm leading-relaxed text-emerald-50"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{state.message}</span>
        </div>
        <Link href="/login" className="btn btn-primary btn-lg w-full">
          Back to log in <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          autoFocus
          className="field"
          placeholder="you@example.com"
        />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending…
          </>
        ) : (
          <>
            <Mail className="h-4 w-4" aria-hidden="true" /> Send reset link <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
      {logMode && (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[11px] leading-relaxed text-white/45">
          Demo mode: no mail provider is configured, so the reset link is written to the server log instead of sent by
          email.
        </p>
      )}
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(resetPasswordAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>
            {state.error}{" "}
            <Link href="/forgot-password" className="font-bold underline underline-offset-2 hover:text-white">
              Request a new link
            </Link>
          </span>
        </div>
      )}
      <div>
        <label htmlFor="password" className="label">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={200}
          autoComplete="new-password"
          autoFocus
          className="field"
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label htmlFor="confirmPassword" className="label">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          maxLength={200}
          autoComplete="new-password"
          className="field"
          placeholder="Repeat your new password"
        />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…
          </>
        ) : (
          <>
            <KeyRound className="h-4 w-4" aria-hidden="true" /> Save new password <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
