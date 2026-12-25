import type { CSSProperties } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, Compass, Info, ReceiptText } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeCard from "@/components/EpisodeCard";
import ContinueWatching from "@/components/ContinueWatching";
import { getCurrentUser } from "@/lib/auth";
import { countHiddenLibraryItems, listContinueWatching, listLibrary } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Your library",
  description: "Your saved and purchased episodes, plus everything you are watching on Sakuga.",
  path: "/library",
  noIndex: true,
});

export default async function LibraryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/library");

  const items = listLibrary(user.id);
  const hiddenCount = countHiddenLibraryItems(user.id);
  const continueItems = listContinueWatching(user.id, 8);
  const owned = items.filter((i) => !!i.owned);
  const savedOnly = items.filter((i) => !i.owned);
  const style = { "--accent": "#8b5cf6", "--accent-2": "#ec4899" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow mb-2">Your library</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Saved for <span className="font-brush font-normal text-fuchsia-300">later.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/55">
              Everything you saved and every paid episode you own, in one place. Purchased episodes stay here for good.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="badge badge-accent px-3 py-2"><ReceiptText className="h-3.5 w-3.5" aria-hidden="true" /> {owned.length} owned</span>
            <span className="badge badge-soft px-3 py-2"><Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> {items.length} total</span>
          </div>
        </div>

        {hiddenCount > 0 && (
          <div
            id="library-hidden-notice"
            role="status"
            className="mt-8 flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3.5 text-sm leading-relaxed text-amber-50"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {hiddenCount} saved {hiddenCount === 1 ? "episode is" : "episodes are"} hidden because the creator is
              suspended. {hiddenCount === 1 ? "It will" : "They will"} come back if the account is unsuspended.
            </span>
          </div>
        )}

        {continueItems.length > 0 && <ContinueWatching items={continueItems} className="mt-10" />}

        {items.length === 0 ? (
          <div className={`card ${continueItems.length > 0 ? "mt-14" : "mt-10"} flex flex-col items-center px-6 py-20 text-center`}>
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-violet-500/20 text-fuchsia-200 ring-1 ring-white/10">
              <Bookmark className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-white">
              {hiddenCount > 0 ? "Nothing available right now" : "Your library is empty"}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/50">
              {hiddenCount > 0
                ? "Your saved episodes from suspended creators are hidden for now. They will come back if the account is unsuspended, or you can browse other episodes."
                : "Add free episodes with the “Add to library” button, or buy a paid episode once. They will show up here."}
            </p>
            <Link href="/browse" className="btn btn-primary btn-lg mt-6">
              <Compass className="h-4 w-4" aria-hidden="true" /> Browse episodes
            </Link>
          </div>
        ) : (
          <div className={`${continueItems.length > 0 ? "mt-14" : "mt-10"} space-y-14`}>
            {owned.length > 0 && (
              <section aria-labelledby="owned-heading">
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="eyebrow mb-1.5">Purchased</p>
                    <h2 id="owned-heading" className="text-2xl font-extrabold tracking-tight text-white">Episodes you own</h2>
                  </div>
                  <span className="text-xs font-semibold text-white/40">{owned.length} {owned.length === 1 ? "episode" : "episodes"}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
                  {owned.map((item) => (
                    <EpisodeCard key={item.id} episode={item} owned />
                  ))}
                </div>
              </section>
            )}

            {savedOnly.length > 0 && (
              <section aria-labelledby="saved-heading">
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="eyebrow mb-1.5">Saved</p>
                    <h2 id="saved-heading" className="text-2xl font-extrabold tracking-tight text-white">On your watchlist</h2>
                  </div>
                  <span className="text-xs font-semibold text-white/40">{savedOnly.length} {savedOnly.length === 1 ? "episode" : "episodes"}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
                  {savedOnly.map((item) => (
                    <EpisodeCard key={item.id} episode={item} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
