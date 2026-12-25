import { describe, expect, it } from "vitest";
import { resolvePlayerShortcut, seekTarget } from "@/lib/player-shortcuts";

describe("player shortcuts", () => {
  it("maps Space, arrows, F and M to player actions", () => {
    expect(resolvePlayerShortcut(" ")).toBe("toggle");
    expect(resolvePlayerShortcut("Space")).toBe("toggle");
    expect(resolvePlayerShortcut("Spacebar")).toBe("toggle");
    expect(resolvePlayerShortcut("ArrowLeft")).toBe("back");
    expect(resolvePlayerShortcut("ArrowRight")).toBe("forward");
    expect(resolvePlayerShortcut("f")).toBe("fullscreen");
    expect(resolvePlayerShortcut("F")).toBe("fullscreen");
    expect(resolvePlayerShortcut("m")).toBe("mute");
    expect(resolvePlayerShortcut("M")).toBe("mute");
  });

  it("ignores unrelated keys", () => {
    expect(resolvePlayerShortcut("Enter")).toBeNull();
    expect(resolvePlayerShortcut("ArrowUp")).toBeNull();
    expect(resolvePlayerShortcut("Escape")).toBeNull();
    expect(resolvePlayerShortcut("x")).toBeNull();
  });

  it("seeks inside the video bounds", () => {
    expect(seekTarget(3, 9, 5)).toBe(8);
    expect(seekTarget(8, 9, 5)).toBe(9);
    expect(seekTarget(2, 9, -5)).toBe(0);
    expect(seekTarget(6, 9, -5)).toBe(1);
    expect(seekTarget(0, 9, 5)).toBe(5);
    expect(seekTarget(Number.NaN, 9, 5)).toBe(5);
    expect(seekTarget(5, Number.NaN, 2)).toBe(7);
    expect(seekTarget(Number.NaN, 0, -3)).toBe(0);
  });
});
