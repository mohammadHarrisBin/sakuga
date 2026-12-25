import StudioShell from "@/components/StudioShell";
import EpisodeForm from "@/components/EpisodeForm";
import { requireUser } from "@/lib/auth";
import { listChannelShows } from "@/lib/episodes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Upload an episode — Creator Studio" };

export default async function UploadPage() {
  const user = await requireUser("/studio/upload");
  const shows = listChannelShows(user.channel.id).map((s) => ({ id: s.id, title: s.title }));
  const maxUploadMb = Math.max(1, Number(process.env.MAX_UPLOAD_MB ?? 300) || 300);

  return (
    <StudioShell user={user}>
      <div className="mb-7 max-w-2xl">
        <p className="eyebrow mb-1.5">Upload</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white">Put a new episode on Sakuga</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/50">
          Upload an episode up to <strong className="text-white/75">25 minutes</strong> long. Choose free or set your own
          price. You can save it as a draft first, and change details later.
        </p>
      </div>
      <EpisodeForm mode="create" shows={shows} maxUploadMb={maxUploadMb} />
    </StudioShell>
  );
}
