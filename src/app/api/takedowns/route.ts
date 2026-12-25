import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getDb, newId, nowIso } from "@/lib/db";
import { clientIpFromHeaders, consumeRateLimit, RATE_LIMITS, rateLimitKey, rateLimitMessage } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = withApiLogging("POST /api/takedowns", async (request) => {
  const ip = clientIpFromHeaders(request.headers);
  const limit = consumeRateLimit(rateLimitKey("takedown", ip), RATE_LIMITS.takedown);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: rateLimitMessage("takedown", limit.retryAfterSeconds) },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: {
    name?: string;
    email?: string;
    contentUrl?: string;
    workTitle?: string;
    description?: string;
    goodFaith?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const contentUrl = (body.contentUrl ?? "").trim();
  const workTitle = (body.workTitle ?? "").trim();
  const description = (body.description ?? "").trim();
  const goodFaith = body.goodFaith === true;

  if (name.length < 2) return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (contentUrl.length < 3) return NextResponse.json({ error: "Add the Sakuga link or episode title you are reporting." }, { status: 400 });
  if (workTitle.length < 2) return NextResponse.json({ error: "Name the work that was copied." }, { status: 400 });
  if (description.length < 20) {
    return NextResponse.json({ error: "Describe the infringement in at least 20 characters." }, { status: 400 });
  }
  if (!goodFaith) {
    return NextResponse.json({ error: "Confirm that you own the work or are authorized to act for its owner." }, { status: 400 });
  }

  getDb()
    .prepare(
      "INSERT INTO takedowns (id, name, email, content_url, work_title, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)",
    )
    .run(newId("td"), name, email, contentUrl.slice(0, 500), workTitle.slice(0, 200), description.slice(0, 4000), nowIso());

  return NextResponse.json({
    ok: true,
    message: "Takedown request received. We review requests and respond by email, usually within a few business days.",
  });
});
