import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dbPath = path.join(os.tmpdir(), `sakuga-sitemap-${process.pid}-${Date.now()}.db`);
process.env.DATABASE_PATH = dbPath;
const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

describe("sitemap and robots", () => {
  let sitemap: typeof import("@/app/sitemap").default;
  let robots: typeof import("@/app/robots").default;
  let admin: typeof import("@/lib/admin");

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://sakuga.example.com";
    sitemap = (await import("@/app/sitemap")).default;
    robots = (await import("@/app/robots")).default;
    admin = await import("@/lib/admin");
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
    if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
  });

  it("robots.txt allows public pages and points to the sitemap", () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    expect(result.sitemap).toBe("https://sakuga.example.com/sitemap.xml");
    expect(result.host).toBe("https://sakuga.example.com");
    const disallow = rules.flatMap((rule) => (Array.isArray(rule.disallow) ? rule.disallow : rule.disallow ? [rule.disallow] : []));
    for (const privatePath of ["/admin", "/studio", "/library", "/checkout", "/api/", "/login", "/signup"]) {
      expect(disallow).toContain(privatePath);
    }
    expect(rules.some((rule) => rule.allow === "/")).toBe(true);
  });

  it("sitemap lists only public, published pages and excludes drafts and private areas", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain("https://sakuga.example.com/");
    expect(urls).toContain("https://sakuga.example.com/browse");
    expect(urls).toContain("https://sakuga.example.com/creators");
    expect(urls).toContain("https://sakuga.example.com/about");
    expect(urls).toContain("https://sakuga.example.com/contact");
    expect(urls).toContain("https://sakuga.example.com/shows/crimson-static");
    expect(urls).toContain("https://sakuga.example.com/c/studio-vex");
    expect(urls).toContain("https://sakuga.example.com/watch/ep_cs_1");
    expect(urls).toContain("https://sakuga.example.com/watch/ep_nr_4");

    // Drafts and private routes never appear.
    expect(urls).not.toContain("https://sakuga.example.com/watch/ep_cs_4");
    expect(urls).not.toContain("https://sakuga.example.com/watch/ep_er_4");
    for (const url of urls) {
      const pathname = new URL(url).pathname;
      expect(
        pathname === "/" ||
          pathname === "/browse" ||
          pathname === "/creators" ||
          pathname === "/about" ||
          pathname === "/contact" ||
          pathname.startsWith("/shows/") ||
          pathname.startsWith("/c/") ||
          pathname.startsWith("/watch/"),
      ).toBe(true);
    }
    for (const privatePrefix of ["/admin", "/studio", "/library", "/checkout", "/api/"]) {
      expect(urls.some((url) => new URL(url).pathname.startsWith(privatePrefix))).toBe(false);
    }
    // Every URL is unique.
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("sitemap drops a suspended creator's pages and adds them back after unsuspend", () => {
    expect(admin.setUserSuspension("user_admin", "user_aria", true).ok).toBe(true);
    try {
      const suspendedUrls = sitemap().map((entry) => entry.url);
      expect(suspendedUrls.some((url) => url.includes("/shows/crimson-static"))).toBe(false);
      expect(suspendedUrls.some((url) => url.includes("/c/studio-vex"))).toBe(false);
      expect(suspendedUrls.some((url) => url.includes("/watch/ep_cs_"))).toBe(false);
      expect(suspendedUrls.some((url) => url.includes("/watch/ep_er_1"))).toBe(true);
      expect(suspendedUrls.some((url) => url.includes("/shows/ember-requiem"))).toBe(true);
    } finally {
      expect(admin.setUserSuspension("user_admin", "user_aria", false).ok).toBe(true);
    }

    const restoredUrls = sitemap().map((entry) => entry.url);
    expect(restoredUrls).toContain("https://sakuga.example.com/shows/crimson-static");
    expect(restoredUrls).toContain("https://sakuga.example.com/c/studio-vex");
    expect(restoredUrls).toContain("https://sakuga.example.com/watch/ep_cs_1");
  });
});
