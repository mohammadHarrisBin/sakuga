import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, Clock, Lock, ShieldCheck, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CheckoutClient from "@/components/CheckoutClient";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedEpisode, getPurchase } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { formatDuration } from "@/lib/duration";
import { calculateSplit, formatUsd } from "@/lib/pricing";
import { paymentMode } from "@/lib/stripe";
import { ageRatingLabel } from "@/lib/site";
import { excerpt, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Checkout", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ episodeId: string }>;
  searchParams: Promise<{ canceled?: string }>;
};

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { episodeId } = await params;
  const sp = await searchParams;
  const user = await getCurrentUser();
  const nextPath = `/checkout/${episodeId}`;
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);

  const episode = getPublishedEpisode(episodeId);
  if (!episode) notFound();

  const isOwner = user.channel.id === episode.channelId;
  const purchase = getPurchase(user.id, episode.id);
  if (episode.priceCents <= 0 || isOwner) redirect(`/watch/${episode.id}`);
  if (purchase?.status === "paid") redirect(`/watch/${episode.id}?purchased=1`);

  const mode = paymentMode();
  const split = calculateSplit(episode.priceCents);
  const style = { "--accent": episode.accent, "--accent-2": episode.accent2 } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link href={`/watch/${episode.id}`} className="inline-flex items-center gap-2 text-xs font-bold text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to episode
        </Link>

        <div className="mt-5 max-w-2xl">
          <p className="eyebrow mb-2">Secure checkout</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Unlock <span className="mt-1 block font-brush font-normal leading-[1.05] text-fuchsia-300 sm:mt-0 sm:inline sm:leading-none">{episode.title}</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55">
            One payment. Permanent access. 88% of your purchase goes straight to {episode.channelName}.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          <div className="space-y-5">
            <section className="card overflow-hidden" aria-label="Order summary">
              <div className="grid sm:grid-cols-[240px_1fr]">
                <div className="relative aspect-video overflow-hidden bg-black/40 sm:aspect-auto sm:min-h-[190px]">
                  <img src={episode.coverUrl} alt={`${episode.title} cover art`} width={640} height={360} decoding="async" sizes="(min-width: 1024px) 288px, 100vw" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent sm:bg-gradient-to-r" />
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-accent">{episode.genre}</span>
                    <span className="badge badge-soft">{ageRatingLabel(episode.ageRating)}</span>
                    <span className="badge badge-soft"><Clock className="h-3 w-3" aria-hidden="true" /> {formatDuration(episode.durationSeconds)}</span>
                  </div>
                  <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.16em] text-white/40">{episode.showTitle}</p>
                  <h2 className="mt-1 text-xl font-extrabold leading-tight tracking-tight text-white">{episode.title}</h2>
                  <div className="mt-3 flex items-center gap-2.5">
                    <span
                      className="grid h-8 w-8 place-items-center rounded-full text-[10px] font-extrabold text-white ring-2 ring-white/10"
                      style={{ background: episode.channelAvatarColor }}
                      aria-hidden="true"
                    >
                      {initials(episode.channelName)}
                    </span>
                    <Link href={`/c/${episode.channelSlug}`} className="text-xs font-bold text-white/65 underline-offset-2 hover:text-white hover:underline">
                      {episode.channelName}
                    </Link>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-white/45">{excerpt(episode.description, 155)}</p>
                </div>
              </div>
              <div className="border-t border-white/10 px-5 py-4">
                <dl className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4 text-white/55">
                    <dt>Episode (buy once)</dt>
                    <dd className="font-semibold text-white/85">{formatUsd(split.grossCents)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-white/55">
                    <dt>Subscription</dt>
                    <dd className="font-semibold text-emerald-300">None</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-2.5 text-base">
                    <dt className="font-extrabold text-white">Total today</dt>
                    <dd className="font-extrabold text-white">{formatUsd(split.grossCents)}</dd>
                  </div>
                </dl>
                <p className="mt-3 flex items-center gap-2 text-[11px] text-white/35">
                  <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                  Creator receives {formatUsd(split.netCents)} after Sakuga&apos;s 12% fee ({formatUsd(split.feeCents)}).
                </p>
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-extrabold text-white">What you get</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-white/55">
                <li className="flex items-start gap-2.5"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" aria-hidden="true" /> Permanent access to this episode in your library</li>
                <li className="flex items-start gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" aria-hidden="true" /> Watch as often as you like. No ads at launch</li>
                <li className="flex items-start gap-2.5"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" aria-hidden="true" /> Direct support for an independent creator</li>
              </ul>
            </section>
          </div>

          <div className="space-y-4">
            <CheckoutClient
              episodeId={episode.id}
              priceCents={episode.priceCents}
              mode={mode}
              canceled={sp.canceled === "1"}
              nextPath={nextPath}
            />
            <div className="card p-5 text-xs leading-relaxed text-white/45">
              <p className="flex items-center gap-2 font-extrabold text-white/70">
                <Lock className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> How checkout works
              </p>
              <p className="mt-2">
                {mode === "test"
                  ? "Sakuga is running in test mode because no Stripe keys are configured. Clicking pay records a simulated purchase, marks the episode as owned, and records the sale and creator earnings. No card is charged."
                  : "Sakuga uses Stripe Checkout for real payments. After Stripe confirms payment, the episode unlocks and the sale is recorded for the creator."}{" "}
                By continuing you agree to the{" "}
                <Link href="/terms" className="underline underline-offset-2 hover:text-white/70">Terms</Link>.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
