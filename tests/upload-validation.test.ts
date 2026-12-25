import { describe, expect, it } from "vitest";
import {
  newStoredUploadName,
  safeStoredNamePattern,
  sanitizeUploadFilename,
  sniffImageType,
  sniffVideoContainer,
  videoExtensionMatchesContainer,
  videoMimeCompatible,
} from "@/lib/upload-validation";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => new Uint8Array([...text].map((c) => c.charCodeAt(0)));

describe("upload signatures", () => {
  it("detects MP4-family and WebM containers", () => {
    expect(sniffVideoContainer(ascii("\x00\x00\x00\x18ftypmp42"))).toBe("mp4");
    expect(sniffVideoContainer(ascii("\x00\x00\x00\x08moov"))).toBe("mp4");
    expect(sniffVideoContainer(bytes(0x1a, 0x45, 0xdf, 0xa3, 0x01))).toBe("webm");
    expect(sniffVideoContainer(ascii("not a video at all"))).toBeNull();
    expect(sniffVideoContainer(bytes(1, 2, 3))).toBeNull();
  });

  it("detects JPEG, PNG and WebP images", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0, 0x00))).toBe("jpg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(sniffImageType(ascii("RIFF\x24\x00\x00\x00WEBPVP8 "))).toBe("webp");
    expect(sniffImageType(ascii("GIF89a"))).toBeNull();
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e))).toBeNull();
  });

  it("keeps extension, container and MIME type in the same family", () => {
    expect(videoExtensionMatchesContainer("mp4", "mp4")).toBe(true);
    expect(videoExtensionMatchesContainer("mov", "mp4")).toBe(true);
    expect(videoExtensionMatchesContainer("webm", "webm")).toBe(true);
    expect(videoExtensionMatchesContainer("mp4", "webm")).toBe(false);
    expect(videoExtensionMatchesContainer("webm", "mp4")).toBe(false);
    expect(videoExtensionMatchesContainer("avi", "mp4")).toBe(false);

    expect(videoMimeCompatible("mp4", "video/mp4")).toBe(true);
    expect(videoMimeCompatible("mov", "video/quicktime")).toBe(true);
    expect(videoMimeCompatible("webm", "video/webm")).toBe(true);
    expect(videoMimeCompatible("mp4", "video/webm")).toBe(false);
    expect(videoMimeCompatible("mp4", "image/png")).toBe(false);
    expect(videoMimeCompatible("mp4", "application/octet-stream")).toBe(true);
    expect(videoMimeCompatible("mp4", "")).toBe(true);
  });
});

describe("safe upload filenames", () => {
  it("strips directories and unsafe characters from display names", () => {
    expect(sanitizeUploadFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeUploadFilename("C:\\Users\\me\\episode 01?.mp4")).toBe("episode 01_.mp4");
    expect(sanitizeUploadFilename("...hidden.mp4")).toBe("hidden.mp4");
    expect(sanitizeUploadFilename("")).toBe("upload");
    expect(sanitizeUploadFilename("   ")).toBe("upload");
    expect(sanitizeUploadFilename("a".repeat(300))).toHaveLength(120);
  });

  it("generates random stored names instead of reusing client names", () => {
    const first = newStoredUploadName("mp4");
    const second = newStoredUploadName(".MP4");
    expect(first).toMatch(safeStoredNamePattern(["mp4"]));
    expect(second).toMatch(/^[a-f0-9-]{36}\.mp4$/i);
    expect(first).not.toBe(second);
    expect(first).not.toContain("episode");
    expect(newStoredUploadName("png")).toMatch(/^[a-f0-9-]{36}\.png$/i);
    expect(() => newStoredUploadName("exe")).toThrow();
    expect(() => newStoredUploadName("../mp4")).toThrow();
  });
});
