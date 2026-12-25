import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import Header from "./Header";
import Footer from "./Footer";
import StudioTabs from "./StudioTabs";
import type { CurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";

export default function StudioShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;
  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-1.5">Creator Studio</p>
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {user.channel.name}
              <Link
                href={`/c/${user.channel.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-bold normal-case tracking-normal text-white/55 transition hover:border-white/20 hover:text-white"
              >
                View channel <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </h1>
          </div>
          <Link href="/studio/upload" className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" /> New episode
          </Link>
        </div>

        <div className="mt-6 border-b border-white/[0.07] pb-4">
          <StudioTabs />
        </div>

        <div className="mt-8">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
