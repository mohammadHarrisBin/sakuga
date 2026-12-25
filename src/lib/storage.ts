import fs from "node:fs/promises";
import path from "node:path";
import { newStoredUploadName } from "./upload-validation";
import { contentTypeForKey } from "./media";

export { contentTypeForKey };

export type VideoProvider = "local" | "bunny" | "demo";

export function configuredStorageProvider(): "local" | "bunny" {
  return (process.env.VIDEO_STORAGE ?? "local").trim().toLowerCase() === "bunny" ? "bunny" : "local";
}

export function videosDir(): string {
  return path.join(process.cwd(), "data", "uploads", "videos");
}

export function localVideoPath(key: string): string | null {
  if (!key || key.includes("/") || key.includes("\\") || key.includes("..")) return null;
  return path.join(videosDir(), key);
}

export function demoVideoPath(key: string): string | null {
  if (!/^[a-z0-9-]+$/.test(key)) return null;
  return path.join(process.cwd(), "public", "demo", "videos", `${key}.mp4`);
}

type BunnyConfig = { libraryId: string; apiKey: string; host: string };

export function bunnyConfig(): BunnyConfig | null {
  const libraryId = (process.env.BUNNY_STREAM_LIBRARY_ID ?? "").trim();
  const apiKey = (process.env.BUNNY_STREAM_API_KEY ?? "").trim();
  const host = (process.env.BUNNY_STREAM_API_HOST ?? "https://video.bunnycdn.com").trim().replace(/\/$/, "");
  if (!libraryId || !apiKey) return null;
  return { libraryId, apiKey, host };
}

export function bunnyEmbedUrl(videoKey: string): string | null {
  const libraryId = (process.env.BUNNY_STREAM_LIBRARY_ID ?? "").trim();
  if (!libraryId || !videoKey) return null;
  return `https://iframe.mediadelivery.net/embed/${encodeURIComponent(libraryId)}/${encodeURIComponent(
    videoKey,
  )}?autoplay=false&responsive=true`;
}

async function bunnyRequest(cfg: BunnyConfig, pathname: string, init: RequestInit): Promise<Response> {
  const url = `${cfg.host}${pathname}`;
  const response = await fetch(url, {
    ...init,
    headers: { AccessKey: cfg.apiKey, accept: "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  return response;
}

async function putBunnyVideo(input: {
  data: Buffer;
  title: string;
}): Promise<{ key: string; provider: "bunny" }> {
  const cfg = bunnyConfig();
  if (!cfg) throw new Error("Bunny Stream is selected but BUNNY_STREAM_LIBRARY_ID or BUNNY_STREAM_API_KEY is missing.");

  const createRes = await bunnyRequest(cfg, `/library/${cfg.libraryId}/videos`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: input.title.slice(0, 200) }),
  });
  if (!createRes.ok) throw new Error(`Bunny Stream could not create the video (${createRes.status}).`);
  const created = (await createRes.json()) as { guid?: string };
  if (!created.guid) throw new Error("Bunny Stream did not return a video id.");

  const uploadRes = await bunnyRequest(cfg, `/library/${cfg.libraryId}/videos/${created.guid}`, {
    method: "PUT",
    headers: { "content-type": "application/octet-stream" },
    body: new Uint8Array(input.data),
  });
  if (!uploadRes.ok) {
    await bunnyRequest(cfg, `/library/${cfg.libraryId}/videos/${created.guid}`, { method: "DELETE" }).catch(() => {});
    throw new Error(`Bunny Stream rejected the upload (${uploadRes.status}).`);
  }
  return { key: created.guid, provider: "bunny" };
}

async function deleteBunnyVideo(key: string): Promise<void> {
  const cfg = bunnyConfig();
  if (!cfg) return;
  await bunnyRequest(cfg, `/library/${cfg.libraryId}/videos/${encodeURIComponent(key)}`, { method: "DELETE" }).catch(
    () => {},
  );
}

export type StoredVideo = { key: string; provider: "local" | "bunny" };

/**
 * Save an uploaded video with the configured storage adapter.
 * Local: private disk under data/uploads/videos (served only through the access-checked stream route).
 * Bunny: the Stream library API (encoding + delivery handled by Bunny).
 */
export async function putVideo(input: {
  data: Buffer;
  extension: string;
  title: string;
}): Promise<StoredVideo> {
  if (configuredStorageProvider() === "bunny") {
    return putBunnyVideo({ data: input.data, title: input.title });
  }
  // Random storage key: the uploader's original filename never touches the disk.
  const key = newStoredUploadName(input.extension);
  await fs.mkdir(videosDir(), { recursive: true });
  await fs.writeFile(path.join(videosDir(), key), input.data);
  return { key, provider: "local" };
}

/** Best-effort cleanup when an episode is deleted or a video is replaced. */
export async function deleteVideo(key: string, provider: string): Promise<void> {
  if (!key) return;
  if (provider === "demo") return;
  if (provider === "bunny") {
    await deleteBunnyVideo(key);
    return;
  }
  const file = localVideoPath(key);
  if (!file) return;
  await fs.unlink(file).catch(() => {});
}

export function storageModeLabel(): string {
  if (configuredStorageProvider() === "bunny") {
    return bunnyConfig() ? "Bunny Stream" : "Bunny Stream (keys missing)";
  }
  return "Local disk";
}
