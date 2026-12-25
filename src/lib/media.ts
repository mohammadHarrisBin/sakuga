/** Client-safe media helpers. No Node.js imports here. */
export function contentTypeForKey(key: string): string {
  const ext = key.toLowerCase().split(".").pop();
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "video/mp4";
}
