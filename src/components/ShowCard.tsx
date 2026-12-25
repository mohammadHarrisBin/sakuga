import type { CSSProperties } from "react";
import Link from "next/link";
import { Layers, Play } from "lucide-react";
import type { ShowRecord } from "@/lib/episodes";

export default function ShowCard({ show }: { show: ShowRecord }) {
  const style = { "--accent": show.accent, "--accent-2": show.accent2 } as CSSProperties;
  return (
    <Link
      href={`/shows/${show.slug}`}
      style={style}
      className="group relative block overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] transition duration-500 hover:-translate-y-1 hover:border-white/20"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={show.coverUrl}
          alt={`${show.title} key art`}
          width={640}
          height={400}
          loading="lazy"
          decoding="async"
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 48vw, 82vw"
          className="h-full w-full object-cover object-[72%_center] transition duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08050f] via-[#08050f]/25 to-transparent" />
        <div
          className="absolute inset-0 opacity-35 mix-blend-soft-light transition-opacity duration-500 group-hover:opacity-55"
          style={{ background: `linear-gradient(135deg, ${show.accent}, transparent 55%, ${show.accent2})` }}
        />
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span className="badge bg-black/55 text-white backdrop-blur-md">{show.genre}</span>
        </div>
        <span
          aria-hidden="true"
          className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur-md transition duration-300 group-hover:opacity-100"
        >
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
          {show.jpTitle && (
            <p className="font-jp text-[11px] font-bold tracking-[0.28em] text-white/70">{show.jpTitle}</p>
          )}
          <h3 className="mt-0.5 font-brush text-2xl leading-tight text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.7)] sm:text-[1.7rem]">
            {show.title}
          </h3>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white/85">{show.channelName}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-white/40">{show.synopsis}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-white/60">
          <Layers className="h-3 w-3" aria-hidden="true" />
          {show.episodeCount} {show.episodeCount === 1 ? "ep" : "eps"}
        </span>
      </div>
    </Link>
  );
}
