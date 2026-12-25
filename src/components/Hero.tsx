"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Header from "./Header";
import type { HeaderUser } from "@/lib/header-user";
import type { EpisodeRecord, FeaturedShow } from "@/lib/episodes";
import { formatDuration, formatDuration as fmt } from "@/lib/duration";
import { priceLabel } from "@/lib/pricing";
import { compactNumber, excerpt, titleLines } from "@/lib/utils";
import { ageRatingLabel } from "@/lib/site";

type Props = {
  featured: FeaturedShow[];
  popular: EpisodeRecord[];
  user: HeaderUser;
};

export default function Hero({ featured, popular, user }: Props) {
  const [active, setActive] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = hoverPaused || userPaused;
  const [reduceMotion, setReduceMotion] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);

  // Follow the OS setting live. When reduced motion is on, the slideshow never rotates by itself.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || featured.length < 2) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % featured.length), 9500);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, featured.length, active]);

  // A new featured show gets a new clip list. Bring the rail back to the first clip.
  useEffect(() => {
    railRef.current?.scrollTo({ left: 0 });
  }, [active]);

  const show = featured[active] ?? featured[0];

  const clips = useMemo(() => {
    if (!show) return popular.slice(0, 7);
    const own = show.episodes;
    const ownIds = new Set(own.map((e) => e.id));
    const fill = popular.filter((e) => !ownIds.has(e.id));
    return [...own, ...fill].slice(0, 7);
  }, [show, popular]);

  if (!show) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="glass-panel rounded-[2rem] p-8">
          <Header user={user} variant="hero" />
          <h1 className="mt-10 font-brush text-5xl">SAKUGA</h1>
          <p className="mt-3 max-w-lg text-white/60">No featured shows yet. Upload the first episode in Creator Studio.</p>
        </div>
      </section>
    );
  }

  const style = { "--accent": show.accent, "--accent-2": show.accent2 } as CSSProperties;
  const freeEpisode = show.episodes.find((e) => e.priceCents === 0) ?? show.episodes[0];
  const lines = titleLines(show.title);

  const scrollRail = (dir: 1 | -1) => {
    railRef.current?.scrollBy({
      left: dir * Math.min(520, railRef.current.clientWidth * 0.8),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      className="relative overflow-x-clip pb-10 pt-4 sm:pt-6 lg:pb-16 lg:pt-7"
      style={style}
      aria-label="Featured shows"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
    >
      {/* Oversized blurred version of the featured art */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        {featured.map((s, i) => (
          <div
            key={s.id}
            className={`absolute -inset-16 bg-cover bg-center blur-[75px] saturate-[1.6] transition-opacity duration-[1200ms] ${
              i === active ? "opacity-70" : "opacity-0"
            }`}
            style={{ backgroundImage: `url(${s.coverUrl})`, transform: "scale(1.22)" }}
          />
        ))}
        <div className="absolute inset-0 bg-[#06040b]/50" />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(75% 65% at 50% 38%, transparent 0%, #06040b 100%)" }}
        />
        <div
          className="animate-pulse-glow absolute -left-40 top-1/3 h-[30rem] w-[30rem] rounded-full blur-[140px] transition-colors duration-1000"
          style={{ backgroundColor: show.accent, opacity: 0.32 }}
        />
        <div
          className="animate-pulse-glow absolute -right-32 top-10 h-[26rem] w-[26rem] rounded-full blur-[140px] transition-colors duration-1000"
          style={{ backgroundColor: show.accent2, opacity: 0.28 }}
        />
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-3 sm:px-6 lg:px-8">
        <div className="relative isolate">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 -z-10 rounded-[3rem] opacity-45 blur-3xl transition-colors duration-1000 sm:-inset-6"
            style={{ background: `linear-gradient(115deg, ${show.accent}, transparent 42%, ${show.accent2})` }}
          />
        <div className="hero-panel relative overflow-hidden rounded-[2rem] border border-white/[0.14] shadow-[0_50px_140px_-40px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.12)] sm:rounded-[2.65rem]">
          {/* Featured key art layers */}
          <div className="absolute inset-0 z-0" aria-hidden="true">
            {featured.map((s, i) => (
              <div
                key={s.id}
                className={`absolute inset-0 transition-opacity duration-[1100ms] ease-out ${i === active ? "opacity-100" : "opacity-0"}`}
              >
                <img
                  src={s.coverUrl}
                  alt=""
                  width={1200}
                  height={800}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                  sizes="(min-width: 1024px) 900px, 100vw"
                  className="absolute right-0 top-0 h-[70%] w-full object-cover object-[68%_30%] opacity-80 sm:h-full sm:w-[82%] sm:object-[64%_center] sm:opacity-100 lg:w-[74%]"
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to right, transparent 0%, black 26%), linear-gradient(to bottom, black 55%, transparent 100%)",
                    WebkitMaskComposite: "source-in",
                    maskImage:
                      "linear-gradient(to right, transparent 0%, black 26%), linear-gradient(to bottom, black 55%, transparent 100%)",
                    maskComposite: "intersect",
                  }}
                />
              </div>
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-[#090512] via-[#090512]/70 to-transparent sm:via-[#090512]/40" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07040e] via-[#07040e]/45 to-[#07040e]/15" />
            <div
              className="absolute inset-0 opacity-60 mix-blend-soft-light transition-all duration-1000"
              style={{ background: `radial-gradient(55% 65% at 78% 42%, ${show.accent} 0%, transparent 70%)` }}
            />
          </div>

          <div className="relative z-10 flex min-h-[720px] flex-col p-4 pb-6 sm:min-h-[740px] sm:p-7 sm:pb-8 lg:min-h-[760px] lg:p-9 lg:pb-9 xl:p-11 xl:pb-10">
            <Header user={user} variant="hero" />

            <div className="flex flex-1 items-center">
              <div key={show.id} className="animate-fade-up max-w-[36rem] pt-10 sm:pt-12 lg:pt-8">
                <p className="flex items-center gap-3 font-jp text-sm font-bold tracking-[0.36em] text-white/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] sm:text-[15px]">
                  <span className="inline-block h-px w-7 bg-white/50" aria-hidden="true" />
                  {show.jpTitle || show.genre.toUpperCase()}
                </p>

                <h1 className="relative mt-3 select-none">
                  <span
                    aria-hidden="true"
                    className="absolute -left-3 top-4 -z-10 h-24 w-56 -rotate-6 rounded-full opacity-50 blur-3xl sm:h-32 sm:w-80"
                    style={{ background: `linear-gradient(90deg, ${show.accent}, ${show.accent2})` }}
                  />
                  {lines.map((line, i) => (
                    <span
                      key={`${show.id}-${i}`}
                      className="block whitespace-nowrap font-brush text-[clamp(3.15rem,8vw,6.9rem)] uppercase leading-[0.9] tracking-[-0.015em] text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.22),0_18px_46px_rgba(0,0,0,0.55)]"
                      style={{
                        transform: i === 0 ? "rotate(-2deg)" : "rotate(-1deg) translateX(0.25em)",
                        textShadow: "0 2px 0 rgba(255,255,255,0.15), 0 10px 34px rgba(0,0,0,0.55)",
                      }}
                    >
                      {line}
                    </span>
                  ))}
                </h1>

                <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-bold text-white/80">
                  <span className="badge badge-accent backdrop-blur-md">{show.genre}</span>
                  <span className="badge badge-soft backdrop-blur-md">{show.episodeCount} episodes</span>
                  {show.episodes[0] && (
                    <span className="badge badge-soft backdrop-blur-md">{ageRatingLabel(show.episodes[0].ageRating)}</span>
                  )}
                  <span className="badge badge-accent backdrop-blur-md">
                    {freeEpisode && freeEpisode.priceCents === 0 ? "Free to start" : "Buy once"}
                  </span>
                </div>

                <p className="mt-4 max-w-[30rem] text-sm leading-relaxed text-white/70 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)] sm:text-[15px]">
                  {excerpt(show.synopsis, 178)}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {freeEpisode ? (
                    <Link href={`/watch/${freeEpisode.id}`} className="btn btn-light btn-lg">
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      {freeEpisode.priceCents === 0 ? "Watch free episode" : "Watch episode"}
                    </Link>
                  ) : (
                    <Link href={`/shows/${show.slug}`} className="btn btn-light btn-lg">
                      Explore the show <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Link href={`/c/${show.channelSlug}`} className="btn btn-ghost btn-lg">
                    View channel
                  </Link>
                </div>

                {featured.length > 1 && (
                  <div className="mt-6 flex items-center gap-0.5" role="group" aria-label="Featured slideshow controls">
                    {featured.map((s, i) => {
                      const isActive = i === active;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setActive(i)}
                          aria-label={`Feature ${s.title}`}
                          aria-pressed={isActive}
                          className="group/dot flex h-10 items-center px-1.5"
                        >
                          <span
                            className={`relative block h-1.5 overflow-hidden rounded-full transition-all duration-500 ${
                              isActive ? "w-11 bg-white/25" : "w-5 bg-white/30 group-hover/dot:bg-white/65"
                            }`}
                          >
                            {isActive && (
                              <span
                                key={`${s.id}-${active}-${paused || reduceMotion ? "paused" : "running"}`}
                                className="hero-progress absolute inset-y-0 left-0 rounded-full bg-white"
                                style={{ animationPlayState: paused || reduceMotion ? "paused" : "running" }}
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                    <span className="ml-1.5 text-[10px] font-extrabold tabular-nums tracking-[0.22em] text-white/45">
                      {String(active + 1).padStart(2, "0")} / {String(featured.length).padStart(2, "0")}
                    </span>
                    {!reduceMotion && (
                      <button
                        type="button"
                        onClick={() => setUserPaused((v) => !v)}
                        aria-label={userPaused ? "Resume featured slideshow" : "Pause featured slideshow"}
                        aria-pressed={userPaused}
                        title={userPaused ? "Resume slideshow" : "Pause slideshow"}
                        className="ml-1 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/70 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 hover:text-white"
                      >
                        {userPaused ? (
                          <Play className="ml-0.5 h-3 w-3 fill-current" aria-hidden="true" />
                        ) : (
                          <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Popular clips rail */}
            <div className="relative z-20 mt-8 sm:mt-10">
              <div className="mb-3.5 flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow mb-1 hidden text-white/40 sm:block">Trending on Sakuga</p>
                  <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">Popular clips</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Link href="/browse" className="text-xs font-bold text-white/65 transition hover:text-white">
                    View all
                  </Link>
                  <div className="ml-1 hidden items-center gap-1.5 sm:flex">
                    <button
                      type="button"
                      onClick={() => scrollRail(-1)}
                      aria-label="Scroll clips left"
                      className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 backdrop-blur-md transition hover:bg-white/15 hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollRail(1)}
                      aria-label="Scroll clips right"
                      className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 backdrop-blur-md transition hover:bg-white/15 hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={railRef}
                className="no-scrollbar -mx-1 flex scroll-pl-1 snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:gap-4"
                role="list"
                aria-label="Popular clips"
              >
                {clips.map((ep) => (
                  <Link
                    key={ep.id}
                    href={`/watch/${ep.id}`}
                    role="listitem"
                    className="group w-[190px] shrink-0 snap-start transition-transform duration-300 hover:-translate-y-1 sm:w-[220px] lg:w-[236px]"
                    aria-label={`${ep.title} — ${priceLabel(ep.priceCents)}`}
                  >
                    <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)] transition duration-300 group-hover:border-white/35 group-hover:shadow-[0_26px_55px_-22px_rgba(0,0,0,1)]">
                      <img
                        src={ep.coverUrl}
                        alt=""
                        width={640}
                        height={360}
                        loading="lazy"
                        decoding="async"
                        sizes="(min-width: 1024px) 236px, 220px"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.07]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
                      <span className={`badge absolute left-2.5 top-2.5 ${ep.priceCents === 0 ? "badge-free" : "badge-paid"}`}>
                        {priceLabel(ep.priceCents)}
                      </span>
                      <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white/90">
                        {fmt(ep.durationSeconds)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/45 text-white backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black"
                      >
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      </span>
                      <span className="absolute bottom-2.5 left-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                        {ep.showTitle}
                      </span>
                    </div>
                    <div className="mt-2.5 px-0.5">
                      <p className="line-clamp-1 text-[13px] font-bold text-white transition-colors group-hover:text-[color:var(--accent)]">
                        {ep.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-white/45">
                        {ep.channelName} · {compactNumber(ep.views)} views · {formatDuration(ep.durationSeconds)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
