export const SITE_NAME = "Sakuga";

/** Placeholder support address. Replace it before launch (see README.md and docs/DEPLOY.md). */
export const SUPPORT_EMAIL = "support@sakuga.example";

export const SITE_DESCRIPTION =
  "Sakuga is a legal streaming home for indie anime. Creators upload their own episodes, set their own price, and keep the lion's share of every sale.";

/** True when the deployment is a public demo. Shows the demo banner. Set DEMO_MODE=true. */
export function demoMode(): boolean {
  return (process.env.DEMO_MODE ?? "").trim().toLowerCase() === "true";
}

export const PLATFORM_FEE_RATE = 12;
export const MAX_EPISODE_SECONDS = 25 * 60;
export const MIN_PRICE_CENTS = 99;
export const MAX_PRICE_CENTS = 9999;

export const GENRES = [
  "Action",
  "Dark Fantasy",
  "Sci-Fi",
  "Romance",
  "Comedy",
  "Slice of Life",
  "Thriller",
  "Horror",
] as const;

export type Genre = (typeof GENRES)[number];

export const AGE_RATINGS = [
  { value: "all", label: "All ages", hint: "Everyone can watch." },
  { value: "13+", label: "13+", hint: "Teen audiences and up." },
  { value: "18+", label: "18+", hint: "Mature themes and violence." },
] as const;

export type AgeRating = (typeof AGE_RATINGS)[number]["value"];

export const AGE_RATING_VALUES = AGE_RATINGS.map((r) => r.value) as string[];

export function ageRatingLabel(value: string): string {
  return AGE_RATINGS.find((r) => r.value === value)?.label ?? value;
}

export const REPORT_REASONS = [
  "Copyright infringement",
  "Not the uploader's work",
  "Sexual content involving minors",
  "Hateful or harassing content",
  "Graphic violence",
  "Spam or misleading",
  "Other",
] as const;

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/creators", label: "Creators" },
  { href: "/browse", label: "Browse" },
  { href: "/about", label: "About" },
] as const;

export const LEGAL_LINKS = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/creator-agreement", label: "Creator Agreement" },
  { href: "/takedown", label: "Takedown requests" },
] as const;

export const DEMO_ACCOUNTS = [
  { role: "Fan", email: "fan@sakuga.test", password: "sakuga-demo" },
  { role: "Creator", email: "creator@sakuga.test", password: "sakuga-demo" },
  { role: "Owner / admin", email: "admin@sakuga.test", password: "sakuga-admin" },
] as const;
