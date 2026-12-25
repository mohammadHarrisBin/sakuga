import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { CheckCircle2, Clapperboard, Wallet } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { safeNextPath } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create your account", robots: { index: false, follow: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next ? safeNextPath(sp.next, "") : "";
  const user = await getCurrentUser();
  if (user) redirect(next || "/studio");
  const style = { "--accent": "#22d3ee", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(null)} />
      <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-7 px-4 py-9 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-stretch lg:px-8 lg:py-14">
        <section className="glass-panel flex flex-col justify-center rounded-[2.25rem] p-6 sm:p-9 lg:p-10">
          <p className="eyebrow mb-2">Join Sakuga</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            One account.
            <span className="block font-brush text-4xl font-normal leading-[1.1] text-cyan-200 sm:text-[2.8rem]">Watch and create.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/50">
            Fans get a library and fast checkout. Creators get a channel, a studio, and 88% of every paid sale. You can do
            both with the same login.
          </p>
          <div className="mt-7">
            <AuthForm mode="signup" next={next} />
          </div>
          <p className="mt-5 text-center text-[11px] leading-relaxed text-white/35">
            By creating an account you agree to the{" "}
            <a href="/terms" className="underline underline-offset-2 hover:text-white/60">Terms of Service</a> and{" "}
            <a href="/privacy" className="underline underline-offset-2 hover:text-white/60">Privacy Policy</a>. Uploading
            episodes is also covered by the{" "}
            <a href="/creator-agreement" className="underline underline-offset-2 hover:text-white/60">Creator Agreement</a>.
          </p>
        </section>

        <section className="relative hidden min-h-[600px] overflow-hidden rounded-[2.25rem] border border-white/12 lg:block" aria-label="Creator Studio">
          <img src="/demo/art/neon-reverie.svg" alt="" width={1200} height={800} decoding="async" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[68%_center]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07040d] via-[#07040d]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07040d]/75 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-9">
            <p className="font-jp text-xs font-bold tracking-[0.32em] text-white/75">電脳の夢</p>
            <p className="mt-2 font-brush text-[2.9rem] leading-[0.95] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.7)]">
              YOUR WORK.
              <br />
              YOUR PRICE.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-white/70">
              <li className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 text-cyan-300" aria-hidden="true" /> Upload episodes up to 25 minutes</li>
              <li className="flex items-center gap-2.5"><Clapperboard className="h-4 w-4 text-cyan-300" aria-hidden="true" /> Free, or your own price from $0.99</li>
              <li className="flex items-center gap-2.5"><Wallet className="h-4 w-4 text-cyan-300" aria-hidden="true" /> You keep 88% of every paid sale</li>
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
