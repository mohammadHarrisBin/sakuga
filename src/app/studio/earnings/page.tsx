import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, CheckCircle2, Clock, ReceiptText, TrendingUp, Upload, Wallet } from "lucide-react";
import StudioShell from "@/components/StudioShell";
import PayoutForm from "@/components/PayoutForm";
import { requireUser } from "@/lib/auth";
import { getChannelByUserId, getEarningsForChannel } from "@/lib/episodes";
import { payoutsEnabled } from "@/lib/payments";
import { formatUsd } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Earnings — Creator Studio" };

export default async function EarningsPage() {
  const user = await requireUser("/studio/earnings");
  const channel = getChannelByUserId(user.id);
  if (!channel) notFound();
  const { summary, sales } = getEarningsForChannel(channel.id);
  const payoutsLive = payoutsEnabled();
  const payout = getDb()
    .prepare("SELECT payout_method AS method, payout_details AS details FROM channels WHERE id = ?")
    .get(channel.id) as { method: string; details: string };

  return (
    <StudioShell user={user}>
      <div className="space-y-7">
        <div>
          <p className="eyebrow mb-1.5">Earnings</p>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">Sales, fees, and your 88%</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-white/50">
            Every paid episode is a one-time purchase. Sakuga keeps 12% of each sale as a platform fee. The rest is yours.
            Free episodes do not create a sale.
          </p>
        </div>

        <section aria-label="Earnings summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <div className="card relative overflow-hidden p-4 sm:p-5">
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-400/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Net to you <span className="hidden sm:inline">(88%)</span></p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{formatUsd(summary.netCents)}</p>
                <p className="mt-1.5 text-xs text-white/45">Your share after fees</p>
              </div>
              <span className="hidden h-9 w-9 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-200 sm:grid sm:h-10 sm:w-10"><Wallet className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Gross sales</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{formatUsd(summary.grossCents)}</p>
                <p className="mt-1.5 text-xs text-white/45">What fans paid</p>
              </div>
              <span className="hidden h-9 w-9 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200 sm:grid sm:h-10 sm:w-10"><TrendingUp className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Sakuga fee <span className="hidden sm:inline">(12%)</span></p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{formatUsd(summary.feeCents)}</p>
                <p className="mt-1.5 text-xs text-white/45">Platform cut, shown per sale</p>
              </div>
              <span className="hidden h-9 w-9 place-items-center rounded-2xl bg-amber-400/15 text-amber-200 sm:grid sm:h-10 sm:w-10"><Banknote className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Paid sales</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{summary.sales}</p>
                <p className="mt-1.5 text-xs text-white/45">One-time purchases</p>
              </div>
              <span className="hidden h-9 w-9 place-items-center rounded-2xl bg-cyan-500/15 text-cyan-200 sm:grid sm:h-10 sm:w-10"><ReceiptText className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            </div>
          </div>
        </section>

        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
            payoutsLive
              ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-50"
              : "border-amber-300/25 bg-amber-400/[0.08] text-amber-50"
          }`}
        >
          <span className="flex items-start gap-2.5">
            {payoutsLive ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            )}
            <span>
              {payoutsLive
                ? "Payouts are enabled. Cashouts are reviewed before they are sent."
                : "Payouts coming soon. Sales and balances are recorded now; cashouts through Stripe or PayPal are not connected yet."}
            </span>
          </span>
          <span className="badge border border-white/15 bg-black/20 text-white/75">{payoutsLive ? "Payouts on" : "Payouts coming soon"}</span>
        </div>

        <section className="card overflow-hidden" aria-labelledby="sales-history-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <p className="eyebrow mb-1">Ledger</p>
              <h2 id="sales-history-heading" className="text-base font-extrabold text-white">Sales history</h2>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold text-white/40">{sales.length} {sales.length === 1 ? "sale" : "sales"} · amounts in USD</span>
              {sales.length > 0 && <p className="mt-1 text-[11px] font-semibold text-fuchsia-200/70 sm:hidden">Swipe sideways for amounts →</p>}
            </div>
          </div>

          {sales.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200"><ReceiptText className="h-6 w-6" aria-hidden="true" /></span>
              <h3 className="mt-4 text-lg font-extrabold text-white">No sales yet</h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-white/50">
                Upload a paid episode to start earning. Free episodes are free for everyone; paid episodes are buy-once with
                a 12% Sakuga fee.
              </p>
              <Link href="/studio/upload" className="btn btn-primary mt-5"><Upload className="h-4 w-4" aria-hidden="true" /> Upload a paid episode</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/40">
                    <th scope="col" className="px-5 py-3.5">Episode</th>
                    <th scope="col" className="px-4 py-3.5">Buyer</th>
                    <th scope="col" className="px-4 py-3.5">Date</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Sale</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Sakuga 12%</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Net to you</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {sales.map((sale) => (
                    <tr key={sale.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-white">{sale.episodeTitle}</p>
                        <p className="mt-0.5 text-xs text-white/40">{sale.showTitle} · {sale.provider === "seed" ? "Demo sale" : sale.provider === "test" ? "Test mode" : sale.provider === "stripe" ? "Stripe" : sale.provider}</p>
                      </td>
                      <td className="px-4 py-3.5 text-white/65">{sale.buyerName}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-white/50">{formatDate(sale.paidAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-white/80">{formatUsd(sale.amountCents)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-amber-200/85">−{formatUsd(sale.platformFeeCents)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-extrabold tabular-nums text-emerald-300">{formatUsd(sale.netCents)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-white/10 bg-white/[0.02] text-sm font-extrabold">
                    <td className="px-5 py-3.5 text-white" colSpan={3}>Totals</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-white">{formatUsd(summary.grossCents)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-amber-200">−{formatUsd(summary.feeCents)}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-emerald-300">{formatUsd(summary.netCents)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <PayoutForm method={payout.method} details={payout.details} payoutsLive={payoutsLive} />
      </div>
    </StudioShell>
  );
}
