import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { listCreators, listPublishedEpisodes, listPublishedShows } from "@/lib/episodes";

// Build this on every request so suspended creators and unpublished episodes stay out.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const toDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? now : date;
  };

  const staticEntries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/browse"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/creators"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const shows: MetadataRoute.Sitemap = listPublishedShows().map((show) => ({
    url: absoluteUrl(`/shows/${show.slug}`),
    lastModified: toDate(show.createdAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const channels: MetadataRoute.Sitemap = listCreators().map((channel) => ({
    url: absoluteUrl(`/c/${channel.slug}`),
    lastModified: toDate(channel.createdAt),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const episodes: MetadataRoute.Sitemap = listPublishedEpisodes().map((episode) => ({
    url: absoluteUrl(`/watch/${episode.id}`),
    lastModified: toDate(episode.updatedAt),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticEntries, ...shows, ...channels, ...episodes];
}
