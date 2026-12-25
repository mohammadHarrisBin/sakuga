import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Clapperboard, Heart, Play, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { toHeaderUser } from "@/lib/header-user";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "About",
  description: "Sakuga is a legal streaming home for indie anime. Creators upload their own episodes, set their own price, and keep 88% of paid sales.",
  path: "/about",
});

export default async function AboutPage() {
  const user = await getCurrentUser();
  const style = { "--accent": "#7c3aed", "--accent-2": "#db2777" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(user)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <section className="relative overflow-hidden rounded-[2.25rem] border border-white/12 bg-[#0b0614] p-7 sm:p-12 lg:p-16">
          <div className="absolute inset-0" aria-hidden="true">
            <img src="/demo/art/neon-reverie.svg" alt="" width={1200} height={800} loading="lazy" decoding="async" className="h-full w-full object-cover object-[75%_30%] opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090512] via-[#090512]/85 to-[#090512]/25" />
            <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-violet-600/30 blur-[100px]" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <p className="eyebrow mb-3 text-fuchsia-200/80">About Sakuga</p>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Anime made by people,
              <span className="block font-brush font-normal leading-[1.1] text-fuchsia-200">not committees.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-white/65 sm:text-lg">
              Sakuga is a streaming home for indie animators, small studios, and doujin circles. Creators upload their own
              episodes. Fans watch them legally, directly from the person who drew them. No ads, no shady mirrors, no
              stolen uploads.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/browse" className="btn btn-light btn-lg">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Start watching
              </Link>
              <Link href={user ? "/studio" : "/signup?next=%2Fstudio"} className="btn btn-ghost btn-lg">
                {user ? "Open Creator Studio" : "Open your studio"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Heart, title: "Creators first", text: "Every account is a creator account. Your channel, your show, your price." },
            { icon: Wallet, title: "88 / 12 split", text: "Free episodes are free. Paid episodes are buy-once. Sakuga keeps 12% of paid sales." },
            { icon: ShieldCheck, title: "Legal and clear", text: "Upload only what you own. Reports, takedowns, and age ratings are built in." },
            { icon: Sparkles, title: "No ads at launch", text: "No pre-rolls, no mid-rolls, no tracking pixels sold to the highest bidder." },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-violet-500/20 text-fuchsia-200 ring-1 ring-white/10">
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-extrabold text-white">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-white/50">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="card mt-14 p-6 sm:p-8" aria-labelledby="platform-heading">
          <p className="eyebrow mb-2">About the platform</p>
          <h2 id="platform-heading" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            A simple, legal model
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60 sm:text-base">
            Sakuga is a streaming home for indie anime. Independent creators upload their own episodes. Fans watch them
            legally, directly from the creator. There are no stolen uploads and no ads at launch.
          </p>
          <ul className="mt-5 grid gap-3 text-sm leading-relaxed text-white/65 sm:grid-cols-2">
            {[
              "Indie creators upload their own episodes and keep control of their work.",
              "Fans watch legally. Free episodes are free, and paid episodes are buy once, watch forever.",
              "Creators keep 88% of every paid sale. Sakuga keeps 12% as a platform fee.",
              "No ads at launch. No pre-roll ads, no mid-roll ads, and no ad tracking.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 grid gap-10 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">How it works</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">For creators</h2>
            <ol className="mt-5 space-y-4">
              {[
                ["Create a free account", "Sign up with email and password. Your channel is created automatically."],
                ["Upload your own episode", "Video up to 25 minutes, a cover, title, description, genre, and age rating."],
                ["Choose free or paid", "Free episodes are simply free. Paid episodes can cost $0.99 to $99.99, paid once."],
                ["Share your channel", "Fans add episodes to their library, follow you, and watch as often as they like."],
                ["Track earnings", "See every sale, the 12% platform fee, and your 88% net share in Creator Studio."],
              ].map(([title, text], i) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-fuchsia-500/15 text-xs font-extrabold text-fuchsia-200 ring-1 ring-fuchsia-300/25">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">{title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/50">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/creator-agreement" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white">
              Read the Creator Agreement <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div>
            <p className="eyebrow mb-2">How it works</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">For fans</h2>
            <ol className="mt-5 space-y-4">
              {[
                ["Browse without an account", "Explore shows, genres, and free episodes. Search anything on the Browse page."],
                ["Make an account to keep a library", "Save episodes you love and get back to them from any device."],
                ["Watch free episodes instantly", "No ads, no waiting. Free means free at launch."],
                ["Buy paid episodes once", "One secure checkout. The episode stays in your library forever."],
                ["Support the people who made it", "88% of every paid sale goes straight to the creator."],
              ].map(([title, text], i) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-500/15 text-xs font-extrabold text-violet-200 ring-1 ring-violet-300/25">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">{title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/50">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/signup" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 hover:text-white">
              Create a free account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="card mt-16 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-500/15 text-rose-200">
              <Clapperboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-white">Our demo shows are original</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/50">
                Crimson Static, Ember Requiem, Neon Reverie, and Heartbeat Alley were created for this project. Their
                characters, vector key art, and sample clips are not from any existing anime. Real creators can replace
                them with their own work.
              </p>
            </div>
          </div>
          <Link href="/browse" className="btn btn-ghost shrink-0">
            See the catalog
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
