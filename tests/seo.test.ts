import { afterEach, describe, expect, it } from "vitest";
import {
  absoluteUrl,
  isoDuration,
  pageMetadata,
  serializeJsonLd,
  siteUrl,
  tvSeriesJsonLd,
  videoObjectJsonLd,
} from "@/lib/seo";

const previous = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = previous;
});

describe("SEO helpers", () => {
  it("uses the configured public URL and strips trailing slashes", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com/";
    expect(siteUrl()).toBe("https://sakuga.example.com");
    expect(absoluteUrl("/watch/ep_1")).toBe("https://sakuga.example.com/watch/ep_1");
    expect(absoluteUrl("shows/demo")).toBe("https://sakuga.example.com/shows/demo");
    expect(absoluteUrl("https://other.example/x")).toBe("https://other.example/x");
  });

  it("falls back to localhost when unset or malformed", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(siteUrl()).toBe("http://localhost:3000");
    process.env.NEXT_PUBLIC_SITE_URL = "not a url";
    expect(siteUrl()).toBe("http://localhost:3000");
    expect(absoluteUrl("/")).toBe("http://localhost:3000/");
  });

  it("builds consistent Open Graph and Twitter metadata per page", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com";
    const metadata = pageMetadata({
      title: "The Static Awakens — Crimson Static",
      description: "A signal-runner hears a voice in the grid.",
      path: "/watch/ep_cs_1",
      image: "/api/og/episode/ep_cs_1",
      imageAlt: "The Static Awakens cover art",
      type: "video.episode",
    });
    expect(metadata.title).toBe("The Static Awakens — Crimson Static");
    expect(metadata.description).toBe("A signal-runner hears a voice in the grid.");
    expect(metadata.alternates).toEqual({ canonical: "https://sakuga.example.com/watch/ep_cs_1" });
    expect(metadata.openGraph).toMatchObject({
      title: "The Static Awakens — Crimson Static",
      description: "A signal-runner hears a voice in the grid.",
      url: "https://sakuga.example.com/watch/ep_cs_1",
      siteName: "Sakuga",
      type: "video.episode",
      images: [{ url: "/api/og/episode/ep_cs_1", width: 1200, height: 630, alt: "The Static Awakens cover art" }],
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "The Static Awakens — Crimson Static",
      images: ["/api/og/episode/ep_cs_1"],
    });
    expect(metadata.robots).toBeUndefined();
  });

  it("uses the site card by default and supports noIndex", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com";
    const metadata = pageMetadata({
      title: "Your library",
      description: "Saved episodes.",
      path: "/library",
      noIndex: true,
    });
    expect(metadata.openGraph).toMatchObject({ images: [{ url: "/api/og/site" }] });
    expect(metadata.twitter).toMatchObject({ images: ["/api/og/site"] });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("converts durations and JSON-LD safely", () => {
    expect(isoDuration(0)).toBe("PT0S");
    expect(isoDuration(9)).toBe("PT9S");
    expect(isoDuration(65)).toBe("PT1M5S");
    expect(isoDuration(3600)).toBe("PT1H");
    expect(isoDuration(3661)).toBe("PT1H1M1S");
    expect(isoDuration(-5)).toBe("PT0S");
    expect(serializeJsonLd({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
    expect(JSON.parse(serializeJsonLd({ ok: true }))).toEqual({ ok: true });
  });

  it("builds TVSeries JSON-LD with episodes in order", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com";
    const data = tvSeriesJsonLd({
      name: "Crimson Static",
      description: "A signal-runner hears a voice in the grid.",
      path: "/shows/crimson-static",
      image: "/demo/art/crimson-static.svg",
      genre: "Action",
      channelName: "Studio Vex",
      episodes: [
        { id: "ep_cs_1", title: "The Static Awakens", description: "Pilot.", coverUrl: "/demo/covers/crimson-static-1.svg", durationSeconds: 9, createdAt: "2026-11-01T10:00:00.000Z" },
        { id: "ep_cs_2", title: "Neon Cathedral", description: "Second.", coverUrl: "/demo/covers/crimson-static-2.svg", durationSeconds: 65, createdAt: "2026-11-08T10:00:00.000Z" },
      ],
    });
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("TVSeries");
    expect(data.name).toBe("Crimson Static");
    expect(data.url).toBe("https://sakuga.example.com/shows/crimson-static");
    expect(data.image).toBe("https://sakuga.example.com/demo/art/crimson-static.svg");
    expect(data.numberOfEpisodes).toBe(2);
    expect(data.creator).toEqual({ "@type": "Organization", name: "Studio Vex" });
    const episodes = data.episode as Array<Record<string, unknown>>;
    expect(episodes).toHaveLength(2);
    expect(episodes[0]).toMatchObject({
      "@type": "TVEpisode",
      episodeNumber: 1,
      name: "The Static Awakens",
      url: "https://sakuga.example.com/watch/ep_cs_1",
      image: "https://sakuga.example.com/demo/covers/crimson-static-1.svg",
      duration: "PT9S",
      datePublished: "2026-11-01T10:00:00.000Z",
    });
    expect(episodes[1]).toMatchObject({ episodeNumber: 2, duration: "PT1M5S" });
  });

  it("builds VideoObject JSON-LD with thumbnail, duration, and upload date", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com";
    const data = videoObjectJsonLd({
      name: "The Static Awakens",
      description: "Pilot episode.",
      path: "/watch/ep_cs_1",
      thumbnail: "/demo/covers/crimson-static-1.svg",
      uploadDate: "2026-11-01T10:00:00.000Z",
      durationSeconds: 9,
      isFamilyFriendly: true,
    });
    expect(data["@type"]).toBe("VideoObject");
    expect(data.name).toBe("The Static Awakens");
    expect(data.url).toBe("https://sakuga.example.com/watch/ep_cs_1");
    expect(data.thumbnailUrl).toEqual(["https://sakuga.example.com/demo/covers/crimson-static-1.svg"]);
    expect(data.uploadDate).toBe("2026-11-01T10:00:00.000Z");
    expect(data.duration).toBe("PT9S");
    expect(data.isFamilyFriendly).toBe(true);
    expect((data.publisher as Record<string, unknown>).name).toBe("Sakuga");
  });
});
