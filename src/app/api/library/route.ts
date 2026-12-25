import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isInLibrary, toggleLibrary } from "@/lib/episodes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApiLogging("POST /api/library", async (request) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to keep a library." }, { status: 401 });
  let body: { episodeId?: string };
  try {
    body = (await request.json()) as { episodeId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const episodeId = typeof body.episodeId === "string" ? body.episodeId : "";
  const episode = getDb().prepare("SELECT id FROM episodes WHERE id = ? AND status = 'published'").get(episodeId) as
    | { id: string }
    | undefined;
  if (!episode) return NextResponse.json({ error: "Episode not found." }, { status: 404 });

  const saved = toggleLibrary(user.id, episode.id);
  return NextResponse.json({ ok: true, saved, wasSaved: !saved && isInLibrary(user.id, episode.id) });
});
