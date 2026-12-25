import { getDb, newId, nowIso } from "./db";
import type { Viewer } from "./auth";
import { COMPLETION_RATIO, MIN_RESUME_SECONDS, normalizeProgress } from "./progress";
import { ANALYTICS_DAYS, buildViewsSeries, dayKey, lastNDays, type DailyViewPoint } from "./analytics";

export type EpisodeStatus = "draft" | "published" | "removed" | "deleted";

export type EpisodeRecord = {
  id: string;
  showId: string;
  channelId: string;
  title: string;
  description: string;
  genre: string;
  ageRating: string;
  priceCents: number;
  coverUrl: string;
  videoKey: string;
  videoProvider: string;
  durationSeconds: number;
  status: EpisodeStatus;
  views: number;
  createdAt: string;
  updatedAt: string;
  showTitle: string;
  showSlug: string;
  showJpTitle: string;
  showSynopsis: string;
  showCoverUrl: string;
  accent: string;
  accent2: string;
  channelName: string;
  channelSlug: string;
  channelAvatarColor: string;
  channelBannerColor: string;
  ownerSuspendedAt: string | null;
};

export type ShowRecord = {
  id: string;
  channelId: string;
  title: string;
  slug: string;
  jpTitle: string;
  synopsis: string;
  genre: string;
  coverUrl: string;
  accent: string;
  accent2: string;
  featured: number;
  createdAt: string;
  channelName: string;
  channelSlug: string;
  channelAvatarColor: string;
  ownerSuspendedAt: string | null;
  episodeCount: number;
  totalViews: number;
};

export type ChannelRecord = {
  id: string;
  userId: string;
  name: string;
  slug: string;
  bio: string;
  avatarColor: string;
  bannerColor: string;
  createdAt: string;
  ownerSuspendedAt: string | null;
  followers: number;
  episodeCount: number;
  totalViews: number;
};

export type FeaturedShow = ShowRecord & { episodes: EpisodeRecord[] };

export type HomeData = {
  featured: FeaturedShow[];
  popular: EpisodeRecord[];
  trending: EpisodeRecord[];
  newReleases: EpisodeRecord[];
  genres: Array<{ genre: string; count: number }>;
  stats: { creators: number; episodes: number; shows: number; paidEpisodes: number };
};

const EPISODE_SELECT = `
  SELECT e.id, e.show_id AS showId, e.channel_id AS channelId, e.title, e.description,
         e.genre, e.age_rating AS ageRating, e.price_cents AS priceCents, e.cover_url AS coverUrl,
         e.video_key AS videoKey, e.video_provider AS videoProvider,
         e.duration_seconds AS durationSeconds, e.status, e.views,
         e.created_at AS createdAt, e.updated_at AS updatedAt,
         s.title AS showTitle, s.slug AS showSlug, s.jp_title AS showJpTitle,
         s.synopsis AS showSynopsis, s.cover_url AS showCoverUrl,
         s.accent AS accent, s.accent_2 AS accent2,
         c.name AS channelName, c.slug AS channelSlug,
         c.avatar_color AS channelAvatarColor, c.banner_color AS channelBannerColor,
         cu.suspended_at AS ownerSuspendedAt
  FROM episodes e
  JOIN shows s ON s.id = e.show_id
  JOIN channels c ON c.id = e.channel_id
  JOIN users cu ON cu.id = c.user_id
`;

const SHOW_SELECT = `
  SELECT s.id, s.channel_id AS channelId, s.title, s.slug, s.jp_title AS jpTitle,
         s.synopsis, s.genre, s.cover_url AS coverUrl, s.accent, s.accent_2 AS accent2, s.featured,
         s.created_at AS createdAt,
         c.name AS channelName, c.slug AS channelSlug, c.avatar_color AS channelAvatarColor,
         su.suspended_at AS ownerSuspendedAt,
         (SELECT COUNT(*) FROM episodes e WHERE e.show_id = s.id AND e.status = 'published') AS episodeCount,
         (SELECT COALESCE(SUM(e.views), 0) FROM episodes e WHERE e.show_id = s.id AND e.status = 'published') AS totalViews
  FROM shows s
  JOIN channels c ON c.id = s.channel_id
  JOIN users su ON su.id = c.user_id
`;

const CHANNEL_SELECT = `
  SELECT c.id, c.user_id AS userId, c.name, c.slug, c.bio,
         c.avatar_color AS avatarColor, c.banner_color AS bannerColor, c.created_at AS createdAt,
         (SELECT suspended_at FROM users WHERE id = c.user_id) AS ownerSuspendedAt,
         (SELECT COUNT(*) FROM follows f WHERE f.channel_id = c.id) AS followers,
         (SELECT COUNT(*) FROM episodes e WHERE e.channel_id = c.id AND e.status = 'published') AS episodeCount,
         (SELECT COALESCE(SUM(e.views), 0) FROM episodes e WHERE e.channel_id = c.id AND e.status = 'published') AS totalViews
  FROM channels c
`;

export type EpisodeFilters = {
  q?: string;
  genre?: string;
  price?: "all" | "free" | "paid";
  sort?: "popular" | "newest" | "price-low" | "price-high";
  limit?: number;
};

export function listPublishedEpisodes(filters: EpisodeFilters = {}): EpisodeRecord[] {
  const db = getDb();
  const where: string[] = ["e.status = 'published'", "cu.suspended_at IS NULL"];
  const params: unknown[] = [];
  const q = filters.q?.trim();
  if (q) {
    where.push(
      "(e.title LIKE ? ESCAPE '\\' OR s.title LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR e.genre LIKE ? ESCAPE '\\' OR e.description LIKE ? ESCAPE '\\')",
    );
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    params.push(like, like, like, like, like);
  }
  if (filters.genre) {
    where.push("e.genre = ?");
    params.push(filters.genre);
  }
  if (filters.price === "free") where.push("e.price_cents = 0");
  if (filters.price === "paid") where.push("e.price_cents > 0");

  let order = "e.views DESC, e.created_at DESC";
  if (filters.sort === "newest") order = "e.created_at DESC";
  if (filters.sort === "price-low") order = "e.price_cents ASC, e.views DESC";
  if (filters.sort === "price-high") order = "e.price_cents DESC, e.views DESC";

  const limit = filters.limit ? `LIMIT ${Math.max(1, Math.floor(filters.limit))}` : "";
  const sql = `${EPISODE_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order} ${limit}`;
  return db.prepare(sql).all(...params) as EpisodeRecord[];
}

export function listPublishedShows(filters: { q?: string; genre?: string; price?: "all" | "free" | "paid" } = {}): ShowRecord[] {
  const db = getDb();
  const where: string[] = [
    "EXISTS (SELECT 1 FROM episodes e WHERE e.show_id = s.id AND e.status = 'published')",
    "su.suspended_at IS NULL",
  ];
  const params: unknown[] = [];
  const q = filters.q?.trim();
  if (q) {
    const like = `%${q}%`;
    where.push("(s.title LIKE ? OR s.jp_title LIKE ? OR s.synopsis LIKE ? OR c.name LIKE ? OR s.genre LIKE ?)");
    params.push(like, like, like, like, like);
  }
  if (filters.genre) {
    where.push("s.genre = ?");
    params.push(filters.genre);
  }
  if (filters.price === "free") {
    where.push("EXISTS (SELECT 1 FROM episodes e WHERE e.show_id = s.id AND e.status = 'published' AND e.price_cents = 0)");
  }
  if (filters.price === "paid") {
    where.push("EXISTS (SELECT 1 FROM episodes e WHERE e.show_id = s.id AND e.status = 'published' AND e.price_cents > 0)");
  }
  return db
    .prepare(
      `${SHOW_SELECT} WHERE ${where.join(" AND ")} ORDER BY s.featured DESC, totalViews DESC, s.created_at DESC`,
    )
    .all(...params) as ShowRecord[];
}

export function getEpisodeById(id: string): EpisodeRecord | null {
  return (getDb().prepare(`${EPISODE_SELECT} WHERE e.id = ?`).get(id) as EpisodeRecord | undefined) ?? null;
}

export function getPublishedEpisode(id: string): EpisodeRecord | null {
  return (
    (getDb()
      .prepare(`${EPISODE_SELECT} WHERE e.id = ? AND e.status = 'published' AND cu.suspended_at IS NULL`)
      .get(id) as EpisodeRecord | undefined) ?? null
  );
}

export function listEpisodesByShow(showId: string, limit = 50, includeHidden = false): EpisodeRecord[] {
  const statusClause = includeHidden ? "e.status IN ('published', 'draft')" : "e.status = 'published'";
  const suspendedClause = includeHidden ? "" : "AND cu.suspended_at IS NULL";
  return getDb()
    .prepare(`${EPISODE_SELECT} WHERE e.show_id = ? AND ${statusClause} ${suspendedClause} ORDER BY e.created_at ASC LIMIT ?`)
    .all(showId, limit) as EpisodeRecord[];
}

export function getShowBySlug(slug: string): ShowRecord | null {
  return (
    (getDb()
      .prepare(`${SHOW_SELECT} WHERE s.slug = ? AND su.suspended_at IS NULL`)
      .get(slug) as ShowRecord | undefined) ?? null
  );
}

export function getShowById(id: string): ShowRecord | null {
  return (getDb().prepare(`${SHOW_SELECT} WHERE s.id = ?`).get(id) as ShowRecord | undefined) ?? null;
}

export function listFeaturedShows(): FeaturedShow[] {
  const shows = getDb()
    .prepare(`${SHOW_SELECT} WHERE s.featured = 1 AND episodeCount > 0 AND su.suspended_at IS NULL ORDER BY s.created_at DESC`)
    .all() as ShowRecord[];
  return shows.map((show) => ({ ...show, episodes: listEpisodesByShow(show.id, 6) }));
}

export function getHomeData(): HomeData {
  const db = getDb();
  const featured = listFeaturedShows();
  const popular = listPublishedEpisodes({ sort: "popular", limit: 10 });
  const newest = listPublishedEpisodes({ sort: "newest", limit: 12 });
  const trending = popular.slice(0, 4);
  const trendingIds = new Set(trending.map((e) => e.id));
  const newReleases = newest.filter((e) => !trendingIds.has(e.id)).slice(0, 8);
  const liveChannels = `SELECT c.id FROM channels c JOIN users u ON u.id = c.user_id WHERE u.suspended_at IS NULL`;
  const genres = db
    .prepare(
      `SELECT genre, COUNT(*) AS count FROM episodes WHERE status = 'published' AND channel_id IN (${liveChannels}) GROUP BY genre ORDER BY count DESC, genre ASC`,
    )
    .all() as Array<{ genre: string; count: number }>;
  const creators = (
    db
      .prepare(`SELECT COUNT(DISTINCT channel_id) AS c FROM shows WHERE channel_id IN (${liveChannels})`)
      .get() as { c: number }
  ).c;
  const episodes = (
    db
      .prepare(`SELECT COUNT(*) AS c FROM episodes WHERE status = 'published' AND channel_id IN (${liveChannels})`)
      .get() as { c: number }
  ).c;
  const shows = (
    db.prepare(`SELECT COUNT(*) AS c FROM shows WHERE channel_id IN (${liveChannels})`).get() as { c: number }
  ).c;
  const paidEpisodes = (
    db
      .prepare(
        `SELECT COUNT(*) AS c FROM episodes WHERE status = 'published' AND price_cents > 0 AND channel_id IN (${liveChannels})`,
      )
      .get() as { c: number }
  ).c;
  return {
    featured,
    popular,
    trending,
    newReleases,
    genres,
    stats: { creators, episodes, shows, paidEpisodes },
  };
}

export function getChannelBySlug(slug: string): ChannelRecord | null {
  return (
    (getDb().prepare(`${CHANNEL_SELECT} WHERE c.slug = ?`).get(slug) as ChannelRecord | undefined) ?? null
  );
}

export function getChannelByUserId(userId: string): ChannelRecord | null {
  return (
    (getDb().prepare(`${CHANNEL_SELECT} WHERE c.user_id = ?`).get(userId) as ChannelRecord | undefined) ?? null
  );
}

export function listChannelShows(channelId: string): ShowRecord[] {
  return getDb()
    .prepare(`${SHOW_SELECT} WHERE s.channel_id = ? ORDER BY s.featured DESC, s.created_at DESC`)
    .all(channelId) as ShowRecord[];
}

export function listChannelEpisodes(channelId: string, publishedOnly = true): EpisodeRecord[] {
  const db = getDb();
  if (publishedOnly) {
    return db
      .prepare(`${EPISODE_SELECT} WHERE e.channel_id = ? AND e.status = 'published' ORDER BY e.created_at DESC`)
      .all(channelId) as EpisodeRecord[];
  }
  return db
    .prepare(`${EPISODE_SELECT} WHERE e.channel_id = ? AND e.status IN ('published', 'draft', 'removed') ORDER BY e.updated_at DESC`)
    .all(channelId) as EpisodeRecord[];
}

export type CreatorCard = ChannelRecord & { showCount: number; topShow: string | null };

export function listCreators(): CreatorCard[] {
  return getDb()
    .prepare(
      `${CHANNEL_SELECT.replace(
        "FROM channels c",
        `,
         (SELECT COUNT(*) FROM shows s WHERE s.channel_id = c.id) AS showCount,
         (SELECT s.title FROM shows s WHERE s.channel_id = c.id ORDER BY s.featured DESC, s.created_at DESC LIMIT 1) AS topShow
         FROM channels c`,
      )}
       WHERE episodeCount > 0 AND ownerSuspendedAt IS NULL
       ORDER BY totalViews DESC, followers DESC`,
    )
    .all() as CreatorCard[];
}

export function isFollowing(userId: string | null | undefined, channelId: string): boolean {
  if (!userId) return false;
  return !!getDb().prepare("SELECT 1 FROM follows WHERE user_id = ? AND channel_id = ?").get(userId, channelId);
}

export function toggleFollow(userId: string, channelId: string): boolean {
  const db = getDb();
  const existing = db.prepare("SELECT 1 FROM follows WHERE user_id = ? AND channel_id = ?").get(userId, channelId);
  if (existing) {
    db.prepare("DELETE FROM follows WHERE user_id = ? AND channel_id = ?").run(userId, channelId);
    return false;
  }
  db.prepare("INSERT INTO follows (user_id, channel_id, created_at) VALUES (?, ?, ?)").run(userId, channelId, nowIso());
  return true;
}

export function isInLibrary(userId: string | null | undefined, episodeId: string): boolean {
  if (!userId) return false;
  return !!getDb().prepare("SELECT 1 FROM library_items WHERE user_id = ? AND episode_id = ?").get(userId, episodeId);
}

export function toggleLibrary(userId: string, episodeId: string): boolean {
  const db = getDb();
  const existing = db.prepare("SELECT 1 FROM library_items WHERE user_id = ? AND episode_id = ?").get(userId, episodeId);
  if (existing) {
    db.prepare("DELETE FROM library_items WHERE user_id = ? AND episode_id = ?").run(userId, episodeId);
    return false;
  }
  db.prepare("INSERT INTO library_items (user_id, episode_id, created_at) VALUES (?, ?, ?)").run(userId, episodeId, nowIso());
  return true;
}

export type LibraryItem = EpisodeRecord & { savedAt: string; owned: number };

export function listLibrary(userId: string): LibraryItem[] {
  return getDb()
    .prepare(
      `${EPISODE_SELECT.replace(
        "FROM episodes e",
        `, li.created_at AS savedAt,
         EXISTS (SELECT 1 FROM purchases p WHERE p.user_id = li.user_id AND p.episode_id = e.id AND p.status = 'paid') AS owned
         FROM library_items li
         JOIN episodes e ON e.id = li.episode_id`,
      )}
       WHERE li.user_id = ? AND e.status != 'deleted' AND cu.suspended_at IS NULL
       ORDER BY li.created_at DESC`,
    )
    .all(userId) as LibraryItem[];
}

/** Saved episodes that are temporarily hidden because their creator is suspended. */
export function countHiddenLibraryItems(userId: string): number {
  return (
    getDb()
      .prepare(
        `SELECT COUNT(*) AS c
         FROM library_items li
         JOIN episodes e ON e.id = li.episode_id
         JOIN channels c ON c.id = e.channel_id
         JOIN users u ON u.id = c.user_id
         WHERE li.user_id = ? AND e.status != 'deleted' AND u.suspended_at IS NOT NULL`,
      )
      .get(userId) as { c: number }
  ).c;
}

export type WatchProgress = {
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
};

export function getWatchProgress(userId: string, episodeId: string): WatchProgress | null {
  const row = getDb()
    .prepare(
      "SELECT position_seconds AS positionSeconds, duration_seconds AS durationSeconds, completed, updated_at AS updatedAt FROM watch_progress WHERE user_id = ? AND episode_id = ?",
    )
    .get(userId, episodeId) as
    | { positionSeconds: number; durationSeconds: number; completed: number; updatedAt: string }
    | undefined;
  if (!row) return null;
  return { ...row, completed: !!row.completed };
}

export function saveWatchProgress(
  userId: string,
  episodeId: string,
  positionSeconds: number,
  durationSeconds: number,
): WatchProgress {
  const normalized = normalizeProgress(positionSeconds, durationSeconds);
  const updatedAt = nowIso();
  getDb()
    .prepare(
      `INSERT INTO watch_progress (user_id, episode_id, position_seconds, duration_seconds, completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, episode_id) DO UPDATE SET
         position_seconds = excluded.position_seconds,
         duration_seconds = excluded.duration_seconds,
         completed = excluded.completed,
         updated_at = excluded.updated_at`,
    )
    .run(userId, episodeId, normalized.positionSeconds, normalized.durationSeconds, normalized.completed ? 1 : 0, updatedAt);
  return { ...normalized, updatedAt };
}

export type ContinueWatchingItem = EpisodeRecord & {
  progressSeconds: number;
  progressDuration: number;
  progressUpdatedAt: string;
};

/** Unfinished episodes for this fan, newest activity first. Only published titles the fan can still watch. */
export function listContinueWatching(userId: string, limit = 8): ContinueWatchingItem[] {
  const sql = `${EPISODE_SELECT.replace(
    "FROM episodes e",
    `, wp.position_seconds AS progressSeconds, wp.duration_seconds AS progressDuration, wp.updated_at AS progressUpdatedAt
     FROM watch_progress wp
     JOIN episodes e ON e.id = wp.episode_id`,
  )}
    WHERE wp.user_id = ?
      AND e.status = 'published'
      AND cu.suspended_at IS NULL
      AND wp.completed = 0
      AND wp.duration_seconds > 0
      AND wp.position_seconds >= ?
      AND wp.position_seconds < wp.duration_seconds * ?
      AND (
        e.price_cents = 0
        OR EXISTS (SELECT 1 FROM purchases p WHERE p.user_id = wp.user_id AND p.episode_id = e.id AND p.status = 'paid')
        OR c.user_id = wp.user_id
      )
    ORDER BY wp.updated_at DESC
    LIMIT ?`;
  return getDb()
    .prepare(sql)
    .all(userId, MIN_RESUME_SECONDS, COMPLETION_RATIO, Math.max(1, Math.floor(limit))) as ContinueWatchingItem[];
}

/** Published episodes from the same show, with the next episode in release order first. */
export function getUpNextEpisodes(
  episode: Pick<EpisodeRecord, "id" | "showId" | "createdAt">,
  limit = 6,
): EpisodeRecord[] {
  return getDb()
    .prepare(
      `${EPISODE_SELECT}
       WHERE e.show_id = ? AND e.status = 'published' AND e.id != ? AND cu.suspended_at IS NULL
       ORDER BY CASE WHEN e.created_at > ? THEN 0 ELSE 1 END,
                CASE WHEN e.created_at > ? THEN e.created_at END ASC,
                e.created_at DESC
       LIMIT ?`,
    )
    .all(episode.showId, episode.id, episode.createdAt, episode.createdAt, Math.max(1, Math.floor(limit))) as EpisodeRecord[];
}

export function getPurchase(userId: string, episodeId: string): { status: string; provider: string } | null {
  return (
    (getDb()
      .prepare("SELECT status, provider FROM purchases WHERE user_id = ? AND episode_id = ?")
      .get(userId, episodeId) as { status: string; provider: string } | undefined) ?? null
  );
}

export type AccessEpisode = {
  status: EpisodeStatus;
  priceCents: number;
  channelId: string;
  ownerSuspendedAt?: string | null;
};

/**
 * The single source of truth for who can watch an episode.
 * - Admins can view everything except soft-deleted episodes.
 * - Owners can preview their own drafts and published episodes.
 * - The public can watch published free episodes.
 * - Paid published episodes need a paid purchase.
 * - Removed episodes are blocked for everyone except admins.
 */
export function canViewEpisode(
  episode: AccessEpisode,
  viewer: Viewer | null,
  purchase: { status: string } | null,
): boolean {
  if (episode.status === "deleted") return false;
  if (viewer?.role === "admin") return true;
  // Suspended creators' episodes are hidden from everyone else.
  if (episode.ownerSuspendedAt) return false;
  if (episode.status === "removed") return false;
  if (viewer && viewer.channelId === episode.channelId) return true;
  if (episode.status !== "published") return false;
  if (episode.priceCents === 0) return true;
  return purchase?.status === "paid";
}

/**
 * Count one view when playback starts. Adds to the episode total and today's
 * rollup in one transaction. Returns the new total, or null if not published.
 */
export function recordEpisodeView(episodeId: string, now: Date = new Date()): number | null {
  const db = getDb();
  const day = dayKey(now);
  return db.transaction(() => {
    const episode = db
      .prepare(
        `SELECT e.status FROM episodes e JOIN channels c ON c.id = e.channel_id JOIN users u ON u.id = c.user_id WHERE e.id = ? AND u.suspended_at IS NULL`,
      )
      .get(episodeId) as { status: string } | undefined;
    if (!episode || episode.status !== "published") return null;
    db.prepare(
      `INSERT INTO episode_daily_views (episode_id, day, views, watch_seconds) VALUES (?, ?, 1, 0)
       ON CONFLICT(episode_id, day) DO UPDATE SET views = views + 1`,
    ).run(episodeId, day);
    db.prepare("UPDATE episodes SET views = views + 1 WHERE id = ? AND status = 'published'").run(episodeId);
    return (db.prepare("SELECT views FROM episodes WHERE id = ?").get(episodeId) as { views: number }).views;
  })();
}

/** Add real playback seconds to today's rollup for a published episode. */
export function addEpisodeWatchSeconds(episodeId: string, seconds: number, now: Date = new Date()): boolean {
  const amount = Math.round(Number(seconds));
  if (!Number.isFinite(amount) || amount <= 0) return false;
  const db = getDb();
  return db.transaction(() => {
    const episode = db
      .prepare(
        `SELECT e.status FROM episodes e JOIN channels c ON c.id = e.channel_id JOIN users u ON u.id = c.user_id WHERE e.id = ? AND u.suspended_at IS NULL`,
      )
      .get(episodeId) as { status: string } | undefined;
    if (!episode || episode.status !== "published") return false;
    db.prepare(
      `INSERT INTO episode_daily_views (episode_id, day, views, watch_seconds) VALUES (?, ?, 0, ?)
       ON CONFLICT(episode_id, day) DO UPDATE SET watch_seconds = watch_seconds + excluded.watch_seconds`,
    ).run(episodeId, dayKey(now), amount);
    return true;
  })();
}

export type SaleRow = {
  id: string;
  episodeId: string;
  episodeTitle: string;
  showTitle: string;
  buyerName: string;
  buyerEmail: string;
  amountCents: number;
  platformFeeCents: number;
  netCents: number;
  provider: string;
  paidAt: string;
};

export type EarningsSummary = {
  sales: number;
  grossCents: number;
  feeCents: number;
  netCents: number;
};

export type EpisodePerformance = {
  id: string;
  title: string;
  showTitle: string;
  status: EpisodeStatus;
  coverUrl: string;
  views: number;
  watchSeconds: number;
  sales: number;
  grossCents: number;
  feeCents: number;
  netCents: number;
};

export type ChannelAnalytics = {
  totalViews: number;
  totalWatchSeconds: number;
  totalSales: number;
  grossCents: number;
  feeCents: number;
  netCents: number;
  series: DailyViewPoint[];
  episodes: EpisodePerformance[];
};

export type StudioOverview = {
  channel: ChannelRecord;
  episodes: EpisodeRecord[];
  shows: ShowRecord[];
  summary: EarningsSummary;
  recentSales: SaleRow[];
  totals: { published: number; drafts: number; removed: number; views: number };
  analytics: ChannelAnalytics;
};

/**
 * Real creator numbers: views and watch time from playback activity, paid sales
 * after the 12% fee, a 14-day views series, and a per-episode table sorted by views.
 */
export function getChannelAnalytics(channelId: string, endDay: string = dayKey()): ChannelAnalytics {
  const db = getDb();
  const allEpisodes = listChannelEpisodes(channelId, false);

  const salesByEpisode = db
    .prepare(
      `SELECT p.episode_id AS episodeId, COUNT(*) AS sales,
              COALESCE(SUM(p.amount_cents), 0) AS grossCents,
              COALESCE(SUM(p.platform_fee_cents), 0) AS feeCents,
              COALESCE(SUM(p.net_cents), 0) AS netCents
       FROM purchases p JOIN episodes e ON e.id = p.episode_id
       WHERE e.channel_id = ? AND p.status = 'paid'
       GROUP BY p.episode_id`,
    )
    .all(channelId) as Array<{ episodeId: string; sales: number; grossCents: number; feeCents: number; netCents: number }>;
  const salesMap = new Map(salesByEpisode.map((row) => [row.episodeId, row]));

  const watchByEpisode = db
    .prepare(
      `SELECT d.episode_id AS episodeId, COALESCE(SUM(d.watch_seconds), 0) AS watchSeconds
       FROM episode_daily_views d JOIN episodes e ON e.id = d.episode_id
       WHERE e.channel_id = ?
       GROUP BY d.episode_id`,
    )
    .all(channelId) as Array<{ episodeId: string; watchSeconds: number }>;
  const watchMap = new Map(watchByEpisode.map((row) => [row.episodeId, Number(row.watchSeconds) || 0]));

  const episodes: EpisodePerformance[] = allEpisodes
    .map((episode) => {
      const sale = salesMap.get(episode.id);
      return {
        id: episode.id,
        title: episode.title,
        showTitle: episode.showTitle,
        status: episode.status,
        coverUrl: episode.coverUrl,
        views: episode.views,
        watchSeconds: watchMap.get(episode.id) ?? 0,
        sales: sale?.sales ?? 0,
        grossCents: sale?.grossCents ?? 0,
        feeCents: sale?.feeCents ?? 0,
        netCents: sale?.netCents ?? 0,
      };
    })
    .sort((a, b) => b.views - a.views || a.title.localeCompare(b.title));

  const days = lastNDays(ANALYTICS_DAYS, endDay);
  const dailyRows = db
    .prepare(
      `SELECT d.day, COALESCE(SUM(d.views), 0) AS views, COALESCE(SUM(d.watch_seconds), 0) AS watchSeconds
       FROM episode_daily_views d JOIN episodes e ON e.id = d.episode_id
       WHERE e.channel_id = ? AND e.status = 'published' AND d.day >= ? AND d.day <= ?
       GROUP BY d.day`,
    )
    .all(channelId, days[0] ?? endDay, endDay) as Array<{ day: string; views: number; watchSeconds: number }>;

  return {
    totalViews: episodes.reduce((sum, ep) => sum + ep.views, 0),
    totalWatchSeconds: watchByEpisode.reduce((sum, row) => sum + (Number(row.watchSeconds) || 0), 0),
    totalSales: salesByEpisode.reduce((sum, row) => sum + row.sales, 0),
    grossCents: salesByEpisode.reduce((sum, row) => sum + row.grossCents, 0),
    feeCents: salesByEpisode.reduce((sum, row) => sum + row.feeCents, 0),
    netCents: salesByEpisode.reduce((sum, row) => sum + row.netCents, 0),
    series: buildViewsSeries(dailyRows, ANALYTICS_DAYS, endDay),
    episodes,
  };
}

export function getEarningsForChannel(channelId: string): { summary: EarningsSummary; sales: SaleRow[] } {
  const db = getDb();
  const sales = db
    .prepare(
      `SELECT p.id, p.episode_id AS episodeId, e.title AS episodeTitle, s.title AS showTitle,
              u.display_name AS buyerName, u.email AS buyerEmail,
              p.amount_cents AS amountCents, p.platform_fee_cents AS platformFeeCents,
              p.net_cents AS netCents, p.provider, COALESCE(p.paid_at, p.created_at) AS paidAt
       FROM purchases p
       JOIN episodes e ON e.id = p.episode_id
       JOIN shows s ON s.id = e.show_id
       JOIN users u ON u.id = p.user_id
       WHERE e.channel_id = ? AND p.status = 'paid'
       ORDER BY COALESCE(p.paid_at, p.created_at) DESC`,
    )
    .all(channelId) as SaleRow[];

  const summary = sales.reduce<EarningsSummary>(
    (acc, sale) => ({
      sales: acc.sales + 1,
      grossCents: acc.grossCents + sale.amountCents,
      feeCents: acc.feeCents + sale.platformFeeCents,
      netCents: acc.netCents + sale.netCents,
    }),
    { sales: 0, grossCents: 0, feeCents: 0, netCents: 0 },
  );
  return { summary, sales };
}

export function getStudioOverview(userId: string): StudioOverview | null {
  const channel = getChannelByUserId(userId);
  if (!channel) return null;
  const episodes = listChannelEpisodes(channel.id, false);
  const shows = listChannelShows(channel.id);
  const { summary, sales } = getEarningsForChannel(channel.id);
  const totals = {
    published: episodes.filter((e) => e.status === "published").length,
    drafts: episodes.filter((e) => e.status === "draft").length,
    removed: episodes.filter((e) => e.status === "removed").length,
    views: episodes.reduce((sum, e) => sum + e.views, 0),
  };
  const analytics = getChannelAnalytics(channel.id);
  return { channel, episodes, shows, summary, recentSales: sales.slice(0, 5), totals, analytics };
}

export type ReportRow = {
  id: string;
  episodeId: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  episodeTitle: string;
  episodeStatus: EpisodeStatus;
  showTitle: string;
  channelName: string;
  channelSlug: string;
};

export function listReports(): ReportRow[] {
  return getDb()
    .prepare(
      `SELECT r.id, r.episode_id AS episodeId, r.reporter_email AS reporterEmail, r.reason, r.details,
              r.status, r.created_at AS createdAt, r.resolved_at AS resolvedAt,
              e.title AS episodeTitle, e.status AS episodeStatus,
              s.title AS showTitle, c.name AS channelName, c.slug AS channelSlug
       FROM reports r
       JOIN episodes e ON e.id = r.episode_id
       JOIN shows s ON s.id = e.show_id
       JOIN channels c ON c.id = e.channel_id
       ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC`,
    )
    .all() as ReportRow[];
}

export type TakedownRow = {
  id: string;
  name: string;
  email: string;
  contentUrl: string;
  workTitle: string;
  description: string;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
};

export function listTakedowns(): TakedownRow[] {
  return getDb()
    .prepare(
      `SELECT id, name, email, content_url AS contentUrl, work_title AS workTitle,
              description, status, created_at AS createdAt, resolved_at AS resolvedAt
       FROM takedowns
       ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, created_at DESC`,
    )
    .all() as TakedownRow[];
}

export function slugifyShowTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "show";
  const db = getDb();
  let slug = base;
  let n = 2;
  while (db.prepare("SELECT 1 FROM shows WHERE slug = ?").get(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

export function createShowForChannel(input: {
  channelId: string;
  title: string;
  synopsis: string;
  genre: string;
  coverUrl: string;
  jpTitle?: string;
  accent?: string;
}): ShowRecord {
  const db = getDb();
  const id = newId("show");
  const slug = slugifyShowTitle(input.title);
  db.prepare(
    "INSERT INTO shows (id, channel_id, title, slug, jp_title, synopsis, genre, cover_url, accent, accent_2, featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)",
  ).run(
    id,
    input.channelId,
    input.title,
    slug,
    input.jpTitle ?? "",
    input.synopsis,
    input.genre,
    input.coverUrl,
    input.accent ?? "#8b5cf6",
    "#ec4899",
    nowIso(),
  );
  return getShowById(id)!;
}
