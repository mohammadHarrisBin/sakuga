import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import StudioShell from "@/components/StudioShell";
import EpisodeForm from "@/components/EpisodeForm";
import { requireUser } from "@/lib/auth";
import { getEpisodeById, listChannelShows } from "@/lib/episodes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit episode — Creator Studio" };

type Props = { params: Promise<{ id: string }> };

export default async function EditEpisodePage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/studio/episodes/${id}/edit`);
  const episode = getEpisodeById(id);
  if (!episode || episode.status === "deleted" || episode.channelId !== user.channel.id) notFound();

  const shows = listChannelShows(user.channel.id).map((s) => ({ id: s.id, title: s.title }));
  if (!shows.some((s) => s.id === episode.showId)) shows.push({ id: episode.showId, title: episode.showTitle });
  const maxUploadMb = Math.max(1, Number(process.env.MAX_UPLOAD_MB ?? 300) || 300);

  return (
    <StudioShell user={user}>
      <div className="mb-7">
        <Link href="/studio/episodes" className="inline-flex items-center gap-2 text-xs font-bold text-white/50 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to episodes
        </Link>
        <p className="eyebrow mb-1.5 mt-4">Edit episode</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white">{episode.title}</h2>
        <p className="mt-2 text-sm text-white/50">
          Update the details, cover, pricing, or video. Leave the video and cover blank to keep what is already there.
        </p>
      </div>

      {episode.status === "removed" ? (
        <div className="card flex flex-col items-start gap-3 border-rose-400/25 bg-rose-500/[0.06] p-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-200"><ShieldAlert className="h-5 w-5" aria-hidden="true" /></span>
          <h3 className="text-lg font-extrabold text-white">This episode was taken down</h3>
          <p className="max-w-xl text-sm leading-relaxed text-white/55">
            An admin removed this episode after a report or takedown request. It cannot be edited or republished. Contact
            Sakuga support if you believe this was a mistake.
          </p>
          <Link href="/studio/episodes" className="btn btn-ghost mt-2">Back to episodes</Link>
        </div>
      ) : (
        <EpisodeForm
          mode="edit"
          shows={shows}
          maxUploadMb={maxUploadMb}
          initial={{
            id: episode.id,
            title: episode.title,
            description: episode.description,
            genre: episode.genre,
            ageRating: episode.ageRating,
            priceCents: episode.priceCents,
            showId: episode.showId,
            coverUrl: episode.coverUrl,
            status: episode.status,
            durationSeconds: episode.durationSeconds,
            videoProvider: episode.videoProvider,
          }}
        />
      )}
    </StudioShell>
  );
}
