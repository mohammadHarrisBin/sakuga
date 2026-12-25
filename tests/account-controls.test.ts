import { describe, expect, it } from "vitest";
import { auditActionLabel, checkSuspensionChange, normalizeUserQuery } from "@/lib/admin";

describe("admin suspension rules", () => {
  const base = { actorId: "user_admin", targetId: "user_aria", targetRole: "viewer" as const };

  it("allows suspending and unsuspending another viewer", () => {
    expect(checkSuspensionChange({ ...base, targetSuspended: false, suspend: true })).toEqual({ ok: true });
    expect(checkSuspensionChange({ ...base, targetSuspended: true, suspend: false })).toEqual({ ok: true });
  });

  it("blocks suspending your own account", () => {
    expect(checkSuspensionChange({ actorId: "user_admin", targetId: "user_admin", targetRole: "admin", targetSuspended: false, suspend: true })).toEqual({
      ok: false,
      error: "You cannot suspend your own account.",
    });
  });

  it("blocks suspending any admin account", () => {
    expect(checkSuspensionChange({ ...base, targetRole: "admin", targetSuspended: false, suspend: true })).toEqual({
      ok: false,
      error: "Admin accounts cannot be suspended.",
    });
  });

  it("rejects no-op changes", () => {
    expect(checkSuspensionChange({ ...base, targetSuspended: true, suspend: true })).toEqual({
      ok: false,
      error: "That account is already suspended.",
    });
    expect(checkSuspensionChange({ ...base, targetSuspended: false, suspend: false })).toEqual({
      ok: false,
      error: "That account is not suspended.",
    });
  });
});

describe("admin display helpers", () => {
  it("trims and caps user search queries", () => {
    expect(normalizeUserQuery("  Aria  ")).toBe("Aria");
    expect(normalizeUserQuery(null)).toBe("");
    expect(normalizeUserQuery(undefined)).toBe("");
    expect(normalizeUserQuery("x".repeat(200))).toHaveLength(80);
  });

  it("labels audit actions for the log", () => {
    expect(auditActionLabel("user.suspended")).toBe("Suspended account");
    expect(auditActionLabel("user.unsuspended")).toBe("Unsuspended account");
    expect(auditActionLabel("episode.takedown")).toBe("Took down episode");
    expect(auditActionLabel("episode.restored")).toBe("Restored episode");
    expect(auditActionLabel("other.action")).toBe("other.action");
  });
});
