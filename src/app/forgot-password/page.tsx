import type { CSSProperties } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ForgotPasswordForm } from "@/components/PasswordResetForms";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { mailProvider } from "@/lib/mail";
import { RESET_TOKEN_MINUTES } from "@/lib/password-reset";

export const dynamic = "force-dynamic";
export const metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(null)} />
      <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col px-4 py-10 sm:px-6 lg:py-16">
        <section className="glass-panel rounded-[2.25rem] p-6 sm:p-9" aria-labelledby="forgot-heading">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="eyebrow mb-2 mt-4">Account help</p>
          <h1 id="forgot-heading" className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Forgot your <span className="font-brush font-normal text-fuchsia-300">password?</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            Enter the email on your Sakuga account. We will send a single-use link that expires in {RESET_TOKEN_MINUTES}{" "}
            minutes so you can choose a new password.
          </p>
          <div className="mt-7">
            <ForgotPasswordForm logMode={mailProvider() === "log"} />
          </div>
          <p className="mt-5 text-center text-sm text-white/50">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white"
            >
              Back to log in
            </Link>
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
