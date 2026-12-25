import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { canViewEpisode, getEpisodeById, getPurchase, saveWatchProgress } from "@/lib/episodes";
import { getCurrentUser, viewerFromUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApiLogging("POST /api/progress", async (request) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to save your progress." }, { status: 401 });

  let body: { episodeId?: string; positionSeconds?: number; durationSeconds?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const episodeId = typeof body.episodeId === "string" ? body.episodeId : "";
  const episode = getEpisodeById(episodeId);
  if (!episode || episode.status === "deleted" || episode.ownerSuspendedAt) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }
  const purchase = getPurchase(user.id, episode.id);
  if (!canViewEpisode(episode, viewerFromUser(user), purchase)) {
    return NextResponse.json({ error: "You cannot save progress for this episode." }, { status: 403 });
  }

  const positionSeconds = Number(body.positionSeconds);
  const clientDuration = Number(body.durationSeconds);
  if (!Number.isFinite(positionSeconds) || positionSeconds < 0 || !Number.isFinite(clientDuration) || clientDuration <= 0) {
    return NextResponse.json({ error: "Invalid progress values." }, { status: 400 });
  }

  // The stored episode duration is authoritative; fall back to the player's value when missing.
  const durationSeconds = episode.durationSeconds > 0 ? episode.durationSeconds : clientDuration;
  const saved = saveWatchProgress(user.id, episode.id, positionSeconds, durationSeconds);
  return NextResponse.json({ ok: true, progress: saved });
});
