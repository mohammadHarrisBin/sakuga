import { describe, expect, it } from "vitest";
import {
  DURATION_ERROR_MESSAGE,
  detectVideoDuration,
  formatDuration,
  isDurationAllowed,
  videoContentType,
  videoExtension,
} from "@/lib/duration";

function mp4WithDuration(seconds: number, version: 0 | 1 = 0, timescale = 600): Uint8Array {
  const mvhdSize = version === 1 ? 120 : 108;
  const moovSize = 8 + mvhdSize;
  const buf = Buffer.alloc(moovSize);
  buf.writeUInt32BE(moovSize, 0);
  buf.write("moov", 4, "ascii");
  buf.writeUInt32BE(mvhdSize, 8);
  buf.write("mvhd", 12, "ascii");
  const p = 8;
  if (version === 1) {
    buf.writeUInt8(1, p + 8);
    buf.writeUInt32BE(timescale, p + 28);
    buf.writeBigUInt64BE(BigInt(Math.round(seconds * timescale)), p + 32);
  } else {
    buf.writeUInt8(0, p + 8);
    buf.writeUInt32BE(timescale, p + 20);
    buf.writeUInt32BE(Math.round(seconds * timescale), p + 24);
  }
  return new Uint8Array(buf);
}

function webmWithDuration(seconds: number, timecodeScale = 1_000_000): Uint8Array {
  const parts: Buffer[] = [];
  // EBML header with zero-length body
  parts.push(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x80]));
  // Segment with unknown size (all value bits set)
  parts.push(Buffer.from([0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]));
  // Info body: TimecodeScale + Duration
  const scale = Buffer.alloc(7);
  scale.set([0x2a, 0xd7, 0xb1, 0x83], 0);
  scale.writeUIntBE(timecodeScale, 4, 3);
  const duration = Buffer.alloc(11);
  duration.set([0x44, 0x89, 0x88], 0);
  duration.writeDoubleBE((seconds * 1_000_000_000) / timecodeScale, 3);
  const infoBody = Buffer.concat([scale, duration]);
  const info = Buffer.concat([Buffer.from([0x15, 0x49, 0xa9, 0x66, 0x80 | infoBody.length]), infoBody]);
  parts.push(info);
  return new Uint8Array(Buffer.concat(parts));
}

describe("detectVideoDuration", () => {
  it("reads an MP4 mvhd v0 duration", () => {
    expect(detectVideoDuration(mp4WithDuration(9))).toBeCloseTo(9, 3);
    expect(detectVideoDuration(mp4WithDuration(1500))).toBeCloseTo(1500, 3);
  });

  it("reads an MP4 mvhd v1 (64-bit) duration", () => {
    expect(detectVideoDuration(mp4WithDuration(95.5, 1))).toBeCloseTo(95.5, 3);
  });

  it("finds moov even when another top-level box comes first", () => {
    const mvhd = mp4WithDuration(12);
    const free = Buffer.alloc(16);
    free.writeUInt32BE(16, 0);
    free.write("free", 4, "ascii");
    const combined = new Uint8Array(Buffer.concat([free, Buffer.from(mvhd)]));
    expect(detectVideoDuration(combined)).toBeCloseTo(12, 3);
  });

  it("reads a WebM Info Duration with TimecodeScale", () => {
    expect(detectVideoDuration(webmWithDuration(25))).toBeCloseTo(25, 3);
    expect(detectVideoDuration(webmWithDuration(7.5, 100_000))).toBeCloseTo(7.5, 3);
  });

  it("returns null for unsupported or broken data", () => {
    expect(detectVideoDuration(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).toBeNull();
    expect(detectVideoDuration(new Uint8Array())).toBeNull();
    expect(detectVideoDuration(new TextEncoder().encode("this is not a video file at all"))).toBeNull();
  });
});

describe("duration helpers", () => {
  it("enforces the 25 minute limit", () => {
    expect(isDurationAllowed(1500)).toBe(true);
    expect(isDurationAllowed(1500.5)).toBe(false);
    expect(isDurationAllowed(1501)).toBe(false);
    expect(isDurationAllowed(0)).toBe(false);
    expect(isDurationAllowed(-1)).toBe(false);
    expect(isDurationAllowed(null)).toBe(false);
    expect(DURATION_ERROR_MESSAGE).toContain("25 minutes");
  });

  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(9)).toBe("0:09");
    expect(formatDuration(125)).toBe("2:05");
    expect(formatDuration(1500)).toBe("25:00");
    expect(formatDuration(3661)).toBe("1:01:01");
  });

  it("accepts only supported video extensions", () => {
    expect(videoExtension("clip.mp4")).toBe("mp4");
    expect(videoExtension("clip.WEBM")).toBe("webm");
    expect(videoExtension("clip.mov")).toBe("mov");
    expect(videoExtension("clip.avi")).toBeNull();
    expect(videoExtension("clip.exe")).toBeNull();
    expect(videoContentType("a.webm")).toBe("video/webm");
    expect(videoContentType("a.mov")).toBe("video/quicktime");
    expect(videoContentType("a.mp4")).toBe("video/mp4");
  });
});
