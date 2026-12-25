"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, UserPlus } from "lucide-react";

export default function FollowButton({
  channelId,
  initiallyFollowing,
  initialFollowers,
  loggedIn,
  nextPath,
}: {
  channelId: string;
  initiallyFollowing: boolean;
  initialFollowers: number;
  loggedIn: boolean;
  nextPath: string;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initiallyFollowing);
  const [followers, setFollowers] = useState(initialFollowers);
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
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channelId }),
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      const data = (await res.json()) as { following?: boolean; followers?: number; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update follow.");
      setFollowing(!!data.following);
      setFollowers(typeof data.followers === "number" ? data.followers : followers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update follow.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={following}
          className={`btn ${following ? "btn-ghost" : "btn-light"}`}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : following ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          {following ? "Following" : "Follow"}
        </button>
        <span className="text-xs font-semibold text-white/55">
          <span className="text-white">{followers.toLocaleString("en-US")}</span>{" "}
          {followers === 1 ? "follower" : "followers"}
        </span>
      </div>
      {error && (
        <span role="alert" className="text-xs text-rose-300">
          {error}
        </span>
      )}
    </div>
  );
}
