import type Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { calculateSplit } from "./pricing";
import { normalizeProgress } from "./progress";
import { demoDailyRows, DEMO_SEED_TODAY } from "./analytics";

type SeedUser = {
  id: string;
  email: string;
  password: string;
  displayName: string;
  role: "viewer" | "admin";
  channel?: {
    id: string;
    name: string;
    slug: string;
    bio: string;
    avatarColor: string;
    bannerColor: string;
  };
};

const USERS: SeedUser[] = [
  {
    id: "user_admin",
    email: "admin@sakuga.test",
    password: "sakuga-admin",
    displayName: "Sakuga Admin",
    role: "admin",
    channel: {
      id: "ch_admin",
      name: "Sakuga HQ",
      slug: "sakuga-hq",
      bio: "The team behind Sakuga. We approve reports and keep the platform fair for creators and fans.",
      avatarColor: "#f43f5e",
      bannerColor: "#4c0519",
    },
  },
  {
    id: "user_fan",
    email: "fan@sakuga.test",
    password: "sakuga-demo",
    displayName: "Demo Fan",
    role: "viewer",
    channel: {
      id: "ch_fan",
      name: "Demo Fan",
      slug: "demo-fan",
      bio: "Just here for the good stuff.",
      avatarColor: "#38bdf8",
      bannerColor: "#0c4a6e",
    },
  },
  {
    id: "user_aria",
    email: "creator@sakuga.test",
    password: "sakuga-demo",
    displayName: "Aria Vex",
    role: "viewer",
    channel: {
      id: "ch_vex",
      name: "Studio Vex",
      slug: "studio-vex",
      bio: "A two-person animation studio making electric, late-night action stories. Every frame is drawn by hand, every episode is ours.",
      avatarColor: "#8b5cf6",
      bannerColor: "#3b0764",
    },
  },
  {
    id: "user_kenji",
    email: "kenji@sakuga.test",
    password: "sakuga-demo",
    displayName: "Kenji Mori",
    role: "viewer",
    channel: {
      id: "ch_ember",
      name: "Ember Lantern",
      slug: "ember-lantern",
      bio: "Dark fantasy shorts with too much smoke, too many candles, and one very tired animator. New episodes monthly.",
      avatarColor: "#f43f5e",
      bannerColor: "#4c0519",
    },
  },
  {
    id: "user_nova",
    email: "nova@sakuga.test",
    password: "sakuga-demo",
    displayName: "Nova Lin",
    role: "viewer",
    channel: {
      id: "ch_neon",
      name: "Neon Drift",
      slug: "neon-drift",
      bio: "Cyberpunk stories from a bedroom desk. Synthwave, rain, and hand-drawn neon.",
      avatarColor: "#22d3ee",
      bannerColor: "#083344",
    },
  },
  {
    id: "user_mika",
    email: "mika@sakuga.test",
    password: "sakuga-demo",
    displayName: "Mika Hoshino",
    role: "viewer",
    channel: {
      id: "ch_moon",
      name: "Moonlight Club",
      slug: "moonlight-club",
      bio: "Soft romance and quiet city nights. Made with love, tea, and a lot of reference photos of train stations.",
      avatarColor: "#f9a8d4",
      bannerColor: "#831843",
    },
  },
];

type SeedShow = {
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
};

const SHOWS: SeedShow[] = [
  {
    id: "show_crimson",
    channelId: "ch_vex",
    title: "Crimson Static",
    slug: "crimson-static",
    jpTitle: "紅蓮の残響",
    synopsis:
      "In a city where memories leak into the power grid, a runaway signal-runner hears a voice that should not exist. Every spark she throws brings back a piece of a life she never lived.",
    genre: "Action",
    coverUrl: "/demo/art/crimson-static.svg",
    accent: "#8b5cf6",
    accent2: "#f472b6",
    featured: 1,
    createdAt: "2026-11-02T10:00:00.000Z",
  },
  {
    id: "show_ember",
    channelId: "ch_ember",
    title: "Ember Requiem",
    slug: "ember-requiem",
    jpTitle: "灰の鎮魂歌",
    synopsis:
      "The last swordswoman of a burned shrine walks from town to town, carrying the embers of the people she could not save. A quiet, bloody dark fantasy about what we owe the dead.",
    genre: "Dark Fantasy",
    coverUrl: "/demo/art/ember-requiem.svg",
    accent: "#e11d48",
    accent2: "#fb923c",
    featured: 1,
    createdAt: "2026-10-19T10:00:00.000Z",
  },
  {
    id: "show_neon",
    channelId: "ch_neon",
    title: "Neon Reverie",
    slug: "neon-reverie",
    jpTitle: "電脳の夢",
    synopsis:
      "A dream-hacker who cannot sleep discovers a city inside the network that only appears when it rains. Stylish, funny, and maybe a little too online.",
    genre: "Sci-Fi",
    coverUrl: "/demo/art/neon-reverie.svg",
    accent: "#22d3ee",
    accent2: "#f472b6",
    featured: 1,
    createdAt: "2026-09-28T10:00:00.000Z",
  },
  {
    id: "show_heartbeat",
    channelId: "ch_moon",
    title: "Heartbeat Alley",
    slug: "heartbeat-alley",
    jpTitle: "ときめき横丁",
    synopsis:
      "Two night-shift workers keep missing the last train home — and keep finding each other. A warm slice-of-life romance told in small moments.",
    genre: "Romance",
    coverUrl: "/demo/art/heartbeat-alley.svg",
    accent: "#f472b6",
    accent2: "#fbbf24",
    featured: 1,
    createdAt: "2026-08-14T10:00:00.000Z",
  },
];

type SeedEpisode = {
  id: string;
  showId: string;
  channelId: string;
  title: string;
  description: string;
  genre: string;
  ageRating: "all" | "13+" | "18+";
  priceCents: number;
  coverUrl: string;
  videoKey: string;
  durationSeconds: number;
  status: "published" | "draft";
  views: number;
  createdAt: string;
};

const EPISODES: SeedEpisode[] = [
  {
    id: "ep_cs_1",
    showId: "show_crimson",
    channelId: "ch_vex",
    title: "The Static Awakens",
    description:
      "Rin follows a broken transmission into the old antenna district and learns that some frequencies bite back. The opening chapter of Crimson Static.",
    genre: "Action",
    ageRating: "all",
    priceCents: 0,
    coverUrl: "/demo/covers/crimson-static-1.svg",
    videoKey: "crimson-static-1",
    durationSeconds: 9,
    status: "published",
    views: 18420,
    createdAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "ep_cs_2",
    showId: "show_crimson",
    channelId: "ch_vex",
    title: "Neon Cathedral",
    description:
      "A trade goes wrong under the neon arches of Sector 9. Rin has one charged hand, no backup, and a debt collector who knows her real name.",
    genre: "Action",
    ageRating: "13+",
    priceCents: 299,
    coverUrl: "/demo/covers/crimson-static-2.svg",
    videoKey: "crimson-static-2",
    durationSeconds: 11,
    status: "published",
    views: 12980,
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "ep_cs_3",
    showId: "show_crimson",
    channelId: "ch_vex",
    title: "Echoes in Violet",
    description:
      "The voice in the grid finally answers. To hear it clearly, Rin has to switch off the one thing that keeps her alive.",
    genre: "Action",
    ageRating: "13+",
    priceCents: 199,
    coverUrl: "/demo/covers/crimson-static-3.svg",
    videoKey: "crimson-static-3",
    durationSeconds: 8,
    status: "published",
    views: 10240,
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "ep_cs_4",
    showId: "show_crimson",
    channelId: "ch_vex",
    title: "Static, Unplugged",
    description:
      "A quieter side episode: Rin, a rooftop, and a stolen can of coffee. Still in the edit bay.",
    genre: "Action",
    ageRating: "all",
    priceCents: 0,
    coverUrl: "/demo/covers/crimson-static-4.svg",
    videoKey: "crimson-static-1",
    durationSeconds: 9,
    status: "draft",
    views: 0,
    createdAt: "2026-12-16T10:00:00.000Z",
  },
  {
    id: "ep_er_1",
    showId: "show_ember",
    channelId: "ch_ember",
    title: "Ash on the Wind",
    description:
      "Yomi arrives at a village that has already held her funeral. The first episode of Ember Requiem sets the shrine alight and walks away without looking back.",
    genre: "Dark Fantasy",
    ageRating: "13+",
    priceCents: 0,
    coverUrl: "/demo/covers/ember-requiem-1.svg",
    videoKey: "ember-requiem-1",
    durationSeconds: 10,
    status: "published",
    views: 15360,
    createdAt: "2026-11-14T10:00:00.000Z",
  },
  {
    id: "ep_er_2",
    showId: "show_ember",
    channelId: "ch_ember",
    title: "The Lantern Oath",
    description:
      "A dying lantern-keeper asks Yomi to carry one last flame across the marsh. The price is a memory, and he will not say which one.",
    genre: "Dark Fantasy",
    ageRating: "13+",
    priceCents: 349,
    coverUrl: "/demo/covers/ember-requiem-2.svg",
    videoKey: "ember-requiem-2",
    durationSeconds: 12,
    status: "published",
    views: 11210,
    createdAt: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "ep_er_4",
    showId: "show_ember",
    channelId: "ch_ember",
    title: "Where Embers Sleep",
    description:
      "A side story about the shrine before the fire. Coming soon.",
    genre: "Dark Fantasy",
    ageRating: "all",
    priceCents: 0,
    coverUrl: "/demo/covers/ember-requiem-4.svg",
    videoKey: "ember-requiem-1",
    durationSeconds: 10,
    status: "draft",
    views: 0,
    createdAt: "2026-12-15T10:00:00.000Z",
  },
  {
    id: "ep_er_3",
    showId: "show_ember",
    channelId: "ch_ember",
    title: "Crimson Vow",
    description:
      "The masked abbot of the Hollow Court finally steps into the light. Yomi learns why her blade never cools. Mature themes and stylised violence.",
    genre: "Dark Fantasy",
    ageRating: "18+",
    priceCents: 249,
    coverUrl: "/demo/covers/ember-requiem-3.svg",
    videoKey: "ember-requiem-3",
    durationSeconds: 9,
    status: "published",
    views: 9430,
    createdAt: "2026-12-08T10:00:00.000Z",
  },
  {
    id: "ep_nr_1",
    showId: "show_neon",
    channelId: "ch_neon",
    title: "Wake Up, Dreamer",
    description:
      "Io has not slept in four days. That is a problem, because the city in the network only lets awake people in. The pilot episode of Neon Reverie.",
    genre: "Sci-Fi",
    ageRating: "all",
    priceCents: 0,
    coverUrl: "/demo/covers/neon-reverie-1.svg",
    videoKey: "neon-reverie-1",
    durationSeconds: 10,
    status: "published",
    views: 13790,
    createdAt: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "ep_nr_2",
    showId: "show_neon",
    channelId: "ch_neon",
    title: "Ghost in the Arcade",
    description:
      "A high score appears on a cabinet that has been unplugged for ten years. Io challenges it. The machine cheats.",
    genre: "Sci-Fi",
    ageRating: "13+",
    priceCents: 299,
    coverUrl: "/demo/covers/neon-reverie-2.svg",
    videoKey: "neon-reverie-2",
    durationSeconds: 11,
    status: "published",
    views: 10530,
    createdAt: "2026-11-24T10:00:00.000Z",
  },
  {
    id: "ep_nr_3",
    showId: "show_neon",
    channelId: "ch_neon",
    title: "Zero Latency",
    description:
      "The rain stops. The city inside the network starts counting down. Io has eleven minutes to decide which version of herself goes home.",
    genre: "Sci-Fi",
    ageRating: "13+",
    priceCents: 199,
    coverUrl: "/demo/covers/neon-reverie-3.svg",
    videoKey: "neon-reverie-3",
    durationSeconds: 8,
    status: "published",
    views: 8170,
    createdAt: "2026-12-12T10:00:00.000Z",
  },
  {
    id: "ep_nr_4",
    showId: "show_neon",
    channelId: "ch_neon",
    title: "Afterglow Protocol",
    description:
      "The city reboots after the countdown and pretends nothing happened. Io finds a message from a version of herself who stayed behind, and one last door that only opens in the rain.",
    genre: "Sci-Fi",
    ageRating: "13+",
    priceCents: 249,
    coverUrl: "/demo/covers/neon-reverie-4.svg",
    videoKey: "neon-reverie-2",
    durationSeconds: 11,
    status: "published",
    views: 6240,
    createdAt: "2026-12-18T10:00:00.000Z",
  },
  {
    id: "ep_ha_1",
    showId: "show_heartbeat",
    channelId: "ch_moon",
    title: "First Snow, Last Train",
    description:
      "Hana misses the 11:48 again. So does the quiet boy who always buys the same canned coffee. A gentle first episode about standing still.",
    genre: "Romance",
    ageRating: "all",
    priceCents: 0,
    coverUrl: "/demo/covers/heartbeat-alley-1.svg",
    videoKey: "heartbeat-alley-1",
    durationSeconds: 9,
    status: "published",
    views: 7840,
    createdAt: "2026-12-05T10:00:00.000Z",
  },
  {
    id: "ep_ha_2",
    showId: "show_heartbeat",
    channelId: "ch_moon",
    title: "Two Sugars, No Sleep",
    description:
      "A late shift, a spilled thermos, and a phone number written on a napkin. Heartbeat Alley's second small story.",
    genre: "Romance",
    ageRating: "all",
    priceCents: 149,
    coverUrl: "/demo/covers/heartbeat-alley-2.svg",
    videoKey: "heartbeat-alley-2",
    durationSeconds: 10,
    status: "published",
    views: 4820,
    createdAt: "2026-12-14T10:00:00.000Z",
  },
  {
    id: "ep_ha_3",
    showId: "show_heartbeat",
    channelId: "ch_moon",
    title: "Rain on Platform 4",
    description:
      "A sudden storm traps the night shift under one station roof. Hana learns the quiet boy's name, and he learns why she never takes the last train.",
    genre: "Romance",
    ageRating: "all",
    priceCents: 149,
    coverUrl: "/demo/covers/heartbeat-alley-3.svg",
    videoKey: "heartbeat-alley-1",
    durationSeconds: 9,
    status: "published",
    views: 3950,
    createdAt: "2026-12-16T10:00:00.000Z",
  },
];

const FOLLOWS: Array<[string, string]> = [
  ["user_fan", "ch_vex"],
  ["user_fan", "ch_ember"],
  ["user_fan", "ch_neon"],
  ["user_fan", "ch_moon"],
  ["user_aria", "ch_ember"],
  ["user_kenji", "ch_neon"],
  ["user_nova", "ch_vex"],
];

const PURCHASES: Array<{ userId: string; episodeId: string; createdAt: string }> = [
  { userId: "user_fan", episodeId: "ep_cs_2", createdAt: "2026-12-03T18:24:00.000Z" },
  { userId: "user_fan", episodeId: "ep_er_2", createdAt: "2026-12-06T21:10:00.000Z" },
  { userId: "user_kenji", episodeId: "ep_cs_2", createdAt: "2026-12-08T19:40:00.000Z" },
  { userId: "user_mika", episodeId: "ep_cs_2", createdAt: "2026-12-09T21:05:00.000Z" },
  { userId: "user_nova", episodeId: "ep_cs_3", createdAt: "2026-12-11T16:30:00.000Z" },
  { userId: "user_kenji", episodeId: "ep_cs_3", createdAt: "2026-12-12T22:10:00.000Z" },
  { userId: "user_aria", episodeId: "ep_er_2", createdAt: "2026-12-07T13:15:00.000Z" },
];

const LIBRARY: Array<{ userId: string; episodeId: string; createdAt: string }> = [
  { userId: "user_fan", episodeId: "ep_cs_1", createdAt: "2026-12-02T09:00:00.000Z" },
  { userId: "user_fan", episodeId: "ep_cs_2", createdAt: "2026-12-03T18:24:00.000Z" },
  { userId: "user_fan", episodeId: "ep_nr_1", createdAt: "2026-12-04T12:30:00.000Z" },
  { userId: "user_fan", episodeId: "ep_er_2", createdAt: "2026-12-06T21:10:00.000Z" },
];

const WATCH_PROGRESS: Array<{ userId: string; episodeId: string; fraction: number; updatedAt: string }> = [
  { userId: "user_fan", episodeId: "ep_cs_2", fraction: 0.42, updatedAt: "2026-12-18T22:15:00.000Z" },
  { userId: "user_fan", episodeId: "ep_er_2", fraction: 0.35, updatedAt: "2026-12-17T20:05:00.000Z" },
];

export function seedDatabase(db: Database.Database): void {
  const userCount = (db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number }).c;
  if (userCount > 0) return;

  const insertUser = db.prepare(
    "INSERT INTO users (id, email, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertChannel = db.prepare(
    "INSERT INTO channels (id, user_id, name, slug, bio, avatar_color, banner_color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertShow = db.prepare(
    "INSERT INTO shows (id, channel_id, title, slug, jp_title, synopsis, genre, cover_url, accent, accent_2, featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertEpisode = db.prepare(
    `INSERT INTO episodes (id, show_id, channel_id, title, description, genre, age_rating, price_cents, cover_url, video_key, video_provider, duration_seconds, status, views, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo', ?, ?, ?, ?, ?)`,
  );
  const insertFollow = db.prepare("INSERT OR IGNORE INTO follows (user_id, channel_id, created_at) VALUES (?, ?, ?)");
  const insertPurchase = db.prepare(
    `INSERT INTO purchases (id, user_id, episode_id, amount_cents, platform_fee_cents, net_cents, provider, provider_ref, status, created_at, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, 'seed', ?, 'paid', ?, ?)`,
  );
  const insertLibrary = db.prepare("INSERT OR IGNORE INTO library_items (user_id, episode_id, created_at) VALUES (?, ?, ?)");

  const tx = db.transaction(() => {
    for (const u of USERS) {
      const hash = bcrypt.hashSync(u.password, 10);
      insertUser.run(u.id, u.email, hash, u.displayName, u.role, "2026-08-01T09:00:00.000Z");
      if (u.channel) {
        insertChannel.run(
          u.channel.id,
          u.id,
          u.channel.name,
          u.channel.slug,
          u.channel.bio,
          u.channel.avatarColor,
          u.channel.bannerColor,
          "2026-08-01T09:00:00.000Z",
        );
      }
    }
    for (const s of SHOWS) {
      insertShow.run(
        s.id,
        s.channelId,
        s.title,
        s.slug,
        s.jpTitle,
        s.synopsis,
        s.genre,
        s.coverUrl,
        s.accent,
        s.accent2,
        s.featured,
        s.createdAt,
      );
    }
    for (const e of EPISODES) {
      insertEpisode.run(
        e.id,
        e.showId,
        e.channelId,
        e.title,
        e.description,
        e.genre,
        e.ageRating,
        e.priceCents,
        e.coverUrl,
        e.videoKey,
        e.durationSeconds,
        e.status,
        e.views,
        e.createdAt,
        e.createdAt,
      );
    }
    for (const [userId, channelId] of FOLLOWS) {
      insertFollow.run(userId, channelId, "2026-11-05T12:00:00.000Z");
    }
    for (const p of PURCHASES) {
      const ep = EPISODES.find((e) => e.id === p.episodeId);
      if (!ep) continue;
      const split = calculateSplit(ep.priceCents);
      insertPurchase.run(
        `pur_${p.episodeId}_${p.userId}`,
        p.userId,
        p.episodeId,
        split.grossCents,
        split.feeCents,
        split.netCents,
        `seed_${p.episodeId}`,
        p.createdAt,
        p.createdAt,
      );
      insertLibrary.run(p.userId, p.episodeId, p.createdAt);
    }
    for (const item of LIBRARY) insertLibrary.run(item.userId, item.episodeId, item.createdAt);
    const insertProgress = db.prepare(
      "INSERT OR IGNORE INTO watch_progress (user_id, episode_id, position_seconds, duration_seconds, completed, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (const item of WATCH_PROGRESS) {
      const ep = EPISODES.find((e) => e.id === item.episodeId);
      if (!ep) continue;
      const normalized = normalizeProgress(ep.durationSeconds * item.fraction, ep.durationSeconds);
      insertProgress.run(
        item.userId,
        item.episodeId,
        normalized.positionSeconds,
        normalized.durationSeconds,
        normalized.completed ? 1 : 0,
        item.updatedAt,
      );
    }
    // 14 days of demo views and watch time so creator analytics have real shape on first load.
    const insertDaily = db.prepare(
      "INSERT OR REPLACE INTO episode_daily_views (episode_id, day, views, watch_seconds) VALUES (?, ?, ?, ?)",
    );
    for (const e of EPISODES) {
      const rows = demoDailyRows(
        { id: e.id, views: e.views, durationSeconds: e.durationSeconds, status: e.status },
        DEMO_SEED_TODAY,
      );
      for (const row of rows) insertDaily.run(e.id, row.day, row.views, row.watchSeconds);
    }
    // One open demo report so the owner can try the admin take-down flow immediately.
    db.prepare(
      "INSERT INTO reports (id, episode_id, reporter_email, reason, details, status, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?)",
    ).run(
      "rep_demo_er3",
      "ep_er_3",
      "fan@sakuga.test",
      "Graphic violence",
      "Demo report: please check that the age rating and violence level are right for this episode.",
      "2026-12-18T09:30:00.000Z",
    );
  });

  tx();
}

export const DEMO_EPISODE_VIDEOS = Array.from(new Set(EPISODES.map((e) => e.videoKey)));
export const DEMO_SHOW_ART = SHOWS.map((s) => ({ slug: s.slug, coverUrl: s.coverUrl, accent: s.accent, accent2: s.accent2 }));
