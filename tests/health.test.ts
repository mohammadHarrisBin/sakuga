import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dbPath = path.join(os.tmpdir(), `sakuga-health-${process.pid}-${Date.now()}.db`);
process.env.DATABASE_PATH = dbPath;
const previousVideoStorage = process.env.VIDEO_STORAGE;

describe("health route", () => {
  let GET: typeof import("@/app/api/health/route").GET;
  let checkHealth: typeof import("@/lib/health").checkHealth;

  beforeAll(async () => {
    GET = (await import("@/app/api/health/route")).GET;
    checkHealth = (await import("@/lib/health")).checkHealth;
  });

  afterAll(() => {
    try {
      (globalThis as { __sakugaDb?: { close: () => void } }).__sakugaDb?.close();
    } catch {
      // Ignore cleanup errors.
    }
    delete (globalThis as { __sakugaDb?: unknown }).__sakugaDb;
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        fs.rmSync(dbPath + suffix, { force: true });
      } catch {
        // Ignore cleanup errors.
      }
    }
    if (previousVideoStorage === undefined) delete process.env.VIDEO_STORAGE;
    else process.env.VIDEO_STORAGE = previousVideoStorage;
  });

  it("returns database and storage status with a request id", async () => {
    const response = await GET(
      new Request("http://localhost:3000/api/health", { headers: { "x-request-id": "req-health-test-001" } }),
      {},
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBe("req-health-test-001");
    const body = (await response.json()) as {
      status: string;
      time: string;
      requestId: string;
      checks: { db: { ok: boolean; detail: string }; storage: { ok: boolean; detail: string } };
    };
    expect(body.status).toBe("ok");
    expect(body.requestId).toBe("req-health-test-001");
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
    expect(body.checks.db.ok).toBe(true);
    expect(body.checks.db.detail).toMatch(/SQLite/);
    expect(body.checks.storage.ok).toBe(true);
    expect(body.checks.storage.detail).toMatch(/uploads folder/);
    expect(JSON.stringify(body)).not.toMatch(/password|secret|api[_-]?key/i);
  });

  it("generates a request id when the caller does not send one", async () => {
    const response = await GET(new Request("http://localhost:3000/api/health"), {});
    const body = (await response.json()) as { requestId: string };
    expect(body.requestId).toMatch(/^[A-Za-z0-9._:-]{8,80}$/);
    expect(response.headers.get("x-request-id")).toBe(body.requestId);
  });

  it("reports degraded storage when Bunny Stream is selected without keys", async () => {
    const prevLibrary = process.env.BUNNY_STREAM_LIBRARY_ID;
    const prevKey = process.env.BUNNY_STREAM_API_KEY;
    delete process.env.BUNNY_STREAM_LIBRARY_ID;
    delete process.env.BUNNY_STREAM_API_KEY;
    process.env.VIDEO_STORAGE = "bunny";
    try {
      const report = checkHealth();
      expect(report.status).toBe("degraded");
      expect(report.checks.db.ok).toBe(true);
      expect(report.checks.storage.ok).toBe(false);
      expect(report.checks.storage.detail).toMatch(/keys are missing/);
    } finally {
      if (previousVideoStorage === undefined) delete process.env.VIDEO_STORAGE;
      else process.env.VIDEO_STORAGE = previousVideoStorage;
      if (prevLibrary !== undefined) process.env.BUNNY_STREAM_LIBRARY_ID = prevLibrary;
      if (prevKey !== undefined) process.env.BUNNY_STREAM_API_KEY = prevKey;
    }
  });
});
