import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

const root = process.cwd();
const read = (...parts: string[]) => fs.readFileSync(path.join(root, ...parts), "utf8");

describe("offline page and installable manifest", () => {
  it("ships a clear, script-free offline page with a way back", () => {
    const html = read("public", "offline.html");
    expect(html).toContain('id="offline-heading"');
    expect(html).toContain("You are offline");
    expect(html).toContain('href="/browse"');
    expect(html).toContain('href="/"');
    expect(html).toContain('rel="manifest"');
    expect(html).toContain('name="viewport"');
    expect(html).toContain('id="main-content"');
    expect(html).not.toMatch(/<script/i);
  });

  it("service worker precaches the offline page and falls back to it when navigation fails", () => {
    const sw = read("public", "sw.js");
    expect(sw).toContain('const OFFLINE_URL = "/offline.html"');
    expect(sw).toContain("PRECACHE_URLS");
    expect(sw).toContain("cache.addAll");
    expect(sw).toContain("self.skipWaiting()");
    expect(sw).toContain("self.clients.claim()");
    expect(sw).toMatch(/caches\.match\(OFFLINE_URL\)/);
    // Private and dynamic requests must stay out of the cache.
    expect(sw).toContain('url.pathname.startsWith("/api/")');
    expect(sw).toContain('request.headers.has("range")');
    expect(sw).toContain('url.pathname.startsWith("/demo/videos/")');
    expect(sw).toMatch(/pathname === "\/library"|startsWith\("\/shows\/"\)/);
    // Only an explicit allow-list of public pages is cached.
    expect(sw).not.toMatch(/pathname\.startsWith\("\/studio/);
    expect(sw).not.toMatch(/pathname\.startsWith\("\/admin/);
    expect(sw).not.toMatch(/pathname\.startsWith\("\/library/);
  });

  it("registers the worker from the root layout only in production", () => {
    const layout = read("src", "app", "layout.tsx");
    expect(layout).toContain("ServiceWorkerRegister");
    expect(layout).toContain('manifest: "/manifest.webmanifest"');
    expect(layout).toContain("appleWebApp");
    const register = read("src", "components", "ServiceWorkerRegister.tsx");
    expect(register).toContain('navigator.serviceWorker.register("/sw.js")');
    expect(register).toMatch(/NODE_ENV !== "production"/);
    const config = read("next.config.ts");
    expect(config).toContain("\"worker-src 'self'\"");
  });

  it("manifest is standalone and has the icons a phone needs", () => {
    const m = manifest();
    expect(m.name).toMatch(/Sakuga/);
    expect(m.short_name).toBe("Sakuga");
    expect(m.id).toBe("/");
    expect(m.start_url).toBe("/");
    expect(m.scope).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.background_color).toBe("#07040d");
    expect(m.theme_color).toBe("#07040d");
    const icons = m.icons ?? [];
    expect(icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(icons.some((icon) => icon.sizes === "512x512")).toBe(true);
    expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      expect(fs.existsSync(path.join(root, "public", String(icon.src).replace(/^\//, "")))).toBe(true);
    }
    expect(fs.existsSync(path.join(root, "public", "sw.js"))).toBe(true);
    expect(fs.existsSync(path.join(root, "public", "offline.html"))).toBe(true);
  });
});
