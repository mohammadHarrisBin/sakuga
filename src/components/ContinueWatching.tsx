import type { CSSProperties } from "react";
import Link from "next/link";
import { History, Play } from "lucide-react";
import type { ContinueWatchingItem } from "@/lib/episodes";
import { formatDuration } from "@/lib/duration";
import { progressPercent, remainingSeconds } from "@/lib/progress";

export default function ContinueWatching({
  items,
  href,
  linkLabel = "Your library",
  className = "",
}: {
  items: ContinueWatchingItem[];
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="continue-heading" className={className}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1.5 flex items-center gap-2">
            <History className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" /> Pick up where you left off
          </p>
          <h2 id="continue-heading" className="text-2xl font-extrabold tracking-tight text-white sm:text-[1.7rem]">
            Continue watching
          </h2>
        </div>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-xs font-bold text-fuchsia-200 underline decoration-fuchsia-300/40 underline-offset-4 transition hover:text-white"
          >
            {linkLabel}
          </Link>
        )}
      </div>

      <div
        role="list"
        aria-label="Continue watching"
        className="no-scrollbar -mx-4 flex scroll-pl-4 snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-7 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
      >
        {items.map((episode) => {
          const duration = episode.progressDuration || episode.durationSeconds;
          const percent = progressPercent(episode.progressSeconds, duration);
          const left = remainingSeconds(episode.progressSeconds, duration);
          const style = { "--accent": episode.accent, "--accent-2": episode.accent2 } as CSSProperties;
          return (
            <article
              key={episode.id}
              role="listitem"
              style={style}
              className="group w-[76vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
            >
              <Link
                href={`/watch/${episode.id}`}
                className="block rounded-2xl focus-visible:outline-offset-4"
                aria-label={`Resume ${episode.title} from ${episode.showTitle} — ${formatDuration(left)} left`}
              >
                <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] transition duration-500 group-hover:border-white/25 group-hover:shadow-[0_26px_55px_-24px_rgba(0,0,0,1)]">
                  <img
                    src={episode.coverUrl}
                    alt={`${episode.title} cover art`}
                    width={640}
                    height={360}
                    loading="lazy"
                    decoding="async"
                    sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 76vw"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/25" />
                  <span className="badge absolute left-3 top-3 border border-white/15 bg-black/60 text-white/90 shadow-lg backdrop-blur-md">
                    Resume
                  </span>
                  <span className="absolute bottom-4 right-3 rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white/90 backdrop-blur-sm">
                    {formatDuration(left)} left
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/45 text-white opacity-90 backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black sm:h-12 sm:w-12 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Play className="ml-0.5 h-4 w-4 fill-current sm:h-5 sm:w-5" />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/65" aria-hidden="true">
                    <div
                      className="h-full rounded-r-full bg-gradient-to-r from-fuchsia-400 to-violet-400 transition-[width] duration-500"
                      style={{ width: `${Math.max(percent, 4)}%` }}
                    />
                  </div>
                </div>
                <div className="mt-2.5 px-0.5 sm:mt-3">
                  <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/40 sm:text-[10px] sm:tracking-[0.18em]">
                    <span className="shrink-0 whitespace-nowrap text-[color:var(--accent)]">{episode.genre}</span>
                    <span aria-hidden="true" className="shrink-0">
                      ·
                    </span>
                    <span className="truncate">{episode.showTitle}</span>
                  </p>
                  <h3 className="mt-1 line-clamp-1 text-sm font-bold text-white transition-colors group-hover:text-[color:var(--accent)] sm:text-[15px]">
                    {episode.title}
                  </h3>
                  <p className="mt-1 truncate text-[11px] text-white/45 sm:text-xs">
                    {formatDuration(episode.progressSeconds)} watched · {formatDuration(left)} left
                  </p>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
