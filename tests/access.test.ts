import { describe, expect, it } from "vitest";
import { canViewEpisode, type AccessEpisode } from "@/lib/episodes";
import type { Viewer } from "@/lib/auth";

const owner: Viewer = { id: "user_owner", role: "viewer", channelId: "ch_owner" };
const otherViewer: Viewer = { id: "user_fan", role: "viewer", channelId: "ch_fan" };
const admin: Viewer = { id: "user_admin", role: "admin", channelId: "ch_admin" };

const base: AccessEpisode = { status: "published", priceCents: 0, channelId: "ch_owner" };
const paid: AccessEpisode = { ...base, priceCents: 299 };

describe("canViewEpisode", () => {
  it("lets anyone watch a published free episode", () => {
    expect(canViewEpisode(base, null, null)).toBe(true);
    expect(canViewEpisode(base, otherViewer, null)).toBe(true);
    expect(canViewEpisode(base, owner, null)).toBe(true);
  });

  it("locks paid episodes until a purchase is paid", () => {
    expect(canViewEpisode(paid, null, null)).toBe(false);
    expect(canViewEpisode(paid, otherViewer, null)).toBe(false);
    expect(canViewEpisode(paid, otherViewer, { status: "pending" })).toBe(false);
    expect(canViewEpisode(paid, otherViewer, { status: "failed" })).toBe(false);
    expect(canViewEpisode(paid, otherViewer, { status: "paid" })).toBe(true);
  });

  it("allows the creator to preview their own drafts and paid episodes", () => {
    expect(canViewEpisode({ ...base, status: "draft" }, owner, null)).toBe(true);
    expect(canViewEpisode(paid, owner, null)).toBe(true);
  });

  it("hides drafts from the public", () => {
    expect(canViewEpisode({ ...base, status: "draft" }, null, null)).toBe(false);
    expect(canViewEpisode({ ...base, status: "draft" }, otherViewer, null)).toBe(false);
    expect(canViewEpisode({ ...base, status: "draft" }, otherViewer, { status: "paid" })).toBe(false);
  });

  it("blocks taken-down episodes for everyone except admins", () => {
    const removed: AccessEpisode = { ...paid, status: "removed" };
    expect(canViewEpisode(removed, null, null)).toBe(false);
    expect(canViewEpisode(removed, owner, null)).toBe(false);
    expect(canViewEpisode(removed, otherViewer, { status: "paid" })).toBe(false);
    expect(canViewEpisode(removed, admin, null)).toBe(true);
  });

  it("blocks soft-deleted episodes for everyone, including admins", () => {
    const deleted: AccessEpisode = { ...base, status: "deleted" };
    expect(canViewEpisode(deleted, null, null)).toBe(false);
    expect(canViewEpisode(deleted, owner, null)).toBe(false);
    expect(canViewEpisode(deleted, admin, null)).toBe(false);
  });

  it("hides suspended creators' episodes from everyone except admins", () => {
    const suspendedFree: AccessEpisode = { ...base, ownerSuspendedAt: "2026-12-19T00:00:00.000Z" };
    const suspendedPaid: AccessEpisode = { ...paid, ownerSuspendedAt: "2026-12-19T00:00:00.000Z" };
    expect(canViewEpisode(suspendedFree, null, null)).toBe(false);
    expect(canViewEpisode(suspendedFree, otherViewer, null)).toBe(false);
    expect(canViewEpisode(suspendedFree, owner, null)).toBe(false);
    expect(canViewEpisode(suspendedPaid, otherViewer, { status: "paid" })).toBe(false);
    expect(canViewEpisode(suspendedPaid, owner, { status: "paid" })).toBe(false);
    expect(canViewEpisode(suspendedFree, admin, null)).toBe(true);
    expect(canViewEpisode(suspendedPaid, admin, null)).toBe(true);
    expect(canViewEpisode({ ...suspendedFree, status: "deleted" }, admin, null)).toBe(false);
  });
});
