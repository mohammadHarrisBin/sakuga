import Link from "next/link";
import { CheckCircle2, Clapperboard, Eye, Film, Plus, Upload } from "lucide-react";
import StudioShell from "@/components/StudioShell";
import EpisodeRowActions from "@/components/EpisodeRowActions";
import { requireUser } from "@/lib/auth";
import { getStudioOverview, type EpisodeStatus } from "@/lib/episodes";
import { formatDuration } from "@/lib/duration";
import { priceLabel } from "@/lib/pricing";
import { ageRatingLabel } from "@/lib/site";
import { compactNumber, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your episodes — Creator Studio" };

function StatusBadge({ status }: { status: EpisodeStatus }) {
  if (status === "published") return <span className="badge border border-emerald-300/25 bg-emerald-400/15 text-emerald-200">Published</span>;
  if (status === "draft") return <span className="badge border border-amber-300/25 bg-amber-400/10 text-amber-200">Draft</span>;
  if (status === "removed") return <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-200">Taken down by admin</span>;
  return <span className="badge badge-soft">Deleted</span>;
}

export default async function StudioEpisodesPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("/studio/episodes");
  const overview = getStudioOverview(user.id);
  if (!overview) return null;
  const { episodes } = overview;

  return (
    <StudioShell user={user}>
      <div className="space-y-6">
        {sp.saved === "1" && (
          <div role="status" className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-50">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" /> Saved. Your changes are live.
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-1.5">Manage</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Your episodes</h2>
            <p className="mt-1.5 text-sm text-white/50">Publish, unpublish, edit, or delete episodes. Drafts are only visible to you.</p>
          </div>
          <Link href="/studio/upload" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> New episode</Link>
        </div>

        {episodes.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200"><Clapperboard className="h-6 w-6" aria-hidden="true" /></span>
            <h3 className="mt-4 text-xl font-extrabold text-white">No episodes yet</h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/50">
              Upload your first episode to get your channel going. Max length is 25 minutes; free or paid is up to you.
            </p>
            <Link href="/studio/upload" className="btn btn-primary btn-lg mt-5"><Upload className="h-4 w-4" aria-hidden="true" /> Upload an episode</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {episodes.map((ep) => (
              <article key={ep.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/30 md:w-48">
                    <img src={ep.coverUrl} alt="" width={320} height={180} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    {ep.status === "removed" && <div className="absolute inset-0 bg-black/60" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={ep.status} />
                      <span className={`badge ${ep.priceCents > 0 ? "badge-paid bg-white/[0.06]" : "border border-emerald-300/20 bg-emerald-400/10 text-emerald-200"}`}>
                        {priceLabel(ep.priceCents)}
                      </span>
                      <span className="badge badge-soft">{ageRatingLabel(ep.ageRating)}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold leading-tight tracking-tight text-white">{ep.title}</h3>
                    <p className="mt-1 text-xs font-semibold text-white/45">
                      {ep.showTitle} · {ep.genre} · {formatDuration(ep.durationSeconds)} · {compactNumber(ep.views)} views · Updated {formatDate(ep.updatedAt)}
                    </p>
                    <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-white/50">{ep.description}</p>

                    {ep.status === "removed" && (
                      <p className="mt-3 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100">
                        An admin took this episode down after a report or takedown request. It cannot be edited or republished.
                        Contact support if you believe this is a mistake.
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {ep.status === "published" && (
                        <Link href={`/watch/${ep.id}`} className="btn btn-ghost btn-sm">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" /> View page
                        </Link>
                      )}
                      {ep.status === "draft" && (
                        <Link href={`/watch/${ep.id}`} className="btn btn-ghost btn-sm">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Preview
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 md:max-w-[300px]">
                    <EpisodeRowActions episodeId={ep.id} status={ep.status} title={ep.title} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="flex items-start gap-2 text-xs leading-relaxed text-white/35">
          <Film className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Deleting an episode hides it from viewers and removes the stored video. Past sales stay in your earnings records.
        </p>
      </div>
    </StudioShell>
  );
}
