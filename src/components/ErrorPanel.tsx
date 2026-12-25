"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { AlertCircle, Compass, Home, LifeBuoy, RotateCcw } from "lucide-react";

/** Friendly error screen. Shows the request id so the owner can find the matching log line. */
export default function ErrorPanel({
  requestId,
  digest,
  onRetry,
}: {
  requestId: string;
  digest?: string;
  onRetry?: () => void;
}) {
  const style = { "--accent": "#f43f5e", "--accent-2": "#8b5cf6" } as CSSProperties;
  const shownId = requestId || "unavailable";

  return (
    <div className="page-glow flex min-h-screen flex-col items-center justify-center px-4 py-16" style={style}>
      <div className="glass-panel relative w-full max-w-xl overflow-hidden rounded-[2.25rem] px-6 py-10 text-center shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)] sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-rose-500/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="relative">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/15 text-rose-200 ring-1 ring-rose-300/20">
            <AlertCircle className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="eyebrow mb-3 mt-5 text-rose-200/80">500 · Unexpected error</p>
          <h1 className="text-3xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-4xl">
            Cut! Something broke
            <span className="block font-brush text-4xl font-normal leading-[1.1] text-rose-300 sm:text-5xl">
              in the edit bay.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/55">
            An unexpected error stopped this page. Try again. If it keeps happening, contact support and include the
            request ID below so we can find the log line.
          </p>
          <div
            className="mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-white/12 bg-black/30 px-4 py-2.5 font-mono text-xs text-white/70"
            role="status"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Request ID</span>
            <span data-testid="error-request-id" className="select-all font-semibold text-rose-100">
              {shownId}
            </span>
          </div>
          {digest && (
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/30">Reference: {digest}</p>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {onRetry && (
              <button type="button" onClick={onRetry} className="btn btn-light">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
              </button>
            )}
            <Link href="/" className="btn btn-ghost">
              <Home className="h-4 w-4" aria-hidden="true" /> Back home
            </Link>
            <Link href="/browse" className="btn btn-ghost">
              <Compass className="h-4 w-4" aria-hidden="true" /> Browse
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Contact support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
