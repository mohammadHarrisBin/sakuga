import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { createSchema } from "./schema";
import { seedDatabase } from "./seed-data";

declare global {
  // eslint-disable-next-line no-var
  var __sakugaDb: Database.Database | undefined;
}

export function databasePath(): string {
  const configured = process.env.DATABASE_PATH || "./data/sakuga.db";
  return path.isAbsolute(configured) ? configured : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export function getDb(): Database.Database {
  if (!globalThis.__sakugaDb) {
    const file = databasePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    createSchema(db);
    seedDatabase(db);
    globalThis.__sakugaDb = db;
  }
  return globalThis.__sakugaDb;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix = "id"): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export function transaction<T>(fn: () => T): T {
  return getDb().transaction(fn)();
}
