import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser, viewerFromUser } from "@/lib/auth";
import { clampWatchSeconds } from "@/lib/analytics";
import {
  addEpisodeWatchSeconds,
  canViewEpisode,
  getEpisodeById,
  getPurchase,
} from "@/lib/episodes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Add active playback seconds to today's watch-time rollup. The player sends
 * small batches while playing and on pause/leave. Requests are capped at 30
 * seconds each so minutes cannot be inflated in one call.
 */
export const POST = withApiLogging<Ctx>("POST /api/episodes/[id]/watch-time", async (request, ctx) => {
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
  if (isOwner || isAdmin) return NextResponse.json({ ok: true, counted: false });

  let body: { seconds?: number };
  try {
    body = (await request.json()) as { seconds?: number };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const seconds = clampWatchSeconds(body.seconds);
  if (seconds <= 0) return NextResponse.json({ ok: true, counted: false });

  const counted = addEpisodeWatchSeconds(episode.id, seconds);
  return NextResponse.json({ ok: true, counted });
});
