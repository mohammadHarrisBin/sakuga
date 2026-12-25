import type { CSSProperties } from "react";
import Link from "next/link";
import { BookOpen, Flag, LifeBuoy, Mail, ReceiptText, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Contact & support",
  description: "Get help with your Sakuga account, playback, purchases, uploads, reports, or takedown requests.",
  path: "/contact",
});

export default async function ContactPage() {
  const user = await getCurrentUser();
  const style = { "--accent": "#7c3aed", "--accent-2": "#db2777" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <section className="relative overflow-hidden rounded-[2.25rem] border border-white/12 bg-[#0b0614] p-7 sm:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-600/25 blur-[100px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-violet-600/25 blur-[100px]" />
          <div className="relative z-10 max-w-2xl">
            <p className="eyebrow mb-3 flex items-center gap-2 text-fuchsia-200/80">
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" /> Contact &amp; support
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
              Need a hand?
              <span className="block font-brush font-normal leading-[1.1] text-fuchsia-200">We read every message.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-white/65">
              Questions about your account, a purchase, an upload, or something you saw on Sakuga? Email the support team.
              Include your account email and the page link when you can.
            </p>

            <div id="support-email" className="mt-7 rounded-2xl border border-amber-300/25 bg-amber-400/10 p-4 sm:p-5">
              <p className="flex items-start gap-2.5 text-sm leading-relaxed text-amber-50">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                <span>
                  <strong className="font-extrabold">Placeholder address.</strong>{" "}
                  <span className="font-mono text-[13px]">{SUPPORT_EMAIL}</span> is a placeholder until the owner sets up a
                  real support inbox. It is listed in README.md and docs/DEPLOY.md so it is easy to replace before launch.
                </span>
              </p>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="btn btn-light mt-4">
                <Mail className="h-4 w-4" aria-hidden="true" /> Email {SUPPORT_EMAIL}
              </a>
            </div>
          </div>
        </section>

        <section aria-labelledby="support-topics-heading" className="mt-14">
          <p className="eyebrow mb-2">Common topics</p>
          <h2 id="support-topics-heading" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Where to start
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Mail,
                title: "Account and login",
                text: "Forgot your password? Use the Forgot password link on the login page. A reset link works once and expires in 30 minutes.",
                href: "/forgot-password",
                linkLabel: "Reset your password",
              },
              {
                icon: ReceiptText,
                title: "Purchases and library",
                text: "Paid episodes are buy-once. After payment, the episode stays in your library. Tell us your account email and the episode title if it is missing.",
                href: "/library",
                linkLabel: "Open your library",
              },
              {
                icon: Flag,
                title: "Report an episode",
                text: "Use the Report button on the watch page for copyright, safety, or misleading content. Reports go to the review team.",
                href: "/browse",
                linkLabel: "Find the episode",
              },
              {
                icon: BookOpen,
                title: "Creators and uploads",
                text: "Uploads must be your own work and at most 25 minutes long. See upload rules, payouts, and the Creator Agreement for details.",
                href: "/studio",
                linkLabel: "Open Creator Studio",
              },
            ].map((topic) => (
              <div key={topic.title} className="card flex flex-col items-start p-5 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-violet-500/20 text-fuchsia-200 ring-1 ring-white/10">
                  <topic.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-white">{topic.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-white/50">{topic.text}</p>
                <Link href={topic.href} className="mt-4 text-xs font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white">
                  {topic.linkLabel}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="card mt-10 p-6 sm:p-8" aria-labelledby="rights-heading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <h2 id="rights-heading" className="text-lg font-extrabold text-white">Copyright and takedown requests</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-white/55">
                If your work was uploaded without permission, use the takedown request form. It asks for the link, the
                original work, and a short description so the review team can act quickly.
              </p>
            </div>
            <Link href="/takedown" className="btn btn-ghost shrink-0">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Takedown request form
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
