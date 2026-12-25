import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { CheckCircle2, Play, Wallet } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthForm from "@/components/AuthForm";
import DemoAccounts from "@/components/DemoAccounts";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { DEMO_ACCOUNTS } from "@/lib/site";
import { safeNextPath } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Log in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const sp = await searchParams;
  const next = sp.next ? safeNextPath(sp.next, "") : "";
  const user = await getCurrentUser();
  if (user) redirect(next || "/");
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(null)} />
      <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-7 px-4 py-9 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:px-8 lg:py-14">
        <section className="relative hidden min-h-[580px] overflow-hidden rounded-[2.25rem] border border-white/12 lg:block" aria-label="Sakuga">
          <img src="/demo/art/crimson-static.svg" alt="" width={1200} height={800} decoding="async" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[68%_center]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07040d] via-[#07040d]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07040d]/70 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-9">
            <p className="font-jp text-xs font-bold tracking-[0.32em] text-white/75">紅蓮の残響</p>
            <p className="mt-2 font-brush text-5xl leading-[0.95] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.7)]">
              WELCOME
              <br />
              BACK.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              Your library, your purchases, and your creator studio are waiting on the other side.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold text-white/70">
              <span className="badge badge-soft backdrop-blur-md"><Play className="h-3 w-3" aria-hidden="true" /> Watch &amp; keep a library</span>
              <span className="badge badge-soft backdrop-blur-md"><Wallet className="h-3 w-3" aria-hidden="true" /> 88% to creators</span>
            </div>
          </div>
        </section>

        <section className="glass-panel flex flex-col justify-center rounded-[2.25rem] p-6 sm:p-9 lg:p-10">
          <p className="eyebrow mb-2">Welcome back</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Log in to <span className="font-brush font-normal text-fuchsia-300">Sakuga</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            One account for watching, buying, and creating. Every account can also be a creator.
          </p>
          {sp.reset === "1" && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-50"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              <span>Password updated. Log in with your new password.</span>
            </div>
          )}
          <div className="mt-7">
            <AuthForm mode="login" next={next} />
          </div>

          <DemoAccounts accounts={DEMO_ACCOUNTS} />
        </section>
      </main>
      <Footer />
    </div>
  );
}
