import { z } from "zod";
import { getDb, newId, nowIso } from "./db";
import { getEpisodeById, createShowForChannel, type EpisodeRecord } from "./episodes";
import { dollarsToCents } from "./pricing";
import { AGE_RATING_VALUES, GENRES, MAX_EPISODE_SECONDS } from "./site";
import { DURATION_ERROR_MESSAGE, detectVideoDuration, videoContentType, videoExtension } from "./duration";
import { deleteVideo, putVideo } from "./storage";
import { deleteCoverIfManaged, isAllowedCoverType, MAX_COVER_BYTES, saveCover } from "./covers";
import { sniffVideoContainer, videoExtensionMatchesContainer, videoMimeCompatible } from "./upload-validation";
import type { CurrentUser } from "./auth";
import { excerpt } from "./utils";

export type UploadResult =
  | { ok: true; episodeId: string; message: string }
  | { ok: false; error: string; status: number };

export function uploadLimits() {
  const maxMb = Math.max(1, Number(process.env.MAX_UPLOAD_MB ?? 300) || 300);
  const maxVideoBytes = maxMb * 1024 * 1024;
  return { maxMb, maxVideoBytes, maxRequestBytes: maxVideoBytes + MAX_COVER_BYTES + 2 * 1024 * 1024 };
}

/** Hard cap for the whole multipart request, checked before the body is parsed. */
export function uploadRequestLimitBytes(): number {
  return uploadLimits().maxRequestBytes;
}

export function uploadTooLargeMessage(): string {
  return `Upload is too large. The video limit is ${uploadLimits().maxMb} MB per file.`;
}

const schema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters.").max(120, "Title must be 120 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(10, "Add a description of at least 10 characters.")
      .max(4000, "Description must be 4,000 characters or fewer."),
    genre: z.enum([...GENRES] as [string, ...string[]], { message: "Choose a genre." }),
    ageRating: z.enum(AGE_RATING_VALUES as [string, ...string[]], { message: "Choose an age rating." }),
    pricing: z.enum(["free", "paid"], { message: "Choose free or paid." }),
    price: z.string().trim().optional().default(""),
    showId: z.string().trim().min(1, "Choose a show."),
    newShowTitle: z.string().trim().max(80, "Show title must be 80 characters or fewer.").optional().default(""),
    newShowSynopsis: z.string().trim().max(800, "Show synopsis must be 800 characters or fewer.").optional().default(""),
    status: z.enum(["draft", "published"]).optional().default("draft"),
  })
  .superRefine((val, ctx) => {
    if (val.pricing === "paid" && dollarsToCents(val.price) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Enter a paid price between $0.99 and $99.99 in USD.",
      });
    }
    if (val.showId === "__new" && val.newShowTitle.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newShowTitle"],
        message: "Enter a title for the new show (at least 2 characters).",
      });
    }
  });

export type ParsedEpisodeFields = {
  title: string;
  description: string;
  genre: string;
  ageRating: string;
  priceCents: number;
  showId: string;
  newShowTitle: string;
  newShowSynopsis: string;
  status: "draft" | "published";
};

export function parseEpisodeFields(formData: FormData):
  | { ok: true; fields: ParsedEpisodeFields }
  | { ok: false; error: string; status: number } {
  const raw = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    genre: String(formData.get("genre") ?? ""),
    ageRating: String(formData.get("ageRating") ?? ""),
    pricing: String(formData.get("pricing") ?? "free"),
    price: String(formData.get("price") ?? ""),
    showId: String(formData.get("showId") ?? ""),
    newShowTitle: String(formData.get("newShowTitle") ?? ""),
    newShowSynopsis: String(formData.get("newShowSynopsis") ?? ""),
    status: String(formData.get("status") ?? "draft"),
  };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again.", status: 400 };
  }
  const v = parsed.data;
  const priceCents = v.pricing === "paid" ? dollarsToCents(v.price)! : 0;
  return {
    ok: true,
    fields: {
      title: v.title,
      description: v.description,
      genre: v.genre,
      ageRating: v.ageRating,
      priceCents,
      showId: v.showId,
      newShowTitle: v.newShowTitle,
      newShowSynopsis: v.newShowSynopsis,
      status: v.status,
    },
  };
}

type ValidatedVideo = { buffer: Buffer; durationSeconds: number; extension: string };

async function validateVideoFile(video: File): Promise<{ ok: true; video: ValidatedVideo } | { ok: false; error: string; status: number }> {
  if (video.size <= 0) return { ok: false, error: "The video file is empty.", status: 400 };
  const { maxVideoBytes } = uploadLimits();
  if (video.size > maxVideoBytes) {
    return { ok: false, error: uploadTooLargeMessage(), status: 413 };
  }
  const extension = videoExtension(video.name);
  if (!extension) {
    return { ok: false, error: "Upload an MP4, MOV, M4V, or WebM video.", status: 415 };
  }
  if (!videoMimeCompatible(extension, video.type)) {
    return { ok: false, error: "That video type does not match the file extension. Upload an MP4, MOV, M4V, or WebM video.", status: 415 };
  }
  const buffer = Buffer.from(await video.arrayBuffer());
  const container = sniffVideoContainer(new Uint8Array(buffer.subarray(0, 16)));
  if (!container || !videoExtensionMatchesContainer(extension, container)) {
    return { ok: false, error: "The video contents do not match a valid MP4, MOV, M4V, or WebM file.", status: 415 };
  }
  const durationSeconds = detectVideoDuration(new Uint8Array(buffer));
  if (durationSeconds === null) {
    return { ok: false, error: "Could not read the video's duration. Upload an MP4, MOV, M4V, or WebM file.", status: 400 };
  }
  if (durationSeconds > MAX_EPISODE_SECONDS + 0.5) {
    return { ok: false, error: DURATION_ERROR_MESSAGE, status: 400 };
  }
  if (durationSeconds <= 0) {
    return { ok: false, error: "The video has no playable duration.", status: 400 };
  }
  return { ok: true, video: { buffer, durationSeconds: Math.round(durationSeconds), extension } };
}

function getFile(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  if (value && typeof value === "object" && "arrayBuffer" in value && "size" in value) {
    const file = value as File;
    return file.size > 0 ? file : null;
  }
  return null;
}

type CoverResult = { ok: true; url: string } | { ok: false; error: string; status: number };

async function resolveCoverInput(file: File | null, existingUrl: string | null): Promise<CoverResult> {
  if (file) {
    if (!isAllowedCoverType(file.type)) {
      return { ok: false, error: "Cover must be a JPG, PNG, or WebP image.", status: 415 };
    }
    if (file.size > MAX_COVER_BYTES) {
      return { ok: false, error: "Cover image must be 8 MB or smaller.", status: 413 };
    }
    try {
      return { ok: true, url: await saveCover(file) };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Could not save the cover image.", status: 400 };
    }
  }
  if (existingUrl) return { ok: true, url: existingUrl };
  return { ok: false, error: "Add a cover image (JPG, PNG, or WebP, up to 8 MB).", status: 400 };
}

export async function createEpisodeFromForm(formData: FormData, user: CurrentUser): Promise<UploadResult> {
  const parsed = parseEpisodeFields(formData);
  if (!parsed.ok) return parsed;
  const fields = parsed.fields;
  const db = getDb();

  let showId = fields.showId;
  if (showId !== "__new") {
    const show = db.prepare("SELECT id, channel_id AS channelId FROM shows WHERE id = ?").get(showId) as
      | { id: string; channelId: string }
      | undefined;
    if (!show || show.channelId !== user.channel.id) {
      return { ok: false, error: "Choose one of your shows, or create a new one.", status: 400 };
    }
  }

  const videoFile = getFile(formData, "video");
  if (!videoFile) return { ok: false, error: "Choose a video file to upload.", status: 400 };
  const checkedVideo = await validateVideoFile(videoFile);
  if (!checkedVideo.ok) return checkedVideo;

  const coverFile = getFile(formData, "cover");
  const cover = await resolveCoverInput(coverFile, null);
  if (!cover.ok) return cover;

  let storedVideo: { key: string; provider: string } | null = null;
  try {
    storedVideo = await putVideo({
      data: checkedVideo.video.buffer,
      extension: checkedVideo.video.extension,
      title: fields.title,
    });

    if (showId === "__new") {
      const show = createShowForChannel({
        channelId: user.channel.id,
        title: fields.newShowTitle,
        synopsis: fields.newShowSynopsis || excerpt(fields.description, 280),
        genre: fields.genre,
        coverUrl: cover.url,
        accent: ["#8b5cf6", "#e11d48", "#22d3ee", "#f472b6"][Math.floor(Math.random() * 4)],
      });
      showId = show.id;
    }

    const id = newId("ep");
    const now = nowIso();
    db.prepare(
      `INSERT INTO episodes (id, show_id, channel_id, title, description, genre, age_rating, price_cents, cover_url, video_key, video_provider, duration_seconds, status, views, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      id,
      showId,
      user.channel.id,
      fields.title,
      fields.description,
      fields.genre,
      fields.ageRating,
      fields.priceCents,
      cover.url,
      storedVideo.key,
      storedVideo.provider,
      checkedVideo.video.durationSeconds,
      fields.status,
      now,
      now,
    );
    return {
      ok: true,
      episodeId: id,
      message: fields.status === "published" ? "Episode published. It is live on Sakuga." : "Episode saved as a draft.",
    };
  } catch (err) {
    if (storedVideo) await deleteVideo(storedVideo.key, storedVideo.provider);
    await deleteCoverIfManaged(cover.url);
    console.error("Episode upload failed:", err);
    return { ok: false, error: "Could not save the episode. Check storage settings and try again.", status: 500 };
  }
}

export async function updateEpisodeFromForm(
  episodeId: string,
  formData: FormData,
  user: CurrentUser,
): Promise<UploadResult> {
  const existing: EpisodeRecord | null = getEpisodeById(episodeId);
  if (!existing) return { ok: false, error: "Episode not found.", status: 404 };
  if (existing.channelId !== user.channel.id) return { ok: false, error: "You do not own this episode.", status: 403 };
  if (existing.status === "removed") {
    return { ok: false, error: "This episode was taken down and cannot be edited.", status: 409 };
  }
  if (existing.status === "deleted") return { ok: false, error: "Episode not found.", status: 404 };

  const parsed = parseEpisodeFields(formData);
  if (!parsed.ok) return parsed;
  const fields = parsed.fields;
  const db = getDb();

  let showId = fields.showId;
  if (showId !== "__new") {
    const show = db.prepare("SELECT id, channel_id AS channelId FROM shows WHERE id = ?").get(showId) as
      | { id: string; channelId: string }
      | undefined;
    if (!show || show.channelId !== user.channel.id) {
      return { ok: false, error: "Choose one of your shows, or create a new one.", status: 400 };
    }
  }

  const videoFile = getFile(formData, "video");
  let newVideo: { buffer: Buffer; durationSeconds: number; extension: string } | null = null;
  if (videoFile) {
    const checked = await validateVideoFile(videoFile);
    if (!checked.ok) return checked;
    newVideo = checked.video;
  }

  const coverFile = getFile(formData, "cover");
  const cover = await resolveCoverInput(coverFile, existing.coverUrl);
  if (!cover.ok) return cover;
  const replacingCover = cover.url !== existing.coverUrl;

  let storedVideo: { key: string; provider: string } | null = null;
  try {
    if (newVideo) {
      storedVideo = await putVideo({ data: newVideo.buffer, extension: newVideo.extension, title: fields.title });
    }
    if (showId === "__new") {
      const show = createShowForChannel({
        channelId: user.channel.id,
        title: fields.newShowTitle,
        synopsis: fields.newShowSynopsis || excerpt(fields.description, 280),
        genre: fields.genre,
        coverUrl: cover.url,
        accent: existing.accent,
      });
      showId = show.id;
    }

    db.prepare(
      `UPDATE episodes
       SET show_id = ?, title = ?, description = ?, genre = ?, age_rating = ?, price_cents = ?, cover_url = ?,
           video_key = ?, video_provider = ?, duration_seconds = ?, updated_at = ?
       WHERE id = ? AND channel_id = ?`,
    ).run(
      showId,
      fields.title,
      fields.description,
      fields.genre,
      fields.ageRating,
      fields.priceCents,
      cover.url,
      storedVideo?.key ?? existing.videoKey,
      storedVideo?.provider ?? existing.videoProvider,
      newVideo?.durationSeconds ?? existing.durationSeconds,
      nowIso(),
      episodeId,
      user.channel.id,
    );

    if (storedVideo) await deleteVideo(existing.videoKey, existing.videoProvider);
    if (replacingCover) await deleteCoverIfManaged(existing.coverUrl);

    return { ok: true, episodeId, message: "Episode updated." };
  } catch (err) {
    if (storedVideo) await deleteVideo(storedVideo.key, storedVideo.provider);
    if (replacingCover) await deleteCoverIfManaged(cover.url);
    console.error("Episode update failed:", err);
    return { ok: false, error: "Could not save the changes. Try again.", status: 500 };
  }
}
