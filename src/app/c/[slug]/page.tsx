import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, Clapperboard, Eye, Settings, Users } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeCard from "@/components/EpisodeCard";
import ShowCard from "@/components/ShowCard";
import FollowButton from "@/components/FollowButton";
import { getCurrentUser } from "@/lib/auth";
import { getChannelBySlug, isFollowing, listChannelEpisodes, listChannelShows } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";
import { compactNumber, excerpt, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const channel = getChannelBySlug(slug);
  if (!channel) return { title: "Creator not found", robots: { index: false, follow: false } };
  if (channel.ownerSuspendedAt) {
    return {
      title: "Channel unavailable",
      description: "This creator channel is not available on Sakuga.",
      robots: { index: false, follow: false },
    };
  }
  const topShow = listChannelShows(channel.id).find((show) => show.episodeCount > 0) ?? listChannelShows(channel.id)[0];
  return pageMetadata({
    title: `${channel.name} — Creator channel`,
    description: excerpt(channel.bio, 160) || `Watch original episodes from ${channel.name} on Sakuga.`,
    path: `/c/${channel.slug}`,
    image: topShow ? `/api/og/show/${topShow.slug}` : undefined,
    imageAlt: topShow ? `${topShow.title} key art` : `${channel.name} on Sakuga`,
    type: "profile",
  });
}

export default async function ChannelPage({ params }: { params: Params }) {
  const { slug } = await params;
  const channel = getChannelBySlug(slug);
  if (!channel) notFound();

  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  if (channel.ownerSuspendedAt && !isAdmin) {
    const unavailableStyle = { "--accent": "#f43f5e", "--accent-2": "#8b5cf6" } as CSSProperties;
    return (
      <div className="page-glow min-h-screen" style={unavailableStyle}>
        <Header user={toHeaderUser(user)} />
        <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-2xl flex-col px-4 py-14 sm:px-6 lg:py-20">
          <section
            className="glass-panel rounded-[2.25rem] p-7 text-center sm:p-10"
            aria-labelledby="channel-unavailable-heading"
          >
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/15 text-rose-200">
              <Ban className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-4 justify-center">Channel unavailable</p>
            <h1 id="channel-unavailable-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              This creator channel is unavailable
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55">
              {channel.name} is unavailable while the account is suspended. If you think this is a mistake, contact
              support.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/creators" className="btn btn-primary">
                Browse other creators
              </Link>
              <Link href="/" className="btn btn-ghost">
                Go home
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }
  const shows = listChannelShows(channel.id);
  const episodes = listChannelEpisodes(channel.id, true);
  const following = isFollowing(user?.id, channel.id);
  const isOwn = user?.channel.id === channel.id;
  const topShow = shows.find((s) => s.episodeCount > 0) ?? shows[0];
  const style = {
    "--accent": topShow?.accent ?? channel.avatarColor,
    "--accent-2": topShow?.accent2 ?? channel.bannerColor,
  } as CSSProperties;
  const nextPath = `/c/${channel.slug}`;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link href="/creators" className="inline-flex items-center gap-2 text-xs font-bold text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All creators
        </Link>

        {channel.ownerSuspendedAt && isAdmin && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-50"
          >
            <Ban className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>Admin view: this creator account is suspended. Fans see an unavailable page.</span>
          </div>
        )}

        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-white/12 bg-[#0b0614]">
          <div
            className="relative h-40 sm:h-56"
            style={{ background: `linear-gradient(120deg, ${channel.bannerColor}, ${channel.avatarColor})` }}
          >
            {topShow && (
              <img
                src={topShow.coverUrl}
                alt=""
                width={1200}
                height={800}
                fetchPriority="high"
                decoding="async"
                sizes="(min-width: 1024px) 1150px, 100vw"
                className="h-full w-full object-cover object-[70%_30%] opacity-35 mix-blend-screen"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0614] via-[#0b0614]/20 to-black/10" />
          </div>
          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-10 flex flex-col gap-5 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <span
                  className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl text-2xl font-extrabold text-white shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] ring-4 ring-[#0b0614] sm:h-24 sm:w-24 sm:text-3xl"
                  style={{ background: channel.avatarColor }}
                  aria-hidden="true"
                >
                  {initials(channel.name)}
                </span>
                <div className="pb-1">
                  <p className="eyebrow mb-1">Creator channel</p>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{channel.name}</h1>
                </div>
              </div>
              <div className="pb-1">
                {isOwn ? (
                  <Link href="/studio" className="btn btn-ghost">
                    <Settings className="h-4 w-4" aria-hidden="true" /> Manage in Studio
                  </Link>
                ) : (
                  <FollowButton
                    channelId={channel.id}
                    initiallyFollowing={following}
                    initialFollowers={channel.followers}
                    loggedIn={!!user}
                    nextPath={nextPath}
                  />
                )}
              </div>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/60 sm:text-[15px]">
              {channel.bio || "This creator has not added a bio yet."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-xs font-semibold text-white/50">
              <span className="inline-flex items-center gap-2"><Clapperboard className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> {channel.episodeCount} {channel.episodeCount === 1 ? "episode" : "episodes"}</span>
              <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> {compactNumber(channel.followers)} {channel.followers === 1 ? "follower" : "followers"}</span>
              <span className="inline-flex items-center gap-2"><Eye className="h-4 w-4 text-fuchsia-300" aria-hidden="true" /> {compactNumber(channel.totalViews)} views</span>
              <span className="inline-flex items-center gap-2">Joined {new Date(channel.createdAt).getFullYear()}</span>
            </div>
          </div>
        </section>

        {shows.length > 0 && (
          <section className="mt-12" aria-labelledby="channel-shows-heading">
            <div className="mb-6">
              <p className="eyebrow mb-1.5">Shows</p>
              <h2 id="channel-shows-heading" className="text-2xl font-extrabold tracking-tight text-white">
                Made by {channel.name}
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shows.map((show) => (
                <ShowCard key={show.id} show={show} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-12" aria-labelledby="channel-episodes-heading">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1.5">Episodes</p>
              <h2 id="channel-episodes-heading" className="text-2xl font-extrabold tracking-tight text-white">
                Watch now
              </h2>
            </div>
            <span className="text-xs font-semibold text-white/40">{episodes.length} published</span>
          </div>
          {episodes.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
              {episodes.map((ep) => (
                <EpisodeCard key={ep.id} episode={ep} />
              ))}
            </div>
          ) : (
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <Clapperboard className="h-7 w-7 text-fuchsia-300" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-extrabold text-white">No published episodes yet</h3>
              <p className="mt-2 max-w-md text-sm text-white/50">
                {isOwn
                  ? "Your channel is live. Upload your first episode in Creator Studio and it will show up here."
                  : "This creator is still working on their first upload. Follow to hear about it."}
              </p>
              {isOwn && (
                <Link href="/studio/upload" className="btn btn-primary mt-5">
                  Upload an episode
                </Link>
              )}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
