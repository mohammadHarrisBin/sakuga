import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { coverContentType, coverFilePath } from "@/lib/covers";
import { formatDuration } from "@/lib/duration";
import { getEpisodeById, getShowBySlug } from "@/lib/episodes";
import { priceLabel } from "@/lib/pricing";
import { ageRatingLabel } from "@/lib/site";
import { compactNumber, excerpt } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string[] }> };

type OgCard = {
  kicker: string;
  title: string;
  description: string;
  meta: string[];
  accent: string;
  accent2: string;
  coverUrl: string;
  brushTitle?: boolean;
};

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 700 | 800; style: "normal" };

const MIME_BY_EXT: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><rect x="0" y="0" width="64" height="64" rx="18" fill="url(#g)"/><circle cx="48" cy="14" r="5" fill="#fb7185" stroke="#07040d" stroke-width="2.5"/><path d="M25 19 L45 32 L25 45 Z" fill="#ffffff" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/></svg>`;
const LOGO_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(LOGO_SVG).toString("base64")}`;

let cachedFonts: OgFont[] | null = null;

function readFont(rel: string): ArrayBuffer | null {
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), "node_modules", rel));
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

function ogFonts(): OgFont[] {
  if (cachedFonts) return cachedFonts;
  const defs: Array<{ name: string; rel: string; weight: 400 | 700 | 800 }> = [
    { name: "Permanent Marker", rel: "@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff", weight: 400 },
    { name: "Manrope", rel: "@fontsource/manrope/files/manrope-latin-700-normal.woff", weight: 700 },
    { name: "Manrope", rel: "@fontsource/manrope/files/manrope-latin-800-normal.woff", weight: 800 },
  ];
  cachedFonts = defs.flatMap((font) => {
    const data = readFont(font.rel);
    return data ? [{ name: font.name, data, weight: font.weight, style: "normal" as const }] : [];
  });
  return cachedFonts;
}

/** Read the cover from local disk or a remote URL and inline it so Satori needs no network fetch. */
async function coverDataUri(coverUrl: string): Promise<string | null> {
  try {
    if (coverUrl.startsWith("/api/covers/")) {
      const name = coverUrl.split("/").pop() ?? "";
      const file = coverFilePath(name);
      if (!file) return null;
      const data = await fsp.readFile(file);
      return `data:${coverContentType(name)};base64,${data.toString("base64")}`;
    }
    if (coverUrl.startsWith("/")) {
      const publicRoot = path.join(process.cwd(), "public");
      const file = path.resolve(publicRoot, `.${coverUrl}`);
      if (!file.startsWith(publicRoot + path.sep)) return null;
      const data = await fsp.readFile(file);
      const ext = file.toLowerCase().split(".").pop() ?? "";
      const mime = MIME_BY_EXT[ext];
      if (!mime) return null;
      return `data:${mime};base64,${data.toString("base64")}`;
    }
    if (/^https:\/\//i.test(coverUrl)) {
      const response = await fetch(coverUrl);
      if (!response.ok) return null;
      const mime = (response.headers.get("content-type") ?? "image/jpeg").split(";")[0];
      const data = Buffer.from(await response.arrayBuffer());
      return `data:${mime};base64,${data.toString("base64")}`;
    }
  } catch {
    return null;
  }
  return null;
}

function renderCard(card: OgCard, cover: string | null) {
  const brush = !!card.brushTitle;
  const titleSize = card.title.length <= 13 ? 92 : card.title.length <= 24 ? 72 : 56;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: "#07040d",
        color: "#ffffff",
        fontFamily: "Manrope",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "-200px",
          top: "-240px",
          width: "760px",
          height: "760px",
          borderRadius: "9999px",
          background: `radial-gradient(circle, ${card.accent}88 0%, rgba(7,4,13,0) 68%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: "-180px",
          bottom: "-240px",
          width: "760px",
          height: "760px",
          borderRadius: "9999px",
          background: `radial-gradient(circle, ${card.accent2}77 0%, rgba(7,4,13,0) 68%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          bottom: "0",
          background: "linear-gradient(120deg, rgba(7,4,13,0.25) 0%, rgba(7,4,13,0.55) 55%, rgba(7,4,13,0.92) 100%)",
        }}
      />
      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          padding: "54px 62px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
            width: "600px",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <img src={LOGO_DATA_URI} width={52} height={52} alt="" />
            <span style={{ fontFamily: "Permanent Marker", fontSize: "32px", letterSpacing: "0.02em" }}>SAKUGA</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex" }}>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "#f5d0fe",
                  border: "1px solid rgba(255,255,255,0.18)",
                  borderRadius: "999px",
                  padding: "8px 18px",
                  backgroundColor: "rgba(0,0,0,0.3)",
                }}
              >
                {card.kicker}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: brush ? "Permanent Marker" : "Manrope",
                fontWeight: brush ? 400 : 800,
                fontSize: `${brush ? titleSize : Math.min(titleSize, 64)}px`,
                lineHeight: brush ? 0.98 : 1.04,
                letterSpacing: brush ? "0em" : "-0.03em",
                textTransform: brush ? "uppercase" : "none",
                maxWidth: "600px",
              }}
            >
              {card.title}
            </div>
            <div style={{ display: "flex", fontSize: "24px", lineHeight: 1.4, color: "rgba(255,255,255,0.68)", maxWidth: "560px" }}>
              {card.description}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {card.meta.map((item) => (
              <span
                key={item}
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.8)",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  borderRadius: "999px",
                  padding: "8px 16px",
                }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {cover && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "468px", flexShrink: 0 }}>
            <img
              src={cover}
              width={452}
              height={254}
              alt=""
              style={{
                objectFit: "cover",
                borderRadius: "28px",
                border: "3px solid rgba(255,255,255,0.22)",
                boxShadow: "0 38px 80px rgba(0,0,0,0.65)",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export async function GET(_request: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const [kind, id] = slug;
  let card: OgCard | null = null;

  if (kind === "site") {
    card = {
      kicker: "Sakuga · Original series",
      title: "Indie anime, legally streamed.",
      description: "Original shows from independent creators. Buy once, keep forever, and 88% goes to the creators.",
      meta: ["No ads at launch", "88% to creators", "4 original shows"],
      accent: "#8b5cf6",
      accent2: "#ec4899",
      coverUrl: "/demo/art/crimson-static.svg",
      brushTitle: false,
    };
  } else if (kind === "show" && id) {
    const show = getShowBySlug(id);
    if (show) {
      card = {
        kicker: `Sakuga original · ${show.genre}`,
        title: show.title,
        description: excerpt(show.synopsis, 140) || `Watch ${show.title} on Sakuga.`,
        meta: [`${show.episodeCount} ${show.episodeCount === 1 ? "episode" : "episodes"}`, show.channelName, `${compactNumber(show.totalViews)} views`],
        accent: show.accent,
        accent2: show.accent2,
        coverUrl: show.coverUrl,
        brushTitle: true,
      };
    }
  } else if (kind === "episode" && id) {
    const episode = getEpisodeById(id);
    if (episode && episode.status !== "deleted" && !episode.ownerSuspendedAt) {
      card = {
        kicker: `Sakuga original · ${episode.showTitle}`,
        title: episode.title,
        description: excerpt(episode.description, 130) || `Watch ${episode.title} on Sakuga.`,
        meta: [
          priceLabel(episode.priceCents),
          episode.ageRating === "all" ? "All ages" : ageRatingLabel(episode.ageRating),
          formatDuration(episode.durationSeconds),
        ],
        accent: episode.accent,
        accent2: episode.accent2,
        coverUrl: episode.coverUrl,
        brushTitle: true,
      };
    }
  }

  if (!card) return new Response("Not found", { status: 404 });
  const cover = await coverDataUri(card.coverUrl);
  const fonts = ogFonts();
  if (fonts.length === 0) return new Response("Open Graph fonts are missing.", { status: 500 });

  const response = new ImageResponse(renderCard(card, cover), {
    width: 1200,
    height: 630,
    fonts,
  });
  response.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  return response;
}
