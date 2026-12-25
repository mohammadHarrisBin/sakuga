import fs from "node:fs/promises";
import path from "node:path";
import { ALLOWED_COVER_TYPES, newStoredUploadName, sniffImageType } from "./upload-validation";

export const MAX_COVER_BYTES = 8 * 1024 * 1024;

export function coversDir(): string {
  return path.join(process.cwd(), "data", "uploads", "covers");
}

export function isAllowedCoverType(type: string): boolean {
  return type in ALLOWED_COVER_TYPES;
}

export function coverFilePath(name: string): string | null {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(name)) return null;
  return path.join(coversDir(), name);
}

export function coverContentType(name: string): string {
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

/** Persist an uploaded cover image and return its public URL. */
export async function saveCover(file: File): Promise<string> {
  if (!isAllowedCoverType(file.type)) {
    throw new Error("Cover must be a JPG, PNG, or WebP image.");
  }
  if (file.size <= 0) throw new Error("Cover image is empty.");
  if (file.size > MAX_COVER_BYTES) throw new Error("Cover image must be 8 MB or smaller.");

  const expected = ALLOWED_COVER_TYPES[file.type];
  const data = Buffer.from(await file.arrayBuffer());
  const actual = sniffImageType(new Uint8Array(data.subarray(0, 16)));
  if (!actual) throw new Error("Cover file is not a valid JPG, PNG, or WebP image.");
  if (actual !== expected) throw new Error("Cover file contents do not match its image type.");

  // The client filename is never used. Store a random name with the verified extension.
  const name = newStoredUploadName(actual);
  await fs.mkdir(coversDir(), { recursive: true });
  await fs.writeFile(path.join(coversDir(), name), data);
  return `/api/covers/${name}`;
}

export function isManagedCoverUrl(url: string): boolean {
  return /^\/api\/covers\/[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(url);
}

export async function deleteCoverIfManaged(url: string): Promise<void> {
  if (!isManagedCoverUrl(url)) return;
  const name = url.split("/").pop() ?? "";
  const file = coverFilePath(name);
  if (file) await fs.unlink(file).catch(() => {});
}
