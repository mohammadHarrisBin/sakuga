import Link from "next/link";
import Logo from "./Logo";
import { LEGAL_LINKS } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-white/[0.06] bg-[#05030a]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-500/50 to-transparent" />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-white/50">
            Indie anime, straight from the people who made it. Creators keep 88% of every paid sale. Fans keep every
            episode they buy.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/55">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> No ads at launch
          </p>
        </div>
        <div>
          <h3 className="eyebrow">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/55">
            <li><Link href="/browse" className="transition hover:text-white">Browse episodes</Link></li>
            <li><Link href="/browse?price=free" className="transition hover:text-white">Free to watch</Link></li>
            <li><Link href="/creators" className="transition hover:text-white">Creators</Link></li>
            <li><Link href="/about" className="transition hover:text-white">About Sakuga</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow">For creators</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/55">
            <li><Link href="/studio" className="transition hover:text-white">Creator Studio</Link></li>
            <li><Link href="/studio/upload" className="transition hover:text-white">Upload an episode</Link></li>
            <li><Link href="/studio/earnings" className="transition hover:text-white">Earnings &amp; payouts</Link></li>
            <li><Link href="/creator-agreement" className="transition hover:text-white">Creator Agreement</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow">Trust &amp; safety</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/55">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-white">{l.label}</Link>
              </li>
            ))}
            <li><Link href="/contact" className="transition hover:text-white">Contact &amp; support</Link></li>
            <li><Link href="/library" className="transition hover:text-white">Your library</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.05]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© 2026 Sakuga. All demo shows, characters, artwork, and clips are original to this project.</p>
          <p>12% platform fee on paid sales · Buy once, watch forever</p>
        </div>
      </div>
    </footer>
  );
}
