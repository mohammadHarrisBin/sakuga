import crypto from "node:crypto";

export type VideoContainer = "mp4" | "webm";
export type ImageKind = "jpg" | "png" | "webp";

export const ALLOWED_COVER_TYPES: Record<string, ImageKind> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const VIDEO_FAMILY_BY_MIME: Record<string, VideoContainer> = {
  "video/mp4": "mp4",
  "video/x-m4v": "mp4",
  "video/quicktime": "mp4",
  "video/webm": "webm",
};

/** Detect the real container from the first bytes, never from the filename. */
export function sniffVideoContainer(bytes: Uint8Array): VideoContainer | null {
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "webm";
  }
  if (bytes.length >= 8) {
    const brand = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (brand === "ftyp" || brand === "moov" || brand === "mdat" || brand === "free" || brand === "wide") {
      return "mp4";
    }
  }
  return null;
}

/** Detect the real image format from magic bytes. */
export function sniffImageType(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === "RIFF" &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/** MP4/MOV/M4V files share the ISO BMFF family; WebM must be WebM. */
export function videoExtensionMatchesContainer(extension: string, container: VideoContainer): boolean {
  const ext = extension.trim().toLowerCase();
  if (ext === "webm") return container === "webm";
  if (ext === "mp4" || ext === "m4v" || ext === "mov") return container === "mp4";
  return false;
}

/** The declared MIME type (if any) must be a video type in the same family as the extension. */
export function videoMimeCompatible(extension: string, mime: string): boolean {
  const type = mime.trim().toLowerCase();
  if (!type || type === "application/octet-stream") return true;
  const family = VIDEO_FAMILY_BY_MIME[type];
  if (!family) return false;
  return videoExtensionMatchesContainer(extension, family);
}

/**
 * Original filenames are never used on disk, but sanitise them before they
 * reach a log line or an error message.
 */
export function sanitizeUploadFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[^A-Za-z0-9._ -]/g, "_")
    .replace(/^\.+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "upload";
}

/** Random, safe filename for disk storage. The original filename is never reused. */
export function newStoredUploadName(extension: string): string {
  const ext = extension.trim().toLowerCase().replace(/^\./, "");
  const allowed = ["mp4", "m4v", "mov", "webm", "jpg", "png", "webp"];
  if (!allowed.includes(ext)) throw new Error("Unsupported upload extension.");
  return `${crypto.randomUUID()}.${ext}`;
}

export function safeStoredNamePattern(extensions: string[]): RegExp {
  return new RegExp(`^[a-f0-9-]{36}\\.(${extensions.join("|")})$`, "i");
}
