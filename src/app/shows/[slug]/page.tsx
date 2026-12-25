import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Play, UserRound } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeCard from "@/components/EpisodeCard";
import { getCurrentUser } from "@/lib/auth";
import { getShowBySlug, listEpisodesByShow } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata, serializeJsonLd, tvSeriesJsonLd } from "@/lib/seo";
import { compactNumber, excerpt, initials, titleLines } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) return { title: "Show not found", robots: { index: false, follow: false } };
  return pageMetadata({
    title: show.title,
    description: excerpt(show.synopsis, 160) || `Watch ${show.title}, an original ${show.genre.toLowerCase()} series from ${show.channelName}, on Sakuga.`,
    path: `/shows/${show.slug}`,
    image: `/api/og/show/${show.slug}`,
    imageAlt: `${show.title} key art`,
  });
}

export default async function ShowPage({ params }: { params: Params }) {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) notFound();
  const episodes = listEpisodesByShow(show.id, 50);
  const user = await getCurrentUser();
  const style = { "--accent": show.accent, "--accent-2": show.accent2 } as CSSProperties;
  const freeEpisode = episodes.find((e) => e.priceCents === 0) ?? episodes[0];
  const lines = titleLines(show.title);
  const jsonLd = tvSeriesJsonLd({
    name: show.title,
    description: show.synopsis || `Watch ${show.title} on Sakuga.`,
    path: `/shows/${show.slug}`,
    image: show.coverUrl,
    genre: show.genre,
    channelName: show.channelName,
    episodes: episodes.map((episode) => ({
      id: episode.id,
      title: episode.title,
      description: excerpt(episode.description, 160) || `Watch ${episode.title} on Sakuga.`,
      coverUrl: episode.coverUrl,
      durationSeconds: episode.durationSeconds,
      createdAt: episode.createdAt,
    })),
  });

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link href="/browse" className="inline-flex items-center gap-2 text-xs font-bold text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to browse
        </Link>

        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-white/12 bg-[#0b0614] sm:rounded-[2.5rem]">
          <div className="absolute inset-0" aria-hidden="true">
            <img src={show.coverUrl} alt="" width={1200} height={800} fetchPriority="high" decoding="async" sizes="(min-width: 1024px) 1150px, 100vw" className="h-full w-full object-cover object-[70%_35%] opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08050f] via-[#08050f]/85 to-[#08050f]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08050f] via-transparent to-transparent" />
          </div>
          <div className="relative z-10 grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:p-12">
            <div>
              <p className="flex items-center gap-3 font-jp text-xs font-bold tracking-[0.32em] text-white/80 sm:text-sm">
                <span className="h-px w-6 bg-white/40" aria-hidden="true" />
                {show.jpTitle || show.genre.toUpperCase()}
              </p>
              <h1 className="mt-3">
                {lines.map((line, i) => (
                  <span
                    key={i}
                    className="block whitespace-nowrap font-brush text-[clamp(2.8rem,7vw,5.6rem)] uppercase leading-[0.92] text-white drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
                    style={{ transform: i === 0 ? "rotate(-1.5deg)" : "rotate(-0.5deg) translateX(0.2em)" }}
                  >
                    {line}
                  </span>
                ))}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="badge badge-accent">{show.genre}</span>
                <span className="badge badge-soft">{show.episodeCount} {show.episodeCount === 1 ? "episode" : "episodes"}</span>
                <span className="badge badge-soft">{compactNumber(show.totalViews)} views</span>
              </div>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-[15px]">{show.synopsis}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {freeEpisode ? (
                  <Link href={`/watch/${freeEpisode.id}`} className="btn btn-light btn-lg">
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {freeEpisode.priceCents === 0 ? "Watch free episode" : "Watch episode"}
                  </Link>
                ) : (
                  <span className="badge badge-soft px-4 py-2 text-sm">Episodes coming soon</span>
                )}
                <Link href={`/c/${show.channelSlug}`} className="btn btn-ghost btn-lg">
                  <UserRound className="h-4 w-4" aria-hidden="true" /> {show.channelName}
                </Link>
              </div>
            </div>

            <div className="hidden justify-self-end lg:block">
              <Link
                href={`/c/${show.channelSlug}`}
                aria-label={`Visit ${show.channelName}'s channel`}
                className="group block w-72 overflow-hidden rounded-3xl border border-white/15 bg-black/40 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-white/30"
              >
                <div className="relative">
                  <img src={show.coverUrl} alt={`${show.title} key art`} width={640} height={400} loading="lazy" decoding="async" sizes="(min-width: 1024px) 288px, (min-width: 640px) 320px, 100vw" className="aspect-[16/10] w-full object-cover" />
                  <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/45 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white ring-2 ring-white/15"
                      style={{ background: show.channelAvatarColor }}
                    >
                      {initials(show.channelName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">{show.channelName}</p>
                      <p className="text-[11px] text-white/45">Creator channel</p>
                    </div>
                    <span className="text-[11px] font-bold text-white/45 transition group-hover:text-white">View</span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="episodes-list-heading">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1.5">Episode list</p>
              <h2 id="episodes-list-heading" className="text-2xl font-extrabold tracking-tight text-white">
                Watch {show.title}
              </h2>
            </div>
            <span className="hidden text-xs font-semibold text-white/40 sm:inline">Ordered by release</span>
          </div>
          {episodes.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
              {episodes.map((ep) => (
                <EpisodeCard key={ep.id} episode={ep} showShow={false} />
              ))}
            </div>
          ) : (
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <h3 className="text-lg font-extrabold text-white">No published episodes yet</h3>
              <p className="mt-2 max-w-md text-sm text-white/50">This show is just getting started. Check back soon.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
