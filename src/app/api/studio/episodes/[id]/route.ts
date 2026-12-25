import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { updateEpisodeFromForm, uploadRequestLimitBytes, uploadTooLargeMessage } from "@/lib/episode-upload";
import { getEpisodeById } from "@/lib/episodes";
import { getDb, nowIso } from "@/lib/db";
import { deleteVideo } from "@/lib/storage";
import { deleteCoverIfManaged } from "@/lib/covers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withApiLogging<Ctx>("PUT /api/studio/episodes/[id]", async (request, ctx) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to edit episodes." }, { status: 401 });
  const { id } = await ctx.params;

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > uploadRequestLimitBytes()) {
    return NextResponse.json({ error: uploadTooLargeMessage() }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload could not be read. Try a smaller file." }, { status: 400 });
  }
  const result = await updateEpisodeFromForm(id, formData, user);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, episodeId: id, message: result.message });
});

export const PATCH = withApiLogging<Ctx>("PATCH /api/studio/episodes/[id]", async (request, ctx) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to manage episodes." }, { status: 401 });
  const { id } = await ctx.params;
  const episode = getEpisodeById(id);
  if (!episode || episode.status === "deleted") return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  if (episode.channelId !== user.channel.id) {
    return NextResponse.json({ error: "You do not own this episode." }, { status: 403 });
  }
  if (episode.status === "removed") {
    return NextResponse.json({ error: "This episode was taken down by an admin and cannot be republished." }, { status: 409 });
  }

  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body.status !== "published" && body.status !== "draft") {
    return NextResponse.json({ error: "Status must be published or draft." }, { status: 400 });
  }
  if (body.status === "published" && (!episode.videoKey || !episode.coverUrl)) {
    return NextResponse.json({ error: "Add a video and cover before publishing." }, { status: 400 });
  }
  getDb().prepare("UPDATE episodes SET status = ?, updated_at = ? WHERE id = ?").run(body.status, nowIso(), id);
  return NextResponse.json({ ok: true, status: body.status });
});

export const DELETE = withApiLogging<Ctx>("DELETE /api/studio/episodes/[id]", async (_request, ctx) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to manage episodes." }, { status: 401 });
  const { id } = await ctx.params;
  const episode = getEpisodeById(id);
  if (!episode || episode.status === "deleted") return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  if (episode.channelId !== user.channel.id) {
    return NextResponse.json({ error: "You do not own this episode." }, { status: 403 });
  }

  // Soft delete: purchase and earning records must survive even after the video is gone.
  getDb()
    .prepare("UPDATE episodes SET status = 'deleted', updated_at = ? WHERE id = ?")
    .run(nowIso(), id);
  await deleteVideo(episode.videoKey, episode.videoProvider);
  await deleteCoverIfManaged(episode.coverUrl);
  return NextResponse.json({ ok: true });
});
