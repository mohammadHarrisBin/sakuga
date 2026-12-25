import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FileVideo,
  ReceiptText,
  Sparkles,
  Upload,
  Wallet,
} from "lucide-react";
import StudioShell from "@/components/StudioShell";
import ViewsChart from "@/components/ViewsChart";
import { requireUser } from "@/lib/auth";
import { getStudioOverview, type EpisodeStatus } from "@/lib/episodes";
import { formatWatchHours } from "@/lib/analytics";
import { formatUsd } from "@/lib/pricing";
import { compactNumber, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Creator Studio", robots: { index: false, follow: false } };

function statusBadge(status: EpisodeStatus) {
  if (status === "published") return <span className="badge border border-emerald-300/25 bg-emerald-400/15 text-emerald-200">Published</span>;
  if (status === "draft") return <span className="badge border border-amber-300/25 bg-amber-400/10 text-amber-200">Draft</span>;
  if (status === "removed") return <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-200">Taken down</span>;
  return <span className="badge badge-soft">Deleted</span>;
}

export default async function StudioDashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("/studio");
  const overview = getStudioOverview(user.id);
  if (!overview) notFound();
  const { totals, recentSales, channel, analytics } = overview;
  const workLine = [
    `${totals.published} published`,
    totals.drafts > 0 ? `${totals.drafts} ${totals.drafts === 1 ? "draft" : "drafts"}` : null,
    totals.removed > 0 ? `${totals.removed} taken down` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <StudioShell user={user}>
      <div className="space-y-7">
        {sp.welcome === "1" && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3.5 text-sm text-emerald-50">
            <span className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              Your creator channel <strong className="font-extrabold">{channel.name}</strong> is ready. Upload your first
              episode to go live.
            </span>
            <Link href="/studio/upload" className="btn btn-light btn-sm shrink-0">Upload an episode</Link>
          </div>
        )}

        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {sp.welcome === "1" ? `Welcome to Sakuga, ${user.displayName}.` : `Welcome back, ${user.displayName}.`}
          </h2>
          <p className="mt-1.5 text-sm text-white/50">Real views, watch time, and sales for your channel.</p>
        </div>

        <section aria-label="Creator analytics summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <div className="card relative overflow-hidden p-4 sm:p-5">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-cyan-400/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Total views</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{compactNumber(analytics.totalViews)}</p>
                <p className="mt-1.5 text-xs text-white/45">Counted when playback starts</p>
              </div>
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-200 sm:grid sm:h-10 sm:w-10"><Eye className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Watch hours</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{formatWatchHours(analytics.totalWatchSeconds)}</p>
                <p className="mt-1.5 text-xs text-white/45">Active playback time</p>
              </div>
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-2xl bg-violet-500/15 text-violet-200 sm:grid sm:h-10 sm:w-10"><Clock className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Paid sales</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{analytics.totalSales}</p>
                <p className="mt-1.5 text-xs text-white/45">{analytics.totalSales === 1 ? "One-time purchase" : "One-time purchases"}</p>
              </div>
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200 sm:grid sm:h-10 sm:w-10"><ReceiptText className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card relative overflow-hidden p-4 sm:p-5">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-400/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Revenue after 12% cut</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{formatUsd(analytics.netCents)}</p>
                <p className="mt-1.5 text-xs text-white/45">Gross {formatUsd(analytics.grossCents)} · fee {formatUsd(analytics.feeCents)}</p>
              </div>
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-200 sm:grid sm:h-10 sm:w-10"><Wallet className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
          <ViewsChart series={analytics.series} />

          <div className="space-y-6">
            <section className="card overflow-hidden" aria-labelledby="studio-sales-heading">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                <div>
                  <p className="eyebrow mb-1">Money in</p>
                  <h2 id="studio-sales-heading" className="text-base font-extrabold text-white">Recent sales</h2>
                </div>
                <Link href="/studio/earnings" className="text-xs font-bold text-fuchsia-200 hover:text-white">Earnings</Link>
              </div>
              {recentSales.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <ReceiptText className="mx-auto h-6 w-6 text-white/25" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-bold text-white/70">No paid sales yet</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/40">Publish a paid episode and set your price. Sales will show up here.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {recentSales.map((sale) => (
                    <li key={sale.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{sale.episodeTitle}</p>
                        <p className="mt-0.5 truncate text-xs text-white/40">{sale.buyerName} · {formatDate(sale.paidAt)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold text-emerald-300">+{formatUsd(sale.netCents)}</p>
                        <p className="text-[10px] text-white/35">of {formatUsd(sale.amountCents)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5" aria-labelledby="studio-next-heading">
              <h2 id="studio-next-heading" className="text-base font-extrabold text-white">Keep going</h2>
              <div className="mt-3.5 grid gap-2.5">
                <Link href="/studio/upload" className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm font-bold text-white/80 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white">
                  <Upload className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> Upload a new episode
                </Link>
                <Link href="/studio/earnings" className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm font-bold text-white/80 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white">
                  <Wallet className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> Review sales &amp; payouts
                </Link>
                <Link href="/creator-agreement" className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm font-bold text-white/80 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white">
                  <BookOpen className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> Creator Agreement
                </Link>
              </div>
              <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-white/35">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                Every account on Sakuga is a creator account. Share your channel link so fans can follow you.
              </p>
            </section>
          </div>
        </div>

        <section className="card overflow-hidden" aria-labelledby="studio-episodes-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <p className="eyebrow mb-1">Your work</p>
              <h2 id="studio-episodes-heading" className="text-base font-extrabold text-white sm:text-lg">Episode performance</h2>
              <p className="mt-1 text-xs text-white/40">{workLine}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-white/40">Sorted by views</span>
              <Link href="/studio/episodes" className="btn btn-ghost btn-sm">All episodes <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
          </div>

          {analytics.episodes.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200"><FileVideo className="h-6 w-6" aria-hidden="true" /></span>
              <h3 className="mt-4 text-lg font-extrabold text-white">No episodes yet</h3>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/50">
                Upload your first episode. It can be up to 25 minutes long, free or paid. You keep 88% of paid sales.
              </p>
              <Link href="/studio/upload" className="btn btn-primary mt-5"><Upload className="h-4 w-4" aria-hidden="true" /> Upload your first episode</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/40">
                    <th scope="col" className="px-5 py-3.5">Episode</th>
                    <th scope="col" className="px-4 py-3.5">Status</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Views</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Watch time</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Sales</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Gross</th>
                    <th scope="col" className="px-5 py-3.5 text-right">After 12% cut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {analytics.episodes.map((ep) => (
                    <tr key={ep.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-3.5">
                        <Link
                          href={ep.status === "published" ? `/watch/${ep.id}` : "/studio/episodes"}
                          className="font-bold text-white hover:text-fuchsia-200"
                        >
                          {ep.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-white/40">{ep.showTitle}</p>
                      </td>
                      <td className="px-4 py-3.5">{statusBadge(ep.status)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold tabular-nums text-white">{ep.views.toLocaleString("en-US")}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white/70">{formatWatchHours(ep.watchSeconds)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white/70">{ep.sales}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white/70">{formatUsd(ep.grossCents)}</td>
                      <td className={`whitespace-nowrap px-5 py-3.5 text-right font-extrabold tabular-nums ${ep.netCents > 0 ? "text-emerald-300" : "text-white/35"}`}>{formatUsd(ep.netCents)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-white/10 bg-white/[0.02] text-sm font-extrabold">
                    <td className="px-5 py-3.5 text-white" colSpan={2}>Totals</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white">{analytics.totalViews.toLocaleString("en-US")}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white/80">{formatWatchHours(analytics.totalWatchSeconds)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white">{analytics.totalSales}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white">{formatUsd(analytics.grossCents)}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-emerald-300">{formatUsd(analytics.netCents)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {analytics.episodes.length > 0 && (
            <p className="border-t border-white/10 px-5 py-3 text-[11px] text-white/35 sm:hidden">Swipe sideways to see all columns →</p>
          )}
        </section>
      </div>
    </StudioShell>
  );
}
