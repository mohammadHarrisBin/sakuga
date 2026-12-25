import type { CSSProperties } from "react";
import Link from "next/link";
import { KeyRound, Link2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ResetPasswordForm } from "@/components/PasswordResetForms";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { findPasswordResetToken, resetTokenStatus, RESET_TOKEN_MINUTES } from "@/lib/password-reset";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reset password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const row = findPasswordResetToken(token);
  const status = resetTokenStatus(row);
  const user = await getCurrentUser();
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col px-4 py-10 sm:px-6 lg:py-16">
        {row && status === "valid" ? (
          <section className="glass-panel rounded-[2.25rem] p-6 sm:p-9" aria-labelledby="reset-heading">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="eyebrow mb-2 mt-4">Password reset</p>
            <h1 id="reset-heading" className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Choose a <span className="font-brush font-normal text-fuchsia-300">new password.</span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/50">
              For <strong className="font-bold text-white/75">{row.email}</strong>. Use at least 8 characters. This link
              works once and expires after {RESET_TOKEN_MINUTES} minutes.
            </p>
            <div className="mt-7">
              <ResetPasswordForm token={token} />
            </div>
            <p className="mt-5 text-center text-sm text-white/50">
              <Link
                href="/login"
                className="font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white"
              >
                Back to log in
              </Link>
            </p>
          </section>
        ) : (
          <section className="glass-panel rounded-[2.25rem] p-6 sm:p-9" aria-labelledby="reset-invalid-heading">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-200">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="eyebrow mb-2 mt-4">Password reset</p>
            <h1 id="reset-invalid-heading" className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              This link is <span className="font-brush font-normal text-rose-300">expired or used.</span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/50">
              Password reset links work once and expire after {RESET_TOKEN_MINUTES} minutes. Request a new link and we will
              send you a fresh one.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/forgot-password" className="btn btn-primary">
                Request a new link
              </Link>
              <Link href="/login" className="btn btn-ghost">
                Back to log in
              </Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
