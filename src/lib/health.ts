import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import { bunnyConfig, configuredStorageProvider } from "./storage";

export type HealthCheck = { ok: boolean; detail: string; latencyMs?: number };
export type HealthReport = {
  status: "ok" | "degraded" | "error";
  time: string;
  checks: { db: HealthCheck; storage: HealthCheck };
};

/**
 * Small readiness probe for the owner and for uptime checks.
 * It does not contact Bunny or Stripe, and it never returns keys or error text.
 */
export function checkHealth(): HealthReport {
  const time = new Date().toISOString();

  let db: HealthCheck;
  const dbStarted = Date.now();
  try {
    const row = getDb().prepare("SELECT 1 AS ok").get() as { ok?: number } | undefined;
    if (!row || row.ok !== 1) throw new Error("probe failed");
    db = { ok: true, detail: "SQLite reachable", latencyMs: Date.now() - dbStarted };
  } catch {
    db = { ok: false, detail: "SQLite check failed", latencyMs: Date.now() - dbStarted };
  }

  let storage: HealthCheck;
  const provider = configuredStorageProvider();
  if (provider === "bunny") {
    storage = bunnyConfig()
      ? { ok: true, detail: "Bunny Stream configured (not contacted)" }
      : { ok: false, detail: "Bunny Stream selected but keys are missing" };
  } else {
    try {
      const uploads = path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "uploads");
      fs.mkdirSync(uploads, { recursive: true });
      fs.accessSync(uploads, fs.constants.W_OK);
      const probe = path.join(uploads, ".healthcheck");
      fs.writeFileSync(probe, "ok");
      fs.unlinkSync(probe);
      storage = { ok: true, detail: "Local uploads folder is writable" };
    } catch {
      storage = { ok: false, detail: "Local uploads folder is not writable" };
    }
  }

  const status: HealthReport["status"] = db.ok ? (storage.ok ? "ok" : "degraded") : "error";
  return { status, time, checks: { db, storage } };
}
