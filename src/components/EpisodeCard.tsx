import type { CSSProperties } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { EpisodeRecord } from "@/lib/episodes";
import { formatDuration } from "@/lib/duration";
import { priceLabel } from "@/lib/pricing";
import { compactNumber } from "@/lib/utils";
import { ageRatingLabel } from "@/lib/site";

export default function EpisodeCard({
  episode,
  showShow = true,
  owned = false,
}: {
  episode: EpisodeRecord;
  showShow?: boolean;
  owned?: boolean;
}) {
  const isFree = episode.priceCents <= 0;
  const style = { "--accent": episode.accent, "--accent-2": episode.accent2 } as CSSProperties;
  return (
    <article className="group" style={style}>
      <Link href={`/watch/${episode.id}`} className="block rounded-2xl focus-visible:outline-offset-4" aria-label={`Watch ${episode.title}`}>
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] transition duration-500 group-hover:border-white/25 group-hover:shadow-[0_26px_55px_-24px_rgba(0,0,0,1)]">
          <img
            src={episode.coverUrl}
            alt={`${episode.title} cover art`}
            width={640}
            height={360}
            loading="lazy"
            decoding="async"
            sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 48vw"
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/25" />
          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
            <span className={`badge ${owned ? "badge-accent" : isFree ? "badge-free" : "badge-paid"} shadow-lg`}>
              {owned ? "Owned" : priceLabel(episode.priceCents)}
            </span>
            {episode.ageRating !== "all" && (
              <span className="badge bg-black/55 text-white/85 backdrop-blur-md">{ageRatingLabel(episode.ageRating)}</span>
            )}
            {episode.status !== "published" && (
              <span className="badge border border-amber-300/30 bg-black/70 text-amber-200 backdrop-blur-md">Unavailable</span>
            )}
          </div>
          <span className="absolute bottom-3 right-3 rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white/90 backdrop-blur-sm">
            {formatDuration(episode.durationSeconds)}
          </span>
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/45 text-white opacity-90 backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black sm:h-12 sm:w-12 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <Play className="ml-0.5 h-4 w-4 fill-current sm:h-5 sm:w-5" />
          </span>
        </div>
        <div className="mt-2.5 px-0.5 sm:mt-3">
          {showShow && (
            <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/40 sm:text-[10px] sm:tracking-[0.18em]">
              <span className="shrink-0 whitespace-nowrap text-[color:var(--accent)]">{episode.genre}</span>
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="truncate">{episode.showTitle}</span>
            </p>
          )}
          <h3 className="mt-1 line-clamp-1 text-sm font-bold text-white transition-colors group-hover:text-[color:var(--accent)] sm:text-[15px]">
            {episode.title}
          </h3>
          <p className="mt-1 truncate text-[11px] text-white/45 sm:text-xs">
            {episode.channelName} · {compactNumber(episode.views)} views
          </p>
        </div>
      </Link>
    </article>
  );
}
