import type { NextConfig } from "next";

// Server Actions check that the browser's Origin matches the host Next.js sees.
// Behind a reverse proxy or preview tunnel those can differ, so allow hosts from
// NEXT_PUBLIC_SITE_URL and a comma-separated ALLOWED_ORIGINS list.
function allowedActionOrigins(): string[] {
  const hosts = new Set<string>(["localhost:3000", "127.0.0.1:3000"]);
  for (const candidate of [(process.env.NEXT_PUBLIC_SITE_URL ?? "").trim(), (process.env.RENDER_EXTERNAL_URL ?? "").trim()]) {
    if (!candidate) continue;
    try {
      hosts.add(new URL(candidate).host);
    } catch {
      // Ignore malformed URLs; auth will fail loudly elsewhere instead.
    }
  }
  for (const raw of (process.env.ALLOWED_ORIGINS ?? "").split(",")) {
    const entry = raw.trim();
    if (!entry) continue;
    try {
      hosts.add(entry.includes("://") ? new URL(entry).host : entry);
    } catch {
      hosts.add(entry);
    }
  }
  return [...hosts];
}

const isProduction = process.env.NODE_ENV === "production";

// No frame-ancestors / X-Frame-Options here so the site can be embedded in preview panels and iframes.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "frame-src 'self' https://iframe.mediadelivery.net https://*.mediadelivery.net https://checkout.stripe.com https://js.stripe.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  ...(isProduction ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["better-sqlite3"],
  // Video uploads go through a route handler (not a server action), so the
  // body limit only applies to small server-action forms. Set this high so
  // action payloads for poster frames never hit the default 1 MB cap.
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
      allowedOrigins: allowedActionOrigins(),
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
