import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import Header from "./Header";
import Footer from "./Footer";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { LEGAL_LINKS } from "@/lib/site";

export default async function LegalShell({
  eyebrow = "Legal",
  title,
  intro,
  updated = "December 19, 2026",
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  updated?: string;
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;
  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="card overflow-hidden">
          <div className="relative border-b border-white/10 p-7 sm:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-600/25 blur-[70px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-44 w-44 rounded-full bg-rose-500/15 blur-[70px]" />
            <p className="eyebrow relative mb-2">{eyebrow}</p>
            <h1 className="relative text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">{title}</h1>
            <p className="relative mt-2 text-xs font-semibold text-white/40">Last updated: {updated}</p>
            {intro && <p className="relative mt-4 max-w-2xl text-sm leading-relaxed text-white/60 sm:text-[15px]">{intro}</p>}
          </div>
          <article className="prose-legal p-7 sm:p-10">{children}</article>
        </div>

        <nav aria-label="Legal documents" className="mt-5 flex flex-wrap gap-2">
          {LEGAL_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-white/60 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="mt-4 text-xs leading-relaxed text-white/35">
          Questions about these documents? Email <span className="font-semibold text-white/55">support@sakuga.example</span>.
          Replace this placeholder address with the owner&apos;s real contact before launch.
        </p>
      </main>
      <Footer />
    </div>
  );
}
