import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  Lock,
  Pencil,
  Play,
  Shield,
  Sparkles,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeCard from "@/components/EpisodeCard";
import VideoPlayer from "@/components/VideoPlayer";
import LibraryButton from "@/components/LibraryButton";
import ReportButton from "@/components/ReportButton";
import ShareButton from "@/components/ShareButton";
import { getCurrentUser, viewerFromUser } from "@/lib/auth";
import {
  canViewEpisode,
  getEpisodeById,
  getPurchase,
  getUpNextEpisodes,
  getWatchProgress,
  isInLibrary,
} from "@/lib/episodes";
import { resumePosition } from "@/lib/progress";
import { absoluteUrl, pageMetadata, serializeJsonLd, videoObjectJsonLd } from "@/lib/seo";
import { bunnyEmbedUrl } from "@/lib/storage";
import { toHeaderUser } from "@/lib/header-user";
import { formatDuration } from "@/lib/duration";
import { formatUsd } from "@/lib/pricing";
import { ageRatingLabel } from "@/lib/site";
import { compactNumber, excerpt, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ purchased?: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const episode = getEpisodeById(id);
  if (!episode || episode.status === "deleted") return { title: "Episode not found", robots: { index: false, follow: false } };
  if (episode.ownerSuspendedAt) return { title: "Episode not found", robots: { index: false, follow: false } };
  return pageMetadata({
    title: `${episode.title} — ${episode.showTitle}`,
    description: excerpt(episode.description, 180) || `Watch ${episode.title} from ${episode.showTitle} on Sakuga.`,
    path: `/watch/${episode.id}`,
    image: `/api/og/episode/${episode.id}`,
    imageAlt: `${episode.title} — cover art`,
    type: "video.episode",
    noIndex: episode.status !== "published",
  });
}

export default async function WatchPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const episode = getEpisodeById(id);
  if (!episode || episode.status === "deleted") notFound();

  const user = await getCurrentUser();
  const viewer = viewerFromUser(user);
  const purchase = user ? getPurchase(user.id, episode.id) : null;
  const allowed = canViewEpisode(episode, viewer, purchase);
  const isOwner = !!user && user.channel.id === episode.channelId;
  const isAdmin = user?.role === "admin";
  // Suspended creators' episodes do not exist for the public. Admins can still preview them.
  if (episode.ownerSuspendedAt && !isAdmin) notFound();
  // Hidden episodes (draft/removed) do not exist for the public.
  if (!allowed && episode.status !== "published") notFound();
  const owned = purchase?.status === "paid";
  const isFree = episode.priceCents <= 0;
  const previewOnly = episode.status !== "published";
  // Views are counted when playback starts (POST /api/episodes/[id]/view), not on page load.
  const views = episode.views;
  const saved = user ? isInLibrary(user.id, episode.id) : false;
  const progress = user ? getWatchProgress(user.id, episode.id) : null;
  const initialPosition =
    allowed && progress && !progress.completed
      ? resumePosition(progress.positionSeconds, progress.durationSeconds || episode.durationSeconds)
      : 0;
  const upNext = getUpNextEpisodes(episode, 4);
  const shareUrl = absoluteUrl(`/watch/${episode.id}`);
  // Structured data only for public, published episodes (not drafts, taken-down, or suspended previews).
  const jsonLd =
    episode.status === "published" && !episode.ownerSuspendedAt
      ? videoObjectJsonLd({
          name: episode.title,
          description: excerpt(episode.description, 160) || `Watch ${episode.title} from ${episode.showTitle} on Sakuga.`,
          path: `/watch/${episode.id}`,
          thumbnail: episode.coverUrl,
          uploadDate: episode.createdAt,
          durationSeconds: episode.durationSeconds,
          isFamilyFriendly: episode.ageRating === "all",
        })
      : null;

  const style = { "--accent": episode.accent, "--accent-2": episode.accent2 } as CSSProperties;
  const nextPath = `/watch/${episode.id}`;
  const checkoutNext = `/checkout/${episode.id}`;
  const buyHref = user ? checkoutNext : `/login?next=${encodeURIComponent(checkoutNext)}`;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />}
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
        <Link href={`/shows/${episode.showSlug}`} className="inline-flex items-center gap-2 text-xs font-bold text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {episode.showTitle}
        </Link>

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-7">
          <div className="min-w-0">
            {previewOnly && (
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {episode.status === "removed"
                    ? "This episode was taken down by an admin. Only admins can preview it. Creators cannot republish it."
                    : "Preview mode: this episode is not published yet. Only you and admins can open this page."}
                </span>
              </div>
            )}

            {sp.purchased === "1" && owned && !isFree && (
              <div role="status" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>Purchase complete. This episode is now in your library — watch it as often as you like.</span>
              </div>
            )}

            <div className="relative isolate">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 -z-10 rounded-[2rem] opacity-40 blur-2xl sm:-inset-5"
                style={{ background: `linear-gradient(110deg, ${episode.accent}, ${episode.accent2})` }}
              />
            <section
              aria-label="Episode player"
              className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_35px_90px_-35px_rgba(0,0,0,0.95)]"
            >
              {allowed ? (
                <VideoPlayer
                  key={episode.id}
                  episode={episode}
                  initialPosition={initialPosition}
                  loggedIn={!!user}
                  bunnyUrl={episode.videoProvider === "bunny" ? bunnyEmbedUrl(episode.videoKey) : null}
                />
              ) : (
                <>
                  <img src={episode.coverUrl} alt="" width={640} height={360} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl" aria-hidden="true" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/50" />
                  <div className="relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-6">
                    <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-white/12 bg-black/50 px-5 py-6 text-center shadow-2xl backdrop-blur-xl sm:px-7 sm:py-8">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500/30 to-violet-600/30 text-white ring-1 ring-white/15">
                        <Lock className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="eyebrow mt-3.5 text-fuchsia-200/80">Paid episode</p>
                      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-[1.7rem]">
                        {formatUsd(episode.priceCents)} <span className="text-base font-semibold text-white/50">· buy once</span>
                      </h2>
                      <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/55 sm:text-sm">
                        Buy this episode to unlock the player. It stays in your library forever, and 88% of your payment
                        goes to {episode.channelName}.
                      </p>
                      <Link href={buyHref} className="btn btn-primary btn-lg mt-5 w-full sm:w-auto">
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        {user ? `Buy for ${formatUsd(episode.priceCents)}` : "Log in to buy"}
                      </Link>
                      <p className="mt-2.5 text-[11px] text-white/35">Secure checkout · No subscription · Instant access</p>
                    </div>
                  </div>
                </>
              )}
            </section>
            </div>

            {(episode.videoProvider === "demo" || episode.videoProvider === "local") && allowed && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-white/35">
                {episode.videoProvider === "demo" ? (
                  <p>
                    Sample clip: this seeded demo episode uses short original footage ({formatDuration(episode.durationSeconds)}) to show the player flow.
                  </p>
                ) : (
                  <p>Playback is streamed through Sakuga with access checked on every request.</p>
                )}
                <p className="hidden items-center gap-x-1.5 gap-y-1 sm:flex" aria-label="Keyboard shortcuts">
                  <span className="mr-1 font-extrabold uppercase tracking-[0.12em] text-white/45">Shortcuts</span>
                  <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white/55">Space</kbd> play/pause
                  <kbd className="ml-1.5 rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white/55">←</kbd>
                  <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white/55">→</kbd> seek 5s
                  <kbd className="ml-1.5 rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white/55">F</kbd> fullscreen
                  <kbd className="ml-1.5 rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white/55">M</kbd> mute
                </p>
              </div>
            )}

            <div className="mt-5">
              <div className="flex flex-wrap items-center gap-2">
                {isFree ? (
                  <span className="badge badge-free">Free</span>
                ) : owned ? (
                  <span className="badge badge-accent"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> You own this episode</span>
                ) : (
                  <span className="badge badge-paid">{formatUsd(episode.priceCents)} · buy once</span>
                )}
                <span className="badge badge-soft">{ageRatingLabel(episode.ageRating)}</span>
                <span className="badge badge-soft">{episode.genre}</span>
                <span className="badge badge-soft"><Clock className="h-3 w-3" aria-hidden="true" /> {formatDuration(episode.durationSeconds)}</span>
                <span className="badge badge-soft"><Eye className="h-3 w-3" aria-hidden="true" /> {compactNumber(views)} views</span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.15rem]">
                {episode.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <Link href={`/c/${episode.channelSlug}`} className="group inline-flex items-center gap-3" aria-label={`Visit ${episode.channelName}'s channel`}>
                  <span
                    className="grid h-11 w-11 place-items-center rounded-full text-xs font-extrabold text-white ring-2 ring-white/15 transition group-hover:ring-white/40"
                    style={{ background: episode.channelAvatarColor }}
                    aria-hidden="true"
                  >
                    {initials(episode.channelName)}
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold text-white transition-colors group-hover:text-[color:var(--accent)]">
                      {episode.channelName}
                    </span>
                    <span className="mt-0.5 block text-xs text-white/45">Creator · view channel</span>
                  </span>
                </Link>

                {!allowed && (
                  <Link href={buyHref} className="btn btn-primary">
                    <Lock className="h-4 w-4" aria-hidden="true" /> Buy for {formatUsd(episode.priceCents)}
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <aside className="space-y-4">
            <div className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow mb-1">Episode</p>
                  <p className="text-sm font-extrabold text-white">{episode.showTitle}</p>
                </div>
                <span className="badge badge-accent">{episode.genre}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-white/60">{episode.description}</p>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                {!previewOnly ? (
                  <LibraryButton
                    episodeId={episode.id}
                    initiallySaved={saved}
                    loggedIn={!!user}
                    nextPath={nextPath}
                    size="sm"
                  />
                ) : (
                  <span className="text-xs font-semibold text-amber-200/80">Library is available after publishing.</span>
                )}
                {!previewOnly && <ReportButton episodeId={episode.id} episodeTitle={episode.title} loggedIn={!!user} />}
                {!previewOnly && <ShareButton url={shareUrl} title={episode.title} />}
                {isOwner && episode.status !== "removed" && (
                  <Link href={`/studio/episodes/${episode.id}/edit`} className="btn btn-ghost btn-sm">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                  </Link>
                )}
                {isAdmin && episode.status === "removed" && (
                  <Link href="/admin" className="btn btn-ghost btn-sm">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" /> Admin
                  </Link>
                )}
              </div>
            </div>

            {!isFree && !owned && (
              <div className="card border-fuchsia-300/20 p-5">
                <p className="eyebrow mb-1.5 text-fuchsia-200/80">Get permanent access</p>
                <p className="text-sm leading-relaxed text-white/55">
                  One payment of <strong className="font-extrabold text-white">{formatUsd(episode.priceCents)}</strong>. No
                  subscription. Watch on any device, as often as you like.
                </p>
                <Link href={buyHref} className="btn btn-primary mt-4 w-full">
                  <Lock className="h-4 w-4" aria-hidden="true" /> Buy for {formatUsd(episode.priceCents)}
                </Link>
                <ul className="mt-4 space-y-2 text-xs text-white/45">
                  <li className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> Stays in your library</li>
                  <li className="flex items-center gap-2"><Shield className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> 88% goes to the creator</li>
                  <li className="flex items-center gap-2"><Play className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> No ads at launch</li>
                </ul>
              </div>
            )}

            {isFree && (
              <div className="card p-5">
                <p className="eyebrow mb-1.5 text-emerald-200/80">Free episode</p>
                <p className="text-sm leading-relaxed text-white/55">
                  This episode is free for everyone. No ads, no catch. If you enjoy it, add it to your library and follow{" "}
                  <Link href={`/c/${episode.channelSlug}`} className="font-bold text-white underline decoration-white/30 underline-offset-2 hover:text-fuchsia-200">
                    {episode.channelName}
                  </Link>
                  .
                </p>
              </div>
            )}
          </aside>
        </div>

        {upNext.length > 0 && (
          <section className="mt-14" aria-labelledby="up-next-heading">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">More from {episode.showTitle}</p>
                <h2 id="up-next-heading" className="text-2xl font-extrabold tracking-tight text-white sm:text-[1.7rem]">
                  Up next
                </h2>
              </div>
              <Link
                href={`/shows/${episode.showSlug}`}
                className="shrink-0 text-xs font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white"
              >
                View show
              </Link>
            </div>
            <div
              role="list"
              aria-label="Up next from this show"
              className="no-scrollbar -mx-4 flex scroll-pl-4 snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-7 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-4"
            >
              {upNext.map((ep) => (
                <div key={ep.id} role="listitem" className="w-[76vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <EpisodeCard episode={ep} showShow={false} />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
