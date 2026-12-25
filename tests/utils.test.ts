import { describe, expect, it } from "vitest";
import { slugify, safeNextPath, titleLines, initials, compactNumber, excerpt } from "@/lib/utils";

describe("utils", () => {
  it("only allows safe relative redirect paths", () => {
    expect(safeNextPath("/studio")).toBe("/studio");
    expect(safeNextPath("/watch/ep_1?x=1")).toBe("/watch/ep_1?x=1");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("")).toBe("/");
    expect(safeNextPath(null, "/fallback")).toBe("/fallback");
  });

  it("splits show titles into two poster lines", () => {
    expect(titleLines("Crimson Static")).toEqual(["Crimson", "Static"]);
    expect(titleLines("Heartbeat Alley")).toEqual(["Heartbeat", "Alley"]);
    expect(titleLines("Neon")).toEqual(["Neon"]);
    expect(titleLines("The Very Long Show Title")).toEqual(["The Very Long", "Show Title"]);
  });

  it("makes URL-safe slugs", () => {
    expect(slugify("  My Cool Show!! ")).toBe("my-cool-show");
    expect(slugify("Aria's Studio")).toBe("arias-studio");
  });

  it("formats small helpers", () => {
    expect(initials("Aria Vex")).toBe("AV");
    expect(initials("solo")).toBe("S");
    expect(compactNumber(18420)).toBe("18.4K");
    expect(excerpt("abcdefghij", 5)).toBe("abcd…");
  });
});
