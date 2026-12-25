import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clapperboard, Play, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import Hero from "@/components/Hero";
import EpisodeCard from "@/components/EpisodeCard";
import ContinueWatching from "@/components/ContinueWatching";
import SectionHeading from "@/components/SectionHeading";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { getHomeData, listContinueWatching, type EpisodeRecord } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";
import { GENRES, SITE_DESCRIPTION } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Sakuga — Indie anime, legally streamed",
  description: SITE_DESCRIPTION,
  path: "/",
});

function EpisodeRail({ episodes, label }: { episodes: EpisodeRecord[]; label: string }) {
  return (
    <div
      role="list"
      aria-label={label}
      className="no-scrollbar -mx-4 flex scroll-pl-4 snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-7 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
    >
      {episodes.map((episode) => (
        <div key={episode.id} role="listitem" className="w-[76vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none">
          <EpisodeCard episode={episode} />
        </div>
      ))}
    </div>
  );
}

const GENRE_ACCENTS = [
  ["#8b5cf6", "#ec4899"],
  ["#e11d48", "#fb923c"],
  ["#06b6d4", "#8b5cf6"],
  ["#f472b6", "#f59e0b"],
  ["#22c55e", "#0ea5e9"],
  ["#a855f7", "#6366f1"],
  ["#f97316", "#e11d48"],
  ["#14b8a6", "#84cc16"],
];

export default async function HomePage() {
  const data = getHomeData();
  const user = await getCurrentUser();
  const continueItems = user ? listContinueWatching(user.id, 4) : [];
  const footerUser = toHeaderUser(user);

  const pageStyle = { "--accent": "#7c3aed", "--accent-2": "#db2777" } as CSSProperties;
  const featuredGenres = data.genres.slice(0, 8);
  const genreNames = featuredGenres.map((g) => g.genre);
  const orderedGenres = [
    ...featuredGenres,
    ...GENRES.filter((g) => !genreNames.includes(g)).map((genre) => ({ genre, count: 0 })),
  ];

  return (
    <div className="page-glow" style={pageStyle}>
      <Hero featured={data.featured} popular={data.popular} user={footerUser} />

      <main id="main-content" tabIndex={-1} className="relative mx-auto w-full max-w-7xl scroll-mt-4 space-y-20 px-4 pt-2 sm:px-6 lg:px-8 lg:space-y-24">
        {/* Proof strip */}
        <section aria-label="Sakuga at a glance" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            { icon: Clapperboard, value: `${data.stats.episodes}`, label: "Episodes to watch now" },
            { icon: Sparkles, value: `${data.stats.creators}`, label: "Independent creators" },
            { icon: Wallet, value: "88%", label: "Of paid sales go to creators" },
            { icon: ShieldCheck, value: "0", label: "Ads at launch" },
          ].map((item) => (
            <div key={item.label} className="card card-hover flex items-center gap-3.5 p-4 sm:p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-violet-500/20 text-fuchsia-200 ring-1 ring-white/10">
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xl font-extrabold leading-none tracking-tight text-white sm:text-2xl">{item.value}</p>
                <p className="mt-1.5 text-[11px] font-semibold leading-snug text-white/45 sm:text-xs">{item.label}</p>
              </div>
            </div>
          ))}
        </section>

        {continueItems.length > 0 && <ContinueWatching items={continueItems} href="/library" linkLabel="Your library" />}

        {/* Trending */}
        {data.trending.length > 0 && (
          <section aria-labelledby="trending-heading">
            <SectionHeading
              eyebrow="What everyone is watching"
              title="Trending this week"
              description="The episodes pulling the most views right now. Free to start, easy to love."
              href="/browse?sort=popular"
              linkLabel="Browse all"
            />
            <EpisodeRail episodes={data.trending} label="Trending episodes" />
          </section>
        )}

        {/* New releases */}
        {data.newReleases.length > 0 && (
          <section aria-labelledby="new-heading">
            <SectionHeading
              eyebrow="Fresh from the edit bay"
              title="New releases"
              description="New episodes from indie animators and small studios, uploaded by the people who made them."
              href="/browse?sort=newest"
              linkLabel="See what's new"
            />
            <EpisodeRail episodes={data.newReleases} label="New releases" />
          </section>
        )}

        {/* Genres */}
        <section aria-labelledby="genres-heading">
          <SectionHeading
            eyebrow="Pick a mood"
            title="Browse by genre"
            description="From neon-soaked sci-fi to quiet romance. Find your lane, then go deeper."
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {orderedGenres.map((g, i) => {
              const [accent, accent2] = GENRE_ACCENTS[i % GENRE_ACCENTS.length];
              const hasEpisodes = g.count > 0;
              const inner = (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-30 blur-2xl transition-opacity duration-300 group-hover:opacity-60"
                    style={{ background: `linear-gradient(135deg, ${accent}, ${accent2})` }}
                  />
                  <span className="relative flex items-start justify-between gap-2">
                    <span>
                      <span className="block text-base font-extrabold tracking-tight text-white">{g.genre}</span>
                      <span className="mt-1 block text-xs font-semibold text-white/40">
                        {hasEpisodes ? `${g.count} ${g.count === 1 ? "episode" : "episodes"}` : "No episodes yet"}
                      </span>
                    </span>
                    {hasEpisodes ? (
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-white/35 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="badge badge-soft shrink-0">Soon</span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-4 block h-1 rounded-full transition-all duration-300 ${hasEpisodes ? "w-9 group-hover:w-16" : "w-5 opacity-40"}`}
                    style={{ background: `linear-gradient(90deg, ${accent}, ${accent2})` }}
                  />
                </>
              );
              if (!hasEpisodes) {
                return (
                  <div
                    key={g.genre}
                    aria-disabled="true"
                    className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 opacity-70"
                  >
                    {inner}
                  </div>
                );
              }
              return (
                <Link
                  key={g.genre}
                  href={`/browse?genre=${encodeURIComponent(g.genre)}`}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.05]"
                >
                  {inner}
                </Link>
              );
            })}
          </div>
        </section>

        {/* Creator CTA */}
        <section className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#0c0717] p-7 sm:p-10 lg:p-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-violet-600/35 blur-[90px]" />
            <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-rose-500/30 blur-[100px]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.06),transparent_45%)]" />
          </div>
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="eyebrow mb-3 text-fuchsia-200/80">For animators, small studios &amp; doujin circles</p>
              <h2 className="max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                You made it. You price it.
                <span className="block font-brush text-[2.7rem] font-normal leading-[1.05] text-transparent sm:text-[3.4rem]" style={{ backgroundImage: "linear-gradient(90deg,#f0abfc,#c4b5fd,#fda4af)", WebkitBackgroundClip: "text", backgroundClip: "text" }}>
                  You keep 88%.
                </span>
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
                Upload episodes up to 25 minutes. Make them free or set your own price. Sakuga takes a flat 12% on paid
                sales. No ads, no exclusivity traps, and your fans buy once and keep access.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={user ? "/studio/upload" : "/signup?next=%2Fstudio%2Fupload"} className="btn btn-light btn-lg">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Upload your first episode
                </Link>
                <Link href="/creator-agreement" className="btn btn-ghost btn-lg">
                  Read the Creator Agreement <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="grid gap-3">
              {[
                { n: "01", t: "Sign up free", d: "Every account gets a creator channel and a studio." },
                { n: "02", t: "Upload & set a price", d: "Free, or any price from $0.99 to $99.99. 25-minute max." },
                { n: "03", t: "Get paid for your work", d: "Buy-once checkout. You keep 88% of every sale." },
              ].map((step) => (
                <div key={step.n} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
                  <span className="font-brush text-2xl leading-none text-fuchsia-300/80">{step.n}</span>
                  <div>
                    <p className="text-sm font-extrabold text-white">{step.t}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/45">{step.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
