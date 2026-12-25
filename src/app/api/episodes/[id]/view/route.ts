import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser, viewerFromUser } from "@/lib/auth";
import { canViewEpisode, getEpisodeById, getPurchase, recordEpisodeView } from "@/lib/episodes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Count one view when playback starts. Creators and admins previewing their own
 * or any episode do not add to the count. Only published, viewable episodes count.
 */
export const POST = withApiLogging<Ctx>("POST /api/episodes/[id]/view", async (_request, ctx) => {
  const { id } = await ctx.params;
  const episode = getEpisodeById(id);
  if (!episode || episode.status !== "published" || episode.ownerSuspendedAt) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const purchase = user ? getPurchase(user.id, episode.id) : null;
  if (!canViewEpisode(episode, viewerFromUser(user), purchase)) {
    return NextResponse.json({ error: "You do not have access to this episode." }, { status: 403 });
  }
  const isOwner = !!user && user.channel.id === episode.channelId;
  const isAdmin = user?.role === "admin";
  if (isOwner || isAdmin) {
    return NextResponse.json({ ok: true, counted: false, views: episode.views });
  }

  const views = recordEpisodeView(episode.id);
  if (views === null) return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  return NextResponse.json({ ok: true, counted: true, views });
});
