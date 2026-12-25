import type { Metadata } from "next";
import { SITE_NAME } from "./site";

const DEFAULT_SITE_URL = "http://localhost:3000";
export const DEFAULT_OG_IMAGE = "/api/og/site";

/** Public site origin without a trailing slash. Set NEXT_PUBLIC_SITE_URL in production. */
export function siteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  // Render sets RENDER_EXTERNAL_URL on every web service at runtime.
  const raw = configured || (process.env.RENDER_EXTERNAL_URL ?? "").trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).origin + new URL(raw).pathname.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Turn a relative path into an absolute URL for canonical links, sharing and metadata. */
export function absoluteUrl(pathname = "/"): string {
  if (/^https?:\/\//i.test(pathname)) return pathname;
  const base = siteUrl();
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${path}`;
}

/** ISO 8601 duration for schema.org, for example PT9S or PT1H2M3S. */
export function isoDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  let out = "PT";
  if (hours > 0) out += `${hours}H`;
  if (minutes > 0) out += `${minutes}M`;
  if (rest > 0 || out === "PT") out += `${rest}S`;
  return out;
}

/** JSON for a script tag. Escape < so a value can never close the tag. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export type TvSeriesJsonLdInput = {
  name: string;
  description: string;
  path: string;
  image: string;
  genre: string;
  channelName: string;
  episodes: Array<{
    id: string;
    title: string;
    description: string;
    coverUrl: string;
    durationSeconds: number;
    createdAt: string;
  }>;
};

/** schema.org TVSeries with its published episodes, in release order. */
export function tvSeriesJsonLd(input: TvSeriesJsonLdInput): Record<string, unknown> {
  const url = absoluteUrl(input.path);
  return {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: input.name,
    description: input.description,
    url,
    image: absoluteUrl(input.image),
    genre: input.genre,
    numberOfEpisodes: input.episodes.length,
    creator: { "@type": "Organization", name: input.channelName },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    episode: input.episodes.map((episode, index) => ({
      "@type": "TVEpisode",
      episodeNumber: index + 1,
      name: episode.title,
      description: episode.description,
      url: absoluteUrl(`/watch/${episode.id}`),
      image: absoluteUrl(episode.coverUrl),
      duration: isoDuration(episode.durationSeconds),
      datePublished: episode.createdAt,
    })),
  };
}

export type VideoObjectJsonLdInput = {
  name: string;
  description: string;
  path: string;
  thumbnail: string;
  uploadDate: string;
  durationSeconds: number;
  isFamilyFriendly?: boolean;
};

/** schema.org VideoObject for a public, published episode page. */
export function videoObjectJsonLd(input: VideoObjectJsonLdInput): Record<string, unknown> {
  const url = absoluteUrl(input.path);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: input.name,
    description: input.description,
    url,
    mainEntityOfPage: url,
    thumbnailUrl: [absoluteUrl(input.thumbnail)],
    uploadDate: input.uploadDate,
    duration: isoDuration(input.durationSeconds),
    ...(input.isFamilyFriendly === undefined ? {} : { isFamilyFriendly: input.isFamilyFriendly }),
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: absoluteUrl("/"),
      logo: { "@type": "ImageObject", url: absoluteUrl("/icons/icon-512.png") },
    },
  };
}

export type SocialMetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article" | "video.episode" | "profile";
  noIndex?: boolean;
};

/** Shared title, description, canonical, Open Graph and Twitter card fields. */
export function pageMetadata(input: SocialMetadataInput): Metadata {
  const image = input.image ?? DEFAULT_OG_IMAGE;
  const url = absoluteUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    robots: input.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: SITE_NAME,
      type: input.type ?? "website",
      images: [{ url: image, width: 1200, height: 630, alt: input.imageAlt ?? input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [image],
    },
  };
}
