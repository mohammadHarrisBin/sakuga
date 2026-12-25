"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";

export default function LibraryButton({
  episodeId,
  initiallySaved,
  loggedIn,
  nextPath,
  size = "md",
}: {
  episodeId: string;
  initiallySaved: boolean;
  loggedIn: boolean;
  nextPath: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ episodeId }),
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      const data = (await res.json()) as { saved?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update your library.");
      setSaved(!!data.saved);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your library.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={saved}
        className={`btn ${saved ? "btn-ghost" : "btn-primary"} ${size === "sm" ? "btn-sm" : ""}`}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : saved ? (
          <BookmarkCheck className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        )}
        {saved ? "In your library" : "Add to library"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-rose-300">
          {error}
        </span>
      )}
    </div>
  );
}
