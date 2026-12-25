"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Clock,
  Image as ImageIcon,
  Loader2,
  Save,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { AGE_RATINGS, GENRES, MAX_EPISODE_SECONDS } from "@/lib/site";
import { calculateSplit, centsToDollarInput, dollarsToCents, formatUsd } from "@/lib/pricing";
import { formatDuration } from "@/lib/duration";

export type EpisodeFormInitial = {
  id: string;
  title: string;
  description: string;
  genre: string;
  ageRating: string;
  priceCents: number;
  showId: string;
  coverUrl: string;
  status: string;
  durationSeconds: number;
  videoProvider: string;
};

type ShowOption = { id: string; title: string };

type VideoInfo = { name: string; size: number; duration: number | null; error: string };

function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let finished = false;
    const done = (value: number | null) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve(value);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const d = video.duration;
      done(Number.isFinite(d) && d > 0 ? d : null);
    };
    video.onerror = () => done(null);
    window.setTimeout(() => done(null), 8000);
    video.src = url;
  });
}

export default function EpisodeForm({
  mode,
  shows,
  initial,
  maxUploadMb,
}: {
  mode: "create" | "edit";
  shows: ShowOption[];
  initial?: EpisodeFormInitial;
  maxUploadMb: number;
}) {
  const router = useRouter();
  const [pricing, setPricing] = useState<"free" | "paid">(initial && initial.priceCents > 0 ? "paid" : "free");
  const [price, setPrice] = useState(initial && initial.priceCents > 0 ? centsToDollarInput(initial.priceCents) : "");
  const [showId, setShowId] = useState(initial?.showId ?? shows[0]?.id ?? "__new");
  const [status, setStatus] = useState<"published" | "draft">("published");
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>(initial?.coverUrl ?? "");
  const [coverError, setCoverError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const priceCents = pricing === "paid" ? dollarsToCents(price) : 0;
  const split = priceCents ? calculateSplit(priceCents) : null;

  async function onVideoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      setVideoInfo(null);
      return;
    }
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (!["mp4", "m4v", "mov", "webm"].includes(ext)) {
      setVideoInfo({ name: file.name, size: file.size, duration: null, error: "Upload an MP4, MOV, M4V, or WebM video." });
      input.value = "";
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setVideoInfo({
        name: file.name,
        size: file.size,
        duration: null,
        error: `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${maxUploadMb} MB.`,
      });
      input.value = "";
      return;
    }
    const duration = await readVideoDuration(file);
    if (duration !== null && duration > MAX_EPISODE_SECONDS + 0.5) {
      setVideoInfo({
        name: file.name,
        size: file.size,
        duration,
        error: `This video is ${formatDuration(Math.round(duration))} long. Episodes can be at most 25:00.`,
      });
      input.value = "";
      return;
    }
    setVideoInfo({ name: file.name, size: file.size, duration, error: "" });
    setError("");
  }

  function onCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    setCoverError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setCoverError("Cover must be a JPG, PNG, or WebP image.");
      input.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setCoverError("Cover image must be 8 MB or smaller.");
      input.value = "";
      return;
    }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setCoverPreview(url);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (pricing === "paid" && dollarsToCents(price) === null) {
      setError("Enter a paid price between $0.99 and $99.99 in USD.");
      return;
    }
    const form = e.currentTarget;
    const newShowTitle = String(new FormData(form).get("newShowTitle") ?? "").trim();
    if (showId === "__new" && newShowTitle.length < 2) {
      setError("Enter a title for the new show (at least 2 characters).");
      return;
    }
    if (mode === "create" && !videoInfo) {
      setError("Choose a video file to upload.");
      return;
    }
    if (videoInfo?.error) {
      setError(videoInfo.error);
      return;
    }
    if (mode === "create" && !coverPreview) {
      setError("Add a cover image (JPG, PNG, or WebP, up to 8 MB).");
      return;
    }

    const fd = new FormData(form);
    setSubmitting(true);
    setProgress(0);

    const xhr = new XMLHttpRequest();
    xhr.open(mode === "create" ? "POST" : "PUT", mode === "create" ? "/api/studio/episodes" : `/api/studio/episodes/${initial?.id}`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
    };
    xhr.onload = () => {
      let data: { ok?: boolean; error?: string } | null = null;
      try {
        data = JSON.parse(xhr.responseText) as { ok?: boolean; error?: string };
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.ok) {
        setProgress(100);
        router.push("/studio/episodes?saved=1");
        router.refresh();
        return;
      }
      const fallback =
        xhr.status === 413
          ? `Upload failed: the file is larger than the server allows. The configured limit is ${maxUploadMb} MB.`
          : `Upload failed (${xhr.status}). Try again.`;
      setError(data?.error || fallback);
      setSubmitting(false);
      setProgress(0);
    };
    xhr.onerror = () => {
      setError("Upload failed. Check your connection and try again.");
      setSubmitting(false);
      setProgress(0);
    };
    xhr.send(fd);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow mb-1">Step 1</p>
              <h2 className="text-lg font-extrabold tracking-tight text-white">Episode details</h2>
            </div>
            <div>
              <label htmlFor="title" className="label">
                Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                minLength={2}
                maxLength={120}
                defaultValue={initial?.title ?? ""}
                className="field"
                placeholder="The Static Awakens"
              />
            </div>
            <div>
              <label htmlFor="description" className="label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                required
                minLength={10}
                maxLength={4000}
                defaultValue={initial?.description ?? ""}
                className="field min-h-28 resize-y"
                placeholder="What happens in this episode? Keep it spoiler-light."
              />
              <p className="hint">Shown on the watch page. At least 10 characters, up to 4,000.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="genre" className="label">
                  Genre
                </label>
                <select id="genre" name="genre" required defaultValue={initial?.genre ?? GENRES[0]} className="field">
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ageRating" className="label">
                  Age rating
                </label>
                <select id="ageRating" name="ageRating" required defaultValue={initial?.ageRating ?? "all"} className="field">
                  {AGE_RATINGS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} — {r.hint}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow mb-1">Step 2</p>
              <h2 className="text-lg font-extrabold tracking-tight text-white">Show</h2>
              <p className="mt-1 text-sm text-white/45">Episodes live inside a show on your channel. Pick one, or start a new show.</p>
            </div>
            <div>
              <label htmlFor="showId" className="label">
                Show
              </label>
              <select id="showId" name="showId" required value={showId} onChange={(e) => setShowId(e.target.value)} className="field">
                {shows.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
                <option value="__new">+ Create a new show</option>
              </select>
            </div>
            {showId === "__new" && (
              <div className="space-y-4 rounded-2xl border border-fuchsia-300/20 bg-fuchsia-500/[0.06] p-4">
                <div>
                  <label htmlFor="newShowTitle" className="label">
                    New show title
                  </label>
                  <input
                    id="newShowTitle"
                    name="newShowTitle"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    className="field"
                    placeholder="e.g. Moonlit Ramen Club"
                  />
                </div>
                <div>
                  <label htmlFor="newShowSynopsis" className="label">
                    Short synopsis (optional)
                  </label>
                  <textarea
                    id="newShowSynopsis"
                    name="newShowSynopsis"
                    maxLength={800}
                    className="field min-h-20 resize-y"
                    placeholder="One or two lines about the show."
                  />
                  <p className="hint">If left blank, we use the first part of this episode&apos;s description.</p>
                </div>
              </div>
            )}
          </section>

          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow mb-1">Step 3</p>
              <h2 className="text-lg font-extrabold tracking-tight text-white">Video &amp; cover</h2>
            </div>

            <div>
              <label htmlFor="video" className="label">
                Video file {mode === "edit" ? "(optional — leave blank to keep the current video)" : ""}
              </label>
              <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-fuchsia-200">
                    <Clapperboard className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <input
                      id="video"
                      name="video"
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.m4v,.mov,.webm"
                      onChange={onVideoChange}
                      aria-describedby="video-hint"
                      className="block w-full text-sm text-white/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-white/20"
                    />
                    <p id="video-hint" className="hint">
                      MP4, MOV, M4V, or WebM. Maximum length 25:00 (1,500 seconds). Up to {maxUploadMb} MB. We read the
                      duration on your device and check it again on the server.
                    </p>
                  </div>
                </div>
                {mode === "edit" && initial && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-white/45">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Current video: {formatDuration(initial.durationSeconds)} ·{" "}
                    {initial.videoProvider === "demo" ? "demo sample clip" : initial.videoProvider === "bunny" ? "Bunny Stream" : "local storage"}
                  </p>
                )}
                {videoInfo && (
                  <div
                    className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                      videoInfo.error
                        ? "border-rose-400/30 bg-rose-500/10 text-rose-100"
                        : "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-100"
                    }`}
                    role={videoInfo.error ? "alert" : "status"}
                  >
                    {videoInfo.error ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      <strong className="font-extrabold">{videoInfo.name}</strong> · {(videoInfo.size / 1024 / 1024).toFixed(2)} MB
                      {videoInfo.error
                        ? ` — ${videoInfo.error}`
                        : videoInfo.duration !== null
                          ? ` · ${formatDuration(Math.round(videoInfo.duration))} — within the 25:00 limit.`
                          : " · Duration will be checked on upload."}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="cover" className="label">
                Cover image {mode === "edit" ? "(optional — leave blank to keep the current cover)" : ""}
              </label>
              <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                <div>
                  <input
                    id="cover"
                    name="cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onCoverChange}
                    aria-describedby="cover-hint"
                    className="block w-full text-sm text-white/60 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-white/20"
                  />
                  <p id="cover-hint" className="hint">
                    JPG, PNG, or WebP, up to 8 MB. Use a 16:9 image for best results (1280×720 or larger).
                  </p>
                  {coverError && (
                    <p role="alert" className="mt-2 text-xs text-rose-300">
                      {coverError}
                    </p>
                  )}
                </div>
                <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black/30">
                  {coverPreview ? (
                    <img src={coverPreview} alt="Cover preview" width={640} height={360} decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-white/30">
                      <ImageIcon className="h-6 w-6" aria-hidden="true" />
                      <span className="text-[11px] font-semibold">Cover preview</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow mb-1">Access</p>
              <h2 className="text-lg font-extrabold tracking-tight text-white">Free or paid</h2>
            </div>
            <fieldset>
              <legend className="sr-only">Pricing</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className="cursor-pointer">
                  <input
                    type="radio"
                    name="pricing"
                    value="free"
                    checked={pricing === "free"}
                    onChange={() => setPricing("free")}
                    className="peer sr-only"
                  />
                  <span className="block rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 transition peer-checked:border-emerald-300/50 peer-checked:bg-emerald-400/10 peer-focus-visible:ring-2 peer-focus-visible:ring-fuchsia-400">
                    <span className="block text-sm font-extrabold text-white">Free</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-white/45">Anyone can watch. No ads at launch.</span>
                  </span>
                </label>
                <label className="cursor-pointer">
                  <input
                    type="radio"
                    name="pricing"
                    value="paid"
                    checked={pricing === "paid"}
                    onChange={() => setPricing("paid")}
                    className="peer sr-only"
                  />
                  <span className="block rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 transition peer-checked:border-fuchsia-300/60 peer-checked:bg-fuchsia-500/10 peer-focus-visible:ring-2 peer-focus-visible:ring-fuchsia-400">
                    <span className="block text-sm font-extrabold text-white">Paid</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-white/45">Fans buy once. You keep 88%.</span>
                  </span>
                </label>
              </div>
            </fieldset>

            {pricing === "paid" && (
              <div>
                <label htmlFor="price" className="label">
                  Price in USD
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-white/40" aria-hidden="true">
                    $
                  </span>
                  <input
                    id="price"
                    name="price"
                    type="text"
                    inputMode="decimal"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="field pl-8 tabular-nums"
                    placeholder="2.99"
                    aria-describedby="price-hint"
                  />
                </div>
                <p id="price-hint" className="hint">
                  Between $0.99 and $99.99. One-time purchase; buyers keep access.
                </p>
                <div className="mt-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-xs text-white/60">
                  {split ? (
                    <div className="space-y-1.5">
                      <p className="flex justify-between"><span>Buyer pays</span><span className="font-bold text-white">{formatUsd(split.grossCents)}</span></p>
                      <p className="flex justify-between"><span>Sakuga fee (12%)</span><span>−{formatUsd(split.feeCents)}</span></p>
                      <p className="flex justify-between border-t border-white/10 pt-1.5 text-emerald-200"><span>You earn per sale</span><span className="font-extrabold">{formatUsd(split.netCents)}</span></p>
                    </div>
                  ) : (
                    <p>Enter a valid price to see your 88% share.</p>
                  )}
                </div>
              </div>
            )}
          </section>

          {mode === "create" && (
            <section className="card space-y-4 p-5 sm:p-6">
              <div>
                <p className="eyebrow mb-1">Visibility</p>
                <h2 className="text-lg font-extrabold tracking-tight text-white">Publish</h2>
              </div>
              <fieldset className="space-y-2.5">
                <legend className="sr-only">Episode status</legend>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 transition has-[:checked]:border-fuchsia-300/50 has-[:checked]:bg-fuchsia-500/10">
                  <input type="radio" name="status" value="published" checked={status === "published"} onChange={() => setStatus("published")} className="mt-0.5 accent-fuchsia-500" />
                  <span>
                    <span className="block text-sm font-extrabold text-white">Publish now</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-white/45">Live on Browse, your channel, and the homepage right after upload.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 transition has-[:checked]:border-fuchsia-300/50 has-[:checked]:bg-fuchsia-500/10">
                  <input type="radio" name="status" value="draft" checked={status === "draft"} onChange={() => setStatus("draft")} className="mt-0.5 accent-fuchsia-500" />
                  <span>
                    <span className="block text-sm font-extrabold text-white">Save as draft</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-white/45">Only you can see it. Publish from your episode list when ready.</span>
                  </span>
                </label>
              </fieldset>
            </section>
          )}

          {mode === "edit" && initial?.status === "published" && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-xs leading-relaxed text-white/50">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              This episode is published. Saving updates it in place. Use Unpublish in your episode list to hide it.
            </div>
          )}

          <div className="card space-y-3 p-5 sm:p-6">
            {submitting && (
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-white/60">
                  <span>{progress < 100 ? "Uploading…" : "Finishing…"}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                  <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-[width] duration-200" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : mode === "create" ? <Upload className="h-4 w-4" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              {submitting ? "Uploading…" : mode === "create" ? (status === "published" ? "Upload & publish" : "Upload as draft") : "Save changes"}
            </button>
            <Link href="/studio/episodes" className="btn btn-ghost w-full">
              Cancel
            </Link>
            <p className="flex items-start gap-2 pt-1 text-[11px] leading-relaxed text-white/35">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              By uploading, you confirm that you own this episode or have permission from the rights holder, as stated in the{" "}
              <Link href="/creator-agreement" className="underline underline-offset-2 hover:text-white/60">Creator Agreement</Link>.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
