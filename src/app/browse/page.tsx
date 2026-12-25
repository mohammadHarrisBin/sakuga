import type { CSSProperties } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeCard from "@/components/EpisodeCard";
import ShowCard from "@/components/ShowCard";
import SectionHeading from "@/components/SectionHeading";
import { getCurrentUser } from "@/lib/auth";
import { listPublishedEpisodes, listPublishedShows, type ShowRecord } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";
import { GENRES } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Browse indie anime",
  description: "Search indie anime episodes and shows on Sakuga. Filter by genre, or find free or paid episodes.",
  path: "/browse",
});

function ShowRail({ shows }: { shows: ShowRecord[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex scroll-pl-4 snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
      {shows.map((show) => (
        <div key={show.id} className="w-[82vw] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none">
          <ShowCard show={show} />
        </div>
      ))}
    </div>
  );
}

type SP = Promise<{ q?: string; genre?: string; price?: string; sort?: string }>;

export default async function BrowsePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const genre = (GENRES as readonly string[]).includes(sp.genre ?? "") ? (sp.genre as string) : "";
  const price = sp.price === "free" || sp.price === "paid" ? (sp.price as "free" | "paid") : "all";
  const sort =
    sp.sort === "newest" || sp.sort === "price-low" || sp.sort === "price-high" || sp.sort === "popular"
      ? (sp.sort as "newest" | "price-low" | "price-high" | "popular")
      : "popular";

  const episodes = listPublishedEpisodes({ q, genre, price, sort });
  const shows = listPublishedShows({ q, genre, price });
  const user = await getCurrentUser();
  const hasFilters = Boolean(q || genre || price !== "all" || sort !== "popular");

  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2">Discover</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Find your next <span className="font-brush font-normal text-fuchsia-300">obsession.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55 sm:text-base">
            Every episode on Sakuga is uploaded by its creator. Search by title, studio, or show. Filter by genre and
            price, then press play.
          </p>
        </div>

        <form method="get" action="/browse" className="card mt-8 p-4 sm:p-5" role="search" aria-label="Filter episodes and shows">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto] lg:items-end">
            <div className="col-span-2 lg:col-span-1">
              <label htmlFor="q" className="label">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
                <input
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={q}
                  className="field pl-10"
                  placeholder="Title, show, creator, or genre…"
                />
              </div>
            </div>
            <div>
              <label htmlFor="genre" className="label">
                Genre
              </label>
              <select id="genre" name="genre" defaultValue={genre} className="field">
                <option value="">All genres</option>
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="price" className="label">
                Price
              </label>
              <select id="price" name="price" defaultValue={price} className="field">
                <option value="all">Free &amp; paid</option>
                <option value="free">Free only</option>
                <option value="paid">Paid only</option>
              </select>
            </div>
            <div>
              <label htmlFor="sort" className="label">
                Sort by
              </label>
              <select id="sort" name="sort" defaultValue={sort} className="field">
                <option value="popular">Most watched</option>
                <option value="newest">Newest first</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
            <div className="col-span-2 flex items-center gap-2 lg:col-span-1">
              <button type="submit" className="btn btn-primary h-[46px] flex-1 lg:flex-none">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Apply
              </button>
              {hasFilters && (
                <Link href="/browse" className="btn btn-ghost h-[46px] px-3.5" aria-label="Clear all filters">
                  <X className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
          {hasFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/45">
              <span className="font-semibold">Active filters:</span>
              {q && <span className="badge badge-soft">Search: “{q}”</span>}
              {genre && <span className="badge badge-soft">{genre}</span>}
              {price !== "all" && <span className="badge badge-soft">{price === "free" ? "Free only" : "Paid only"}</span>}
              {sort !== "popular" && (
                <span className="badge badge-soft">
                  {sort === "newest" ? "Newest" : sort === "price-low" ? "Price ↑" : "Price ↓"}
                </span>
              )}
              <Link href="/browse" className="font-bold text-fuchsia-200 underline underline-offset-2 hover:text-white">
                Clear all
              </Link>
            </div>
          )}
        </form>

        {!hasFilters && shows.length > 0 && (
          <section className="mt-12" aria-labelledby="shows-heading">
            <SectionHeading
              eyebrow={`${shows.length} ${shows.length === 1 ? "show" : "shows"}`}
              title="Shows to dive into"
              description="Full series from independent creators. Open a show to see every episode in order."
            />
            <ShowRail shows={shows.slice(0, 6)} />
          </section>
        )}

        <section className="mt-12" aria-labelledby="episodes-heading">
          <SectionHeading
            eyebrow={`${episodes.length} ${episodes.length === 1 ? "episode" : "episodes"}`}
            title={hasFilters ? "Matching episodes" : "Every episode on Sakuga"}
            description={hasFilters ? "Results update from the catalog as creators publish new episodes." : "Fresh uploads and fan favorites, all in one place."}
          />

          {shows.length > 0 && hasFilters && (
            <div className="mb-10">
              <p className="eyebrow mb-4">Matching shows</p>
              <ShowRail shows={shows} />
            </div>
          )}

          {episodes.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
              {episodes.map((episode) => (
                <EpisodeCard key={episode.id} episode={episode} />
              ))}
            </div>
          ) : (
            <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.05] text-fuchsia-200">
                <Search className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-white">Nothing matched that yet</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/50">
                {q ? (
                  <>
                    We could not find an episode or show for <strong className="text-white/75">“{q}”</strong> with these
                    filters. Try a shorter title, another genre, or clear everything.
                  </>
                ) : (
                  "No episodes match these filters. Try another genre, or include paid and free episodes."
                )}
              </p>
              <Link href="/browse" className="btn btn-primary mt-6">
                Clear filters
              </Link>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/browse?price=free" className="btn btn-ghost btn-sm">Free to watch</Link>
                <Link href="/browse?sort=popular" className="btn btn-ghost btn-sm">Most watched</Link>
                <Link href="/browse?genre=Sci-Fi" className="btn btn-ghost btn-sm">Sci-Fi</Link>
                <Link href="/browse?genre=Romance" className="btn btn-ghost btn-sm">Romance</Link>
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
