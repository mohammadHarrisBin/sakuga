import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { toggleFollow } from "@/lib/episodes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApiLogging("POST /api/follows", async (request) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to follow creators." }, { status: 401 });
  let body: { channelId?: string };
  try {
    body = (await request.json()) as { channelId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const channelId = typeof body.channelId === "string" ? body.channelId : "";
  const channel = getDb().prepare("SELECT id FROM channels WHERE id = ?").get(channelId) as { id: string } | undefined;
  if (!channel) return NextResponse.json({ error: "Creator not found." }, { status: 404 });
  if (user.channel.id === channel.id) {
    return NextResponse.json({ error: "You cannot follow your own channel." }, { status: 400 });
  }

  const following = toggleFollow(user.id, channel.id);
  const followers = (
    getDb().prepare("SELECT COUNT(*) AS c FROM follows WHERE channel_id = ?").get(channel.id) as { c: number }
  ).c;
  return NextResponse.json({ ok: true, following, followers });
});
