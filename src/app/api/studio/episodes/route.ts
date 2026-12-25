import { NextResponse } from "next/server";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser } from "@/lib/auth";
import { createEpisodeFromForm, uploadRequestLimitBytes, uploadTooLargeMessage } from "@/lib/episode-upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApiLogging("POST /api/studio/episodes", async (request) => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to upload an episode." }, { status: 401 });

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

  const result = await createEpisodeFromForm(formData, user);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, episodeId: result.episodeId, message: result.message });
});
