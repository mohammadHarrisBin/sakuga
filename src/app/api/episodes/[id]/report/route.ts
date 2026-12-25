import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { getDb, newId, nowIso } from "@/lib/db";
import { getEpisodeById } from "@/lib/episodes";
import { clientIpFromHeaders, consumeRateLimit, RATE_LIMITS, rateLimitKey, rateLimitMessage } from "@/lib/rate-limit";
import { REPORT_REASONS } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = withApiLogging("POST /api/episodes/[id]/report", async (request) => {
  const ip = clientIpFromHeaders(request.headers);
  const limit = consumeRateLimit(rateLimitKey("report", ip), RATE_LIMITS.report);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: rateLimitMessage("report", limit.retryAfterSeconds) },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: { episodeId?: string; reason?: string; details?: string; email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const episodeId = typeof body.episodeId === "string" ? body.episodeId : "";
  const episode = getEpisodeById(episodeId);
  if (!episode || episode.status === "deleted") {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }
  const reason = typeof body.reason === "string" ? body.reason : "";
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
    return NextResponse.json({ error: "Choose a reason for the report." }, { status: 400 });
  }
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 2000) : "";
  if (reason === "Other" && details.length < 5) {
    return NextResponse.json({ error: "Describe the issue (at least 5 characters)." }, { status: 400 });
  }

  const user = await getCurrentUser();
  let email = user?.email ?? "";
  if (!email && typeof body.email === "string" && body.email.trim()) {
    if (!EMAIL_RE.test(body.email.trim())) {
      return NextResponse.json({ error: "Enter a valid email address, or leave it blank." }, { status: 400 });
    }
    email = body.email.trim().toLowerCase();
  }

  getDb()
    .prepare("INSERT INTO reports (id, episode_id, reporter_email, reason, details, status, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?)")
    .run(newId("rep"), episodeId, email, reason, details, nowIso());
  return NextResponse.json({ ok: true, message: "Report received. Our team will review this episode." });
});
