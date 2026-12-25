import { MAX_EPISODE_SECONDS } from "./site";

export const DURATION_ERROR_MESSAGE = "Episodes can be at most 25 minutes long.";

function fourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function parseMp4Duration(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const len = bytes.byteLength;

  function findMvhd(start: number, end: number): number | null {
    let p = start;
    while (p + 8 <= end) {
      let size = view.getUint32(p);
      const type = fourCC(bytes, p + 4);
      let header = 8;
      if (size === 1) {
        if (p + 16 > end) return null;
        const big = view.getBigUint64(p + 8);
        if (big > BigInt(Number.MAX_SAFE_INTEGER)) return null;
        size = Number(big);
        header = 16;
      } else if (size === 0) {
        size = end - p;
      }
      if (size < header || p + size > end) return null;

      if (type === "mvhd") {
        if (p + header + 4 > end) return null;
        const version = bytes[p + header];
        let timescale: number;
        let duration: number;
        if (version === 1) {
          if (p + header + 32 > end) return null;
          timescale = view.getUint32(p + header + 20);
          duration = Number(view.getBigUint64(p + header + 24));
        } else {
          if (p + header + 20 > end) return null;
          timescale = view.getUint32(p + header + 12);
          duration = view.getUint32(p + header + 16);
        }
        if (timescale > 0 && duration > 0) return duration / timescale;
        return null;
      }
      p += size;
    }
    return null;
  }

  let offset = 0;
  while (offset + 8 <= len) {
    let size = view.getUint32(offset);
    const type = fourCC(bytes, offset + 4);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > len) return null;
      const big = view.getBigUint64(offset + 8);
      if (big > BigInt(Number.MAX_SAFE_INTEGER)) return null;
      size = Number(big);
      header = 16;
    } else if (size === 0) {
      size = len - offset;
    }
    if (size < header) return null;

    if (type === "moov") {
      return findMvhd(offset + header, Math.min(len, offset + size));
    }
    offset += size;
  }
  return null;
}

function readEbmlId(bytes: Uint8Array, pos: number): { id: number; length: number } | null {
  if (pos >= bytes.length) return null;
  const first = bytes[pos];
  if (first === 0) return null;
  const leading = Math.clz32(first) - 24;
  const length = leading + 1;
  if (length > 4 || pos + length > bytes.length) return null;
  let id = 0;
  for (let i = 0; i < length; i++) id = id * 256 + bytes[pos + i];
  return { id, length };
}

function readEbmlSize(bytes: Uint8Array, pos: number): { value: number; unknown: boolean; length: number } | null {
  if (pos >= bytes.length) return null;
  const first = bytes[pos];
  if (first === 0) return null;
  const leading = Math.clz32(first) - 24;
  const length = leading + 1;
  if (length > 8 || pos + length > bytes.length) return null;
  let value = first & (0xff >> length);
  let allOnes = value === (0xff >> length);
  for (let i = 1; i < length; i++) {
    const b = bytes[pos + i];
    if (b !== 0xff) allOnes = false;
    value = value * 256 + b;
  }
  return { value, unknown: allOnes, length };
}

function parseWebmDuration(bytes: Uint8Array): number | null {
  function header(pos: number) {
    const id = readEbmlId(bytes, pos);
    if (!id) return null;
    const size = readEbmlSize(bytes, pos + id.length);
    if (!size) return null;
    return {
      id: id.id,
      dataStart: pos + id.length + size.length,
      size: size.unknown ? Infinity : size.value,
    };
  }

  // Locate the Segment element (usually right after the EBML header).
  let pos = 0;
  let segmentStart = -1;
  let segmentSize = Infinity;
  while (pos + 4 <= bytes.length) {
    const h = header(pos);
    if (!h) return null;
    if (h.id === 0x18538067) {
      segmentStart = h.dataStart;
      segmentSize = h.size;
      break;
    }
    if (!Number.isFinite(h.size)) return null;
    pos = h.dataStart + h.size;
  }
  if (segmentStart < 0) return null;
  const segmentEnd = Math.min(bytes.length, segmentStart + segmentSize);

  // Info (0x1549A966) is a child of Segment and holds Duration + TimecodeScale.
  let p = segmentStart;
  let infoStart = -1;
  let infoEnd = segmentEnd;
  while (p + 2 <= segmentEnd) {
    const h = header(p);
    if (!h) return null;
    if (h.id === 0x1549a966) {
      infoStart = h.dataStart;
      infoEnd = Math.min(segmentEnd, h.dataStart + h.size);
      break;
    }
    if (!Number.isFinite(h.size)) return null;
    p = h.dataStart + h.size;
  }
  if (infoStart < 0) return null;

  let timecodeScale = 1_000_000;
  let duration: number | null = null;
  let q = infoStart;
  while (q + 2 <= infoEnd) {
    const h = header(q);
    if (!h) break;
    if (h.id === 0x2ad7b1) {
      // TimecodeScale: big-endian unsigned integer, 1..8 bytes.
      const width = Math.min(Number.isFinite(h.size) ? h.size : 8, 8);
      let value = 0;
      for (let i = 0; i < width && h.dataStart + i < infoEnd; i++) value = value * 256 + bytes[h.dataStart + i];
      if (value > 0) timecodeScale = value;
    } else if (h.id === 0x4489) {
      if (h.dataStart + 4 <= bytes.length) {
        const view = new DataView(bytes.buffer, bytes.byteOffset + h.dataStart, 8);
        duration = Number.isFinite(h.size) && h.size === 8 ? view.getFloat64(0) : view.getFloat32(0);
      }
    }
    if (!Number.isFinite(h.size) || h.size <= 0) break;
    q = h.dataStart + h.size;
  }
  if (duration === null || !Number.isFinite(duration) || duration <= 0) return null;
  return (duration * timecodeScale) / 1_000_000_000;
}

function looksLikeMp4(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const brand = fourCC(bytes, 4);
  return brand === "ftyp" || brand === "moov" || brand === "mdat" || brand === "free" || brand === "wide";
}

function looksLikeWebm(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
}

/**
 * Read the duration of an MP4/MOV or WebM/Matroska file in seconds.
 * Returns null when the container is unsupported or the duration is missing.
 */
export function detectVideoDuration(bytes: Uint8Array): number | null {
  try {
    if (looksLikeMp4(bytes)) return parseMp4Duration(bytes);
    if (looksLikeWebm(bytes)) return parseWebmDuration(bytes);
    // Fall back to trying both: some captures start with a free box or junk padding.
    return parseMp4Duration(bytes) ?? parseWebmDuration(bytes);
  } catch {
    return null;
  }
}

export function isDurationAllowed(seconds: number | null): seconds is number {
  return seconds !== null && Number.isFinite(seconds) && seconds > 0 && seconds <= MAX_EPISODE_SECONDS;
}

export function formatDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds || 0));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const ALLOWED_VIDEO_EXTENSIONS = ["mp4", "m4v", "mov", "webm"] as const;
export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/x-m4v",
  "video/quicktime",
  "video/webm",
] as const;

export function videoExtension(filename: string): string | null {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  return (ALLOWED_VIDEO_EXTENSIONS as readonly string[]).includes(ext) ? ext : null;
}

export function videoContentType(filename: string): string {
  const ext = videoExtension(filename);
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "video/mp4";
}
