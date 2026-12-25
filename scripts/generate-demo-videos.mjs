// Builds short 720p demo clips from the original Sakuga cover art.
// Needs dev dependencies: sharp (SVG -> PNG) and ffmpeg-static.
// Run: npm run generate:demo-videos
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const ROOT = process.cwd();
const ART_DIR = path.join(ROOT, "public", "demo", "art");
const OUT_DIR = path.join(ROOT, "public", "demo", "videos");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "sakuga-video-"));
fs.mkdirSync(OUT_DIR, { recursive: true });

const CLIPS = [
  { key: "crimson-static-1", seconds: 9, zoom: 1.14 },
  { key: "crimson-static-2", seconds: 11, zoom: 1.16 },
  { key: "crimson-static-3", seconds: 8, zoom: 1.13 },
  { key: "ember-requiem-1", seconds: 10, zoom: 1.14 },
  { key: "ember-requiem-2", seconds: 12, zoom: 1.16 },
  { key: "ember-requiem-3", seconds: 9, zoom: 1.13 },
  { key: "neon-reverie-1", seconds: 10, zoom: 1.14 },
  { key: "neon-reverie-2", seconds: 11, zoom: 1.16 },
  { key: "neon-reverie-3", seconds: 8, zoom: 1.13 },
  { key: "heartbeat-alley-1", seconds: 9, zoom: 1.14 },
  { key: "heartbeat-alley-2", seconds: 10, zoom: 1.15 },
];

const FPS = 24;
const W = 960;
const H = 540;

for (const clip of CLIPS) {
  const showSlug = clip.key.replace(/-\d+$/, "");
  const frames = clip.seconds * FPS;
  const artPng = path.join(TMP, `${clip.key}.png`);
  const svgPath = path.join(ART_DIR, `${showSlug}.svg`);
  // Rasterize the hero art at a high resolution so zoompan stays sharp.
  await sharp(svgPath, { density: 144 }).resize(1920, 1200).png().toFile(artPng);

  const out = path.join(OUT_DIR, `${clip.key}.mp4`);
  const zoomExpr = `min(zoom+0.00055,${clip.zoom})`;
  const vf = [
    `scale=1920:1200:force_original_aspect_ratio=increase`,
    `crop=1920:1200`,
    `zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)+sin(on/70)*28':y='ih/2-(ih/zoom/2)-cos(on/90)*18':d=${frames}:s=${W}x${H}:fps=${FPS}`,
    `format=yuv420p`,
    `fade=t=in:st=0:d=0.6`,
    `fade=t=out:st=${(clip.seconds - 0.7).toFixed(2)}:d=0.7`,
  ].join(",");

  execFileSync(
    ffmpegPath,
    [
      "-y",
      "-loop", "1",
      "-i", artPng,
      "-vf", vf,
      "-t", String(clip.seconds),
      "-r", String(FPS),
      "-c:v", "libx264",
      "-preset", "medium",
      "-crf", "27",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      "-an",
      out,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  console.log(`built ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log("Demo clips ready.");
