/**
 * Pure analytics helpers: day buckets, seeded demo series, chart geometry and
 * watch-time formatting. No database access, so everything here is unit-testable.
 */

export const ANALYTICS_DAYS = 14;
export const DEMO_SEED_TODAY = "2026-12-19";
export const MAX_WATCH_INCREMENT_SECONDS = 30;

export type DailyViewPoint = { day: string; views: number; watchSeconds: number };

/** UTC calendar day used as the key for daily rollups (YYYY-MM-DD). */
export function dayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Inclusive list of the last `days` UTC days ending at `endDay` (oldest first). */
export function lastNDays(days: number, endDay: string = dayKey()): string[] {
  const count = Math.max(1, Math.floor(days));
  const end = Date.parse(`${endDay}T00:00:00.000Z`);
  if (Number.isNaN(end)) return [];
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    out.push(new Date(end - i * 86_400_000).toISOString().slice(0, 10));
  }
  return out;
}

/** Relative traffic shape for seeded demo days (oldest first). Sum is normalized. */
export const DEMO_VIEW_WEIGHTS = [4.2, 4.8, 5.6, 5.1, 6.2, 7.4, 8.1, 6.9, 8.4, 9.0, 8.2, 9.6, 10.5, 7.0];

/** Split a total view count across days using weights. The last day takes rounding remainder. */
export function distributeViews(totalViews: number, weights: number[] = DEMO_VIEW_WEIGHTS): number[] {
  const total = Math.max(0, Math.floor(totalViews));
  if (weights.length === 0) return [];
  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const weightSum = safeWeights.reduce((sum, w) => sum + w, 0);
  if (total === 0 || weightSum <= 0) return safeWeights.map(() => 0);
  const out = safeWeights.map((w) => Math.floor((total * w) / weightSum));
  const used = out.reduce((sum, v) => sum + v, 0);
  out[out.length - 1] += total - used;
  return out;
}

export type DemoEpisodeInput = {
  id: string;
  views: number;
  durationSeconds: number;
  status: "published" | "draft";
};

/** Deterministic demo daily rows for a published episode. Views sum to episode.views. */
export function demoDailyRows(episode: DemoEpisodeInput, endDay: string = DEMO_SEED_TODAY): DailyViewPoint[] {
  if (episode.status !== "published" || episode.views <= 0) return [];
  const days = lastNDays(ANALYTICS_DAYS, endDay);
  const viewsPerDay = distributeViews(episode.views, DEMO_VIEW_WEIGHTS);
  // Each demo episode gets a stable average-watched fraction between 0.42 and 0.57.
  const seedValue = Array.from(episode.id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const fraction = 0.42 + (seedValue % 16) / 100;
  return days.map((day, index) => ({
    day,
    views: viewsPerDay[index] ?? 0,
    watchSeconds: Math.round((viewsPerDay[index] ?? 0) * episode.durationSeconds * fraction),
  }));
}

/** Merge raw daily rows into a complete oldest-first series, zero-filling missing days. */
export function buildViewsSeries(
  rows: Array<{ day: string; views: number; watchSeconds?: number | null }>,
  days: number = ANALYTICS_DAYS,
  endDay: string = dayKey(),
): DailyViewPoint[] {
  const keys = lastNDays(days, endDay);
  const byDay = new Map<string, DailyViewPoint>();
  for (const key of keys) byDay.set(key, { day: key, views: 0, watchSeconds: 0 });
  for (const row of rows) {
    const point = byDay.get(row.day);
    if (!point) continue;
    point.views += Math.max(0, Math.round(row.views || 0));
    point.watchSeconds += Math.max(0, Math.round(row.watchSeconds || 0));
  }
  return keys.map((key) => byDay.get(key)!);
}

/** Bar heights as percentages of the busiest day; zero-view days stay at 0. */
export function viewBarPercents(series: DailyViewPoint[]): number[] {
  const max = Math.max(0, ...series.map((point) => point.views));
  if (max <= 0) return series.map(() => 0);
  return series.map((point) => Math.round((Math.max(0, point.views) / max) * 100));
}

/** "Dec 12" style short label for a UTC day key. */
export function formatDayShort(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Human-friendly watch time. Shows minutes under an hour and hours with one decimal above. */
export function formatWatchHours(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  if (safe < 60) return `${Math.round(safe)} sec`;
  if (safe < 3600) return `${Math.round(safe / 60)} min`;
  return `${(Math.round((safe / 3600) * 10) / 10).toFixed(1)} h`;
}

export function totalWatchSeconds(series: DailyViewPoint[]): number {
  return series.reduce((sum, point) => sum + point.watchSeconds, 0);
}

export function totalViews(series: DailyViewPoint[]): number {
  return series.reduce((sum, point) => sum + point.views, 0);
}

/** Keep client-sent watch-time increments small and whole, so nobody can inflate minutes. */
export function clampWatchSeconds(input: unknown): number {
  const value = Number(input);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(MAX_WATCH_INCREMENT_SECONDS, Math.max(1, Math.round(value)));
}
