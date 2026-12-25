"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { loginAction, signupAction, type FormState } from "@/app/actions";

export default function AuthForm({ mode, next = "" }: { mode: "login" | "signup"; next?: string }) {
  const action = mode === "login" ? loginAction : signupAction;
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const isLogin = mode === "login";
  const switchHref = `${isLogin ? "/signup" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      {!isLogin && (
        <div>
          <label htmlFor="displayName" className="label">
            Display name
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            required
            minLength={2}
            maxLength={50}
            autoComplete="name"
            autoFocus
            className="field"
            placeholder="Aria Vex"
          />
          <p className="hint">This is also your channel name at first. Fans will see it on your episodes.</p>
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
          autoFocus={isLogin}
          className="field"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="password" className="label">
            Password
          </label>
          {isLogin && (
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white"
            >
              Forgot password?
            </Link>
          )}
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={isLogin ? undefined : 8}
          maxLength={200}
          autoComplete={isLogin ? "current-password" : "new-password"}
          className="field"
          placeholder={isLogin ? "Your password" : "At least 8 characters"}
        />
      </div>

      {!isLogin && (
        <div>
          <label htmlFor="confirmPassword" className="label">
            Confirm password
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
            placeholder="Repeat your password"
          />
        </div>
      )}

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {isLogin ? "Logging in…" : "Creating account…"}
          </>
        ) : (
          <>
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            {isLogin ? "Log in" : "Create my Sakuga account"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>

      <p className="pt-1 text-center text-sm text-white/50">
        {isLogin ? "New to Sakuga?" : "Already have an account?"}{" "}
        <Link href={switchHref} className="font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white">
          {isLogin ? "Create an account" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
