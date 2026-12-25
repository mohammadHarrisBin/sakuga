import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dbPath = path.join(os.tmpdir(), `sakuga-suspension-${process.pid}-${Date.now()}.db`);
process.env.DATABASE_PATH = dbPath;

describe("suspended creator visibility", () => {
  let episodes: typeof import("@/lib/episodes");
  let admin: typeof import("@/lib/admin");

  beforeAll(async () => {
    episodes = await import("@/lib/episodes");
    admin = await import("@/lib/admin");
  });

  afterAll(() => {
    try {
      (globalThis as { __sakugaDb?: { close: () => void } }).__sakugaDb?.close();
    } catch {
      // Ignore close errors in cleanup.
    }
    delete (globalThis as { __sakugaDb?: unknown }).__sakugaDb;
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        fs.rmSync(dbPath + suffix, { force: true });
      } catch {
        // Ignore cleanup errors.
      }
    }
  });

  it("hides the creator's shows and episodes everywhere, then restores them on unsuspend", () => {
    // Seed baseline: Studio Vex (user_aria, ch_vex) has Crimson Static episodes and fans have them saved.
    const beforeHome = episodes.getHomeData();
    const beforeEpisodes = episodes.listPublishedEpisodes();
    const beforeShows = episodes.listPublishedShows();
    const beforeSearch = episodes.listPublishedEpisodes({ q: "Crimson Static" });
    const beforeVexSearch = episodes.listPublishedEpisodes({ q: "Studio Vex" });
    const beforeLibrary = episodes.listLibrary("user_fan");
    const beforeContinue = episodes.listContinueWatching("user_fan", 8);
    const beforeUpNext = episodes.getUpNextEpisodes({ id: "ep_cs_1", showId: "show_crimson", createdAt: "2026-01-01" }, 6);

    expect(beforeSearch.length).toBeGreaterThan(0);
    expect(beforeVexSearch.length).toBeGreaterThan(0);
    expect(beforeShows.some((s) => s.slug === "crimson-static")).toBe(true);
    expect(beforeLibrary.some((e) => e.channelId === "ch_vex")).toBe(true);
    expect(beforeContinue.some((e) => e.channelId === "ch_vex")).toBe(true);
    expect(beforeUpNext.length).toBeGreaterThan(0);
    expect(episodes.listCreators().some((c) => c.id === "ch_vex")).toBe(true);

    const suspend = admin.setUserSuspension("user_admin", "user_aria", true);
    expect(suspend.ok).toBe(true);

    const vexEpisode = episodes.getEpisodeById("ep_cs_1");
    expect(vexEpisode).not.toBeNull();
    expect(vexEpisode?.ownerSuspendedAt).toBeTruthy();
    expect(episodes.getChannelByUserId("user_aria")?.ownerSuspendedAt).toBeTruthy();

    // Browse, search, and lists exclude the suspended channel.
    expect(episodes.listPublishedEpisodes().some((e) => e.channelId === "ch_vex")).toBe(false);
    expect(episodes.listPublishedEpisodes({ q: "Crimson Static" })).toEqual([]);
    expect(episodes.listPublishedEpisodes({ q: "Studio Vex" })).toEqual([]);
    expect(episodes.listPublishedShows().some((s) => s.channelId === "ch_vex")).toBe(false);
    expect(episodes.listPublishedShows({ q: "Crimson Static" })).toEqual([]);
    expect(episodes.listPublishedShows({ q: "Studio Vex" })).toEqual([]);
    expect(episodes.listCreators().some((c) => c.id === "ch_vex")).toBe(false);
    expect(episodes.listEpisodesByShow("show_crimson")).toEqual([]);

    // Direct pages, checkout, and OG lookups treat the show and episode as missing.
    expect(episodes.getShowBySlug("crimson-static")).toBeNull();
    expect(episodes.getPublishedEpisode("ep_cs_1")).toBeNull();
    expect(episodes.getPublishedEpisode("ep_cs_2")).toBeNull();
    expect(episodes.getUpNextEpisodes({ id: "ep_cs_1", showId: "show_crimson", createdAt: "2026-01-01" }, 6)).toEqual([]);

    // Home rails and stats exclude the suspended creator.
    const duringHome = episodes.getHomeData();
    expect(duringHome.featured.some((s) => s.channelId === "ch_vex")).toBe(false);
    for (const list of [duringHome.popular, duringHome.trending, duringHome.newReleases]) {
      expect(list.some((e) => e.channelId === "ch_vex")).toBe(false);
    }
    expect(duringHome.stats.episodes).toBeLessThan(beforeHome.stats.episodes);
    expect(duringHome.stats.creators).toBeLessThan(beforeHome.stats.creators);
    expect(duringHome.stats.paidEpisodes).toBeLessThan(beforeHome.stats.paidEpisodes);
    const totalBefore = beforeEpisodes.length;
    const totalDuring = episodes.listPublishedEpisodes().length;
    expect(totalDuring).toBeLessThan(totalBefore);

    // Libraries and continue watching drop the suspended creator's items, with a hidden count for the notice.
    const duringLibrary = episodes.listLibrary("user_fan");
    const hiddenCount = episodes.countHiddenLibraryItems("user_fan");
    expect(duringLibrary.some((e) => e.channelId === "ch_vex")).toBe(false);
    expect(duringLibrary.some((e) => e.channelId === "ch_ember")).toBe(true);
    expect(duringLibrary.length + hiddenCount).toBe(beforeLibrary.length);
    expect(hiddenCount).toBeGreaterThan(0);
    expect(episodes.listContinueWatching("user_fan", 8).some((e) => e.channelId === "ch_vex")).toBe(false);
    expect(episodes.countHiddenLibraryItems("user_admin")).toBe(0);

    // Access is denied to the public, buyers, and the creator, but admins can still preview.
    expect(
      episodes.canViewEpisode(vexEpisode!, { id: "user_fan", role: "viewer", channelId: "ch_fan" }, { status: "paid" }),
    ).toBe(false);
    expect(episodes.canViewEpisode(vexEpisode!, null, null)).toBe(false);
    expect(
      episodes.canViewEpisode(vexEpisode!, { id: "user_admin", role: "admin", channelId: "ch_admin" }, null),
    ).toBe(true);
    expect(episodes.recordEpisodeView("ep_cs_1")).toBeNull();
    expect(episodes.addEpisodeWatchSeconds("ep_cs_1", 12)).toBe(false);

    // Unsuspend restores everything.
    const restore = admin.setUserSuspension("user_admin", "user_aria", false);
    expect(restore.ok).toBe(true);

    expect(episodes.getEpisodeById("ep_cs_1")?.ownerSuspendedAt).toBeNull();
    expect(episodes.getShowBySlug("crimson-static")).not.toBeNull();
    expect(episodes.getPublishedEpisode("ep_cs_1")).not.toBeNull();
    expect(episodes.listPublishedEpisodes()).toHaveLength(totalBefore);
    expect(episodes.listPublishedEpisodes({ q: "Crimson Static" })).toHaveLength(beforeSearch.length);
    expect(episodes.listPublishedShows({ q: "Crimson Static" })).toHaveLength(1);
    expect(episodes.listCreators().some((c) => c.id === "ch_vex")).toBe(true);
    expect(episodes.listLibrary("user_fan")).toHaveLength(beforeLibrary.length);
    expect(episodes.countHiddenLibraryItems("user_fan")).toBe(0);
    expect(episodes.listContinueWatching("user_fan", 8)).toHaveLength(beforeContinue.length);
    expect(
      episodes.getUpNextEpisodes({ id: "ep_cs_1", showId: "show_crimson", createdAt: "2026-01-01" }, 6),
    ).toHaveLength(beforeUpNext.length);
    expect(episodes.getHomeData().stats).toEqual(beforeHome.stats);
  });
});
