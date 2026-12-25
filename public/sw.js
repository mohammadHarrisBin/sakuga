/* Sakuga service worker: offline shell + safe runtime caching. */
const VERSION = "sakuga-v1";
const PRECACHE = `${VERSION}-precache`;
const RUNTIME = `${VERSION}-runtime`;
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

/** Public pages only. Private pages (library, studio, admin, checkout) are never cached. */
function isPublicPage(pathname) {
  if (pathname === "/" || pathname === "/browse" || pathname === "/creators") return true;
  if (pathname === "/about" || pathname === "/takedown" || pathname === "/login" || pathname === "/signup") return true;
  if (pathname === "/forgot-password" || pathname === "/reset-password") return true;
  return (
    pathname.startsWith("/shows/") ||
    pathname.startsWith("/watch/") ||
    pathname.startsWith("/c/")
  );
}

function isStaticAsset(pathname) {
  if (pathname.startsWith("/_next/static/")) return true;
  if (pathname.startsWith("/icons/") || pathname.startsWith("/demo/art/") || pathname.startsWith("/demo/covers/")) {
    return true;
  }
  if (/\.(?:css|js|woff2?|png|svg|ico|webmanifest)$/.test(pathname)) return true;
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PRECACHE);
      await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache API responses, range requests, or demo videos.
  if (url.pathname.startsWith("/api/")) return;
  if (request.headers.has("range")) return;
  if (url.pathname.startsWith("/demo/videos/")) return;

  const isNavigation =
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").includes("text/html");

  if (isNavigation) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok && isPublicPage(url.pathname) && !response.redirected) {
            const copy = response.clone();
            const cache = await caches.open(RUNTIME);
            await cache.put(request, copy);
          }
          return response;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offline = await caches.match(OFFLINE_URL);
          return offline || new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const copy = response.clone();
            const cache = await caches.open(RUNTIME);
            await cache.put(request, copy);
          }
          return response;
        } catch {
          return cached || new Response("", { status: 504 });
        }
      })(),
    );
  }
});
