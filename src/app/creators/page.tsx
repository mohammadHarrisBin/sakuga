import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, Clapperboard, Eye, Sparkles, Users } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { listCreators } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";
import { compactNumber, excerpt, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Creators",
  description: "Meet the indie animators, small studios, and doujin circles making original anime on Sakuga.",
  path: "/creators",
});

export default async function CreatorsPage() {
  const creators = listCreators();
  const user = await getCurrentUser();
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2">Creators</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            The people behind <span className="font-brush font-normal text-fuchsia-300">the frames.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55 sm:text-base">
            Independent animators, tiny studios, and doujin circles. Every creator here owns their work and chose to share
            it with you directly.
          </p>
        </div>

        {creators.length > 0 ? (
          <div className="mt-9 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {creators.map((c) => (
              <Link
                key={c.id}
                href={`/c/${c.slug}`}
                className="group card card-hover overflow-hidden"
                aria-label={`Visit ${c.name}'s channel`}
              >
                <div
                  className="relative h-28 overflow-hidden sm:h-32"
                  style={{ background: `linear-gradient(120deg, ${c.bannerColor}, ${c.avatarColor})` }}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.3),transparent_50%)]" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_90%,rgba(0,0,0,0.5),transparent_55%)]" />
                  <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/25 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="relative px-5 pb-5">
                  <span
                    className="-mt-8 grid h-16 w-16 place-items-center rounded-2xl text-lg font-extrabold text-white shadow-[0_14px_30px_-10px_rgba(0,0,0,0.8)] ring-4 ring-[#0e0819]"
                    style={{ background: c.avatarColor }}
                  >
                    {initials(c.name)}
                  </span>
                  <h2 className="mt-3 text-lg font-extrabold tracking-tight text-white transition-colors group-hover:text-fuchsia-200">
                    {c.name}
                  </h2>
                  {c.topShow && (
                    <p className="mt-0.5 text-xs font-bold uppercase tracking-[0.14em] text-fuchsia-300/75">{c.topShow}</p>
                  )}
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-white/50">{excerpt(c.bio, 150) || "An independent creator on Sakuga."}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3.5 text-[11px] font-semibold text-white/45">
                    <span className="inline-flex items-center gap-1.5"><Clapperboard className="h-3.5 w-3.5" aria-hidden="true" /> {c.episodeCount} {c.episodeCount === 1 ? "episode" : "episodes"}</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" aria-hidden="true" /> {compactNumber(c.followers)} {c.followers === 1 ? "follower" : "followers"}</span>
                    <span className="inline-flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" aria-hidden="true" /> {compactNumber(c.totalViews)} views</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card mt-9 flex flex-col items-center px-6 py-16 text-center">
            <Sparkles className="h-7 w-7 text-fuchsia-300" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-extrabold text-white">No creators yet</h2>
            <p className="mt-2 max-w-md text-sm text-white/50">When someone publishes their first episode, their channel shows up here.</p>
          </div>
        )}

        <section className="card mt-14 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Your channel is waiting.</h2>
            <p className="mt-1.5 max-w-xl text-sm text-white/55">
              Every Sakuga account includes a creator channel and a studio. Sign up, upload an episode, and join this list.
            </p>
          </div>
          <Link href={user ? "/studio" : "/signup?next=%2Fstudio"} className="btn btn-primary btn-lg shrink-0">
            {user ? "Open Creator Studio" : "Start creating"}
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
