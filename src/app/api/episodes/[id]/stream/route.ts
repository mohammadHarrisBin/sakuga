import fs from "node:fs";
import fsp from "node:fs/promises";
import { Readable } from "node:stream";
import { withApiLogging } from "@/lib/api-log";
import { getCurrentUser, viewerFromUser } from "@/lib/auth";
import { canViewEpisode, getEpisodeById, getPurchase } from "@/lib/episodes";
import { contentTypeForKey, demoVideoPath, localVideoPath } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function streamBody(filePath: string, start?: number, end?: number): ReadableStream {
  const stream = fs.createReadStream(filePath, start !== undefined && end !== undefined ? { start, end } : undefined);
  return Readable.toWeb(stream) as unknown as ReadableStream;
}

/**
 * Access-checked video delivery for locally stored and demo videos.
 * Supports HTTP Range requests so the player can seek. Paid episodes are only
 * served to their owner, the creator, an admin, or a buyer with a paid purchase.
 */
export const GET = withApiLogging<Ctx>("GET /api/episodes/[id]/stream", async (request, ctx) => {
  const { id } = await ctx.params;
  const episode = getEpisodeById(id);
  if (!episode) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();
  if (episode.ownerSuspendedAt && user?.role !== "admin") {
    return new Response("Not found", { status: 404 });
  }
  const purchase = user ? getPurchase(user.id, episode.id) : null;
  if (!canViewEpisode(episode, viewerFromUser(user), purchase)) {
    return new Response("You do not have access to this episode.", { status: 403 });
  }

  let filePath: string | null = null;
  if (episode.videoProvider === "demo") filePath = demoVideoPath(episode.videoKey);
  else if (episode.videoProvider === "local") filePath = localVideoPath(episode.videoKey);
  if (!filePath) return new Response("This video is delivered by the streaming provider.", { status: 404 });

  let stat: fs.Stats;
  try {
    stat = await fsp.stat(/*turbopackIgnore: true*/ filePath);
  } catch {
    return new Response("Video file is missing.", { status: 404 });
  }
  if (!stat.isFile()) return new Response("Video file is missing.", { status: 404 });

  const size = stat.size;
  const contentType = episode.videoProvider === "demo" ? "video/mp4" : contentTypeForKey(episode.videoKey);
  const rangeHeader = request.headers.get("range");
  const baseHeaders: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
  };

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return new Response("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    let start = match[1] ? Number(match[1]) : NaN;
    let end = match[2] ? Number(match[2]) : NaN;
    if (Number.isNaN(start) && Number.isNaN(end)) {
      return new Response("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    if (Number.isNaN(start)) {
      // Suffix range: last N bytes.
      start = Math.max(0, size - end);
      end = size - 1;
    } else if (Number.isNaN(end) || end >= size) {
      end = size - 1;
    }
    if (start > end || start >= size || start < 0) {
      return new Response("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const chunkSize = end - start + 1;
    return new Response(streamBody(filePath, start, end), {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(chunkSize),
      },
    });
  }

  return new Response(streamBody(filePath), {
    status: 200,
    headers: { ...baseHeaders, "Content-Length": String(size) },
  });
});
