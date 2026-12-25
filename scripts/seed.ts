import { getDb } from "../src/lib/db";
import { createSchema } from "../src/lib/schema";
import { seedDatabase } from "../src/lib/seed-data";

const reset = process.argv.includes("--reset");
const db = getDb();

if (reset) {
  db.exec(`
    DROP TABLE IF EXISTS admin_audit_log;
    DROP TABLE IF EXISTS password_reset_tokens;
    DROP TABLE IF EXISTS episode_daily_views;
    DROP TABLE IF EXISTS watch_progress;
    DROP TABLE IF EXISTS rate_limits;
    DROP TABLE IF EXISTS takedowns;
    DROP TABLE IF EXISTS reports;
    DROP TABLE IF EXISTS library_items;
    DROP TABLE IF EXISTS purchases;
    DROP TABLE IF EXISTS follows;
    DROP TABLE IF EXISTS episodes;
    DROP TABLE IF EXISTS shows;
    DROP TABLE IF EXISTS sessions;
    DROP TABLE IF EXISTS channels;
    DROP TABLE IF EXISTS users;
  `);
  createSchema(db);
}

seedDatabase(db);

const counts = {
  users: (db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number }).c,
  shows: (db.prepare("SELECT COUNT(*) AS c FROM shows").get() as { c: number }).c,
  episodes: (db.prepare("SELECT COUNT(*) AS c FROM episodes").get() as { c: number }).c,
  published: (db.prepare("SELECT COUNT(*) AS c FROM episodes WHERE status = 'published'").get() as { c: number }).c,
  purchases: (db.prepare("SELECT COUNT(*) AS c FROM purchases").get() as { c: number }).c,
};
console.log(reset ? "Database reset and re-seeded." : "Seed checked.", counts);
