"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Pencil, Trash2 } from "lucide-react";

export default function EpisodeRowActions({
  episodeId,
  status,
  title,
}: {
  episodeId: string;
  status: "published" | "draft" | "removed" | "deleted";
  title: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
  const [busy, setBusy] = useState<"" | "toggle" | "delete">("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function togglePublish() {
    setBusy("toggle");
    setError("");
    try {
      const next = current === "published" ? "draft" : "published";
      const res = await fetch(`/api/studio/episodes/${episodeId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await res.json()) as { ok?: boolean; status?: "published" | "draft"; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update the episode.");
      setCurrent(data.status || next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the episode.");
    } finally {
      setBusy("");
    }
  }

  async function removeEpisode() {
    setBusy("delete");
    setError("");
    try {
      const res = await fetch(`/api/studio/episodes/${episodeId}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not delete the episode.");
      setConfirming(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the episode.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {current !== "removed" && (
          <>
            <Link href={`/studio/episodes/${episodeId}/edit`} className="btn btn-ghost btn-sm">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
            </Link>
            <button type="button" onClick={togglePublish} disabled={busy !== ""} className="btn btn-ghost btn-sm">
              {busy === "toggle" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : current === "published" ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {current === "published" ? "Unpublish" : "Publish"}
            </button>
          </>
        )}
        <button type="button" onClick={() => setConfirming(true)} disabled={busy !== ""} className="btn btn-danger btn-sm">
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {confirming && (
        <div className="mt-3 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-50/85">
          <p>
            Delete <strong className="font-bold text-white">“{title}”</strong>? It will disappear from Sakuga and its video
            file will be removed. Past sales stay in your earnings records.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={removeEpisode} disabled={busy === "delete"} className="btn btn-danger btn-sm">
              {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              Yes, delete episode
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={busy === "delete"} className="btn btn-ghost btn-sm">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
