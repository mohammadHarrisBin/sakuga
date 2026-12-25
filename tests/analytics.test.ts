import { describe, expect, it } from "vitest";
import {
  ANALYTICS_DAYS,
  DEMO_SEED_TODAY,
  MAX_WATCH_INCREMENT_SECONDS,
  buildViewsSeries,
  clampWatchSeconds,
  dayKey,
  demoDailyRows,
  distributeViews,
  formatDayShort,
  formatWatchHours,
  lastNDays,
  totalViews,
  totalWatchSeconds,
  viewBarPercents,
} from "@/lib/analytics";

describe("analytics day helpers", () => {
  it("builds the last N UTC days oldest first, across month and year edges", () => {
    expect(lastNDays(3, "2026-03-01")).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"]);
    expect(lastNDays(2, "2026-01-01")).toEqual(["2025-12-31", "2026-01-01"]);
    expect(lastNDays(1, "2026-12-19")).toEqual(["2026-12-19"]);
    expect(lastNDays(0, "2026-12-19")).toEqual(["2026-12-19"]);
    expect(lastNDays(14, "2026-12-19")).toHaveLength(ANALYTICS_DAYS);
    expect(lastNDays(3, "not-a-date")).toEqual([]);
    expect(dayKey(new Date("2026-12-19T23:59:59.000Z"))).toBe("2026-12-19");
  });

  it("formats short day labels", () => {
    expect(formatDayShort("2026-12-12")).toBe("Dec 12");
    expect(formatDayShort("2026-01-01")).toBe("Jan 1");
    expect(formatDayShort("bad")).toBe("bad");
  });
});

describe("view distribution and demo seed rows", () => {
  it("splits views across days without losing any", () => {
    for (const total of [0, 1, 7, 100, 18420, 3950]) {
      const out = distributeViews(total);
      expect(out).toHaveLength(14);
      expect(out.reduce((sum, v) => sum + v, 0)).toBe(total);
      expect(out.every((v) => v >= 0 && Number.isInteger(v))).toBe(true);
    }
    expect(distributeViews(100, [])).toEqual([]);
    expect(distributeViews(100, [0, 0])).toEqual([0, 0]);
    expect(distributeViews(10, [1, 1])).toEqual([5, 5]);
  });

  it("creates deterministic 14-day rows whose views match the episode total", () => {
    const episode = { id: "ep_test", views: 1000, durationSeconds: 9, status: "published" as const };
    const first = demoDailyRows(episode, DEMO_SEED_TODAY);
    const second = demoDailyRows(episode, DEMO_SEED_TODAY);
    expect(first).toEqual(second);
    expect(first).toHaveLength(14);
    expect(first[first.length - 1].day).toBe(DEMO_SEED_TODAY);
    expect(first.reduce((sum, row) => sum + row.views, 0)).toBe(1000);
    expect(first.every((row) => row.watchSeconds >= 0)).toBe(true);
    expect(first.reduce((sum, row) => sum + row.watchSeconds, 0)).toBeGreaterThan(0);
    expect(first.reduce((sum, row) => sum + row.watchSeconds, 0)).toBeLessThan(1000 * 9);
  });

  it("skips drafts and episodes with no views", () => {
    expect(demoDailyRows({ id: "ep_draft", views: 500, durationSeconds: 9, status: "draft" })).toEqual([]);
    expect(demoDailyRows({ id: "ep_zero", views: 0, durationSeconds: 9, status: "published" })).toEqual([]);
  });
});

describe("series aggregation, bars, and formatting", () => {
  it("zero-fills missing days, merges duplicates, and drops out-of-window rows", () => {
    const series = buildViewsSeries(
      [
        { day: "2026-12-18", views: 7, watchSeconds: 30 },
        { day: "2026-12-18", views: 3, watchSeconds: 15 },
        { day: "2026-12-19", views: 5, watchSeconds: 20 },
        { day: "2026-12-10", views: 999, watchSeconds: 999 },
        { day: "2026-12-20", views: 999, watchSeconds: 999 },
      ],
      3,
      "2026-12-19",
    );
    expect(series).toEqual([
      { day: "2026-12-17", views: 0, watchSeconds: 0 },
      { day: "2026-12-18", views: 10, watchSeconds: 45 },
      { day: "2026-12-19", views: 5, watchSeconds: 20 },
    ]);
    expect(totalViews(series)).toBe(15);
    expect(totalWatchSeconds(series)).toBe(65);
  });

  it("turns daily views into bar heights relative to the busiest day", () => {
    const series = [
      { day: "2026-12-17", views: 0, watchSeconds: 0 },
      { day: "2026-12-18", views: 25, watchSeconds: 0 },
      { day: "2026-12-19", views: 100, watchSeconds: 0 },
    ];
    expect(viewBarPercents(series)).toEqual([0, 25, 100]);
    expect(viewBarPercents([{ day: "2026-12-19", views: 0, watchSeconds: 0 }])).toEqual([0]);
  });

  it("formats watch time in seconds, minutes, and hours", () => {
    expect(formatWatchHours(0)).toBe("0 sec");
    expect(formatWatchHours(-10)).toBe("0 sec");
    expect(formatWatchHours(42.4)).toBe("42 sec");
    expect(formatWatchHours(1800)).toBe("30 min");
    expect(formatWatchHours(3600)).toBe("1.0 h");
    expect(formatWatchHours(4500)).toBe("1.3 h");
    expect(formatWatchHours(3600 * 54.32)).toBe("54.3 h");
    expect(formatWatchHours(Number.NaN)).toBe("0 sec");
  });

  it("clamps client watch-time increments", () => {
    expect(clampWatchSeconds(12.6)).toBe(13);
    expect(clampWatchSeconds(999)).toBe(MAX_WATCH_INCREMENT_SECONDS);
    expect(clampWatchSeconds(0)).toBe(0);
    expect(clampWatchSeconds(-5)).toBe(0);
    expect(clampWatchSeconds("nope")).toBe(0);
    expect(clampWatchSeconds(Number.POSITIVE_INFINITY)).toBe(0);
    expect(MAX_WATCH_INCREMENT_SECONDS).toBe(30);
  });
});
