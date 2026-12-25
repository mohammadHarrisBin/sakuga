"use client";

import { useCallback, useEffect, useRef, type SyntheticEvent } from "react";
import { MonitorPlay } from "lucide-react";
import type { EpisodeRecord } from "@/lib/episodes";
import { contentTypeForKey } from "@/lib/media";
import { resolvePlayerShortcut, seekTarget } from "@/lib/player-shortcuts";

export default function VideoPlayer({
  episode,
  initialPosition = 0,
  loggedIn = false,
  bunnyUrl = null,
}: {
  episode: EpisodeRecord;
  initialPosition?: number;
  loggedIn?: boolean;
  bunnyUrl?: string | null;
}) {
  if (episode.videoProvider === "bunny") return <BunnyPlayer episode={episode} url={bunnyUrl} />;
  return <LocalVideoPlayer episode={episode} initialPosition={initialPosition} loggedIn={loggedIn} />;
}

function BunnyPlayer({ episode, url }: { episode: EpisodeRecord; url: string | null }) {
  if (!url) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black p-6 text-center text-sm text-white/60">
        <MonitorPlay className="h-7 w-7 text-white/35" aria-hidden="true" />
        This episode is hosted on Bunny Stream, but the library ID is not configured.
      </div>
    );
  }
  return (
    <iframe
      src={url}
      title={`Video player for ${episode.title}`}
      loading="lazy"
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className="h-full w-full border-0"
    />
  );
}

function LocalVideoPlayer({
  episode,
  initialPosition,
  loggedIn,
}: {
  episode: EpisodeRecord;
  initialPosition: number;
  loggedIn: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastSentRef = useRef(initialPosition);
  const latestRef = useRef({ position: initialPosition, duration: episode.durationSeconds });
  const resumeAppliedRef = useRef(false);
  const viewSentRef = useRef(false);
  const watchAccumRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  const saveProgress = useCallback(
    (force = false) => {
      if (!loggedIn) return;
      const video = videoRef.current;
      if (!video) return;
      const liveDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : episode.durationSeconds;
      const livePosition = video.ended ? liveDuration : video.currentTime;
      const duration = Number.isFinite(liveDuration) && liveDuration > 0 ? liveDuration : latestRef.current.duration;
      const position = Number.isFinite(livePosition) ? livePosition : latestRef.current.position;
      if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position) || position <= 0) return;
      if (!force && Math.abs(position - lastSentRef.current) < 2.5) return;
      lastSentRef.current = position;
      latestRef.current = { position, duration };
      try {
        void fetch("/api/progress", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ episodeId: episode.id, positionSeconds: position, durationSeconds: duration }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Never interrupt playback if the save request cannot start.
      }
    },
    [episode.id, episode.durationSeconds, loggedIn],
  );

  // Watch time is sent in small active-playback batches so the creator's minutes stay honest.
  const flushWatchTime = useCallback(
    (force = false) => {
      const video = videoRef.current;
      if (!video) return;
      const accumulated = watchAccumRef.current;
      if (accumulated < (force ? 1 : 10)) return;
      watchAccumRef.current = 0;
      try {
        void fetch(`/api/episodes/${episode.id}/watch-time`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ seconds: Math.round(accumulated) }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Analytics must never interrupt playback.
      }
    },
    [episode.id],
  );

  useEffect(() => {
    lastSentRef.current = initialPosition;
    latestRef.current = { position: initialPosition, duration: episode.durationSeconds };
    resumeAppliedRef.current = false;
    viewSentRef.current = false;
    watchAccumRef.current = 0;
    lastTickRef.current = null;
  }, [episode.id, episode.durationSeconds, initialPosition]);

  // Save progress and watch time on tab hide, page close, and when leaving the watch page.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        lastTickRef.current = null;
        saveProgress(true);
        flushWatchTime(true);
      }
    };
    const onPageHide = () => {
      lastTickRef.current = null;
      saveProgress(true);
      flushWatchTime(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      lastTickRef.current = null;
      saveProgress(true);
      flushWatchTime(true);
    };
  }, [saveProgress, flushWatchTime]);

  /** Count one view the first time playback starts for this player. */
  function onPlay() {
    lastTickRef.current = performance.now();
    if (viewSentRef.current) return;
    viewSentRef.current = true;
    try {
      void fetch(`/api/episodes/${episode.id}/view`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }).catch(() => {});
    } catch {
      // A failed analytics call must never block the video.
    }
  }

  function onTimeUpdate(event: SyntheticEvent<HTMLVideoElement>) {
    const video = event.currentTarget;
    latestRef.current = {
      position: video.currentTime,
      duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : episode.durationSeconds,
    };
    const now = performance.now();
    if (!video.paused && !video.ended && document.visibilityState === "visible") {
      if (lastTickRef.current !== null) {
        const delta = (now - lastTickRef.current) / 1000;
        if (delta > 0 && delta <= 2) watchAccumRef.current += delta;
      }
      lastTickRef.current = now;
      flushWatchTime(false);
    } else {
      lastTickRef.current = null;
    }
    saveProgress(false);
  }

  function onPauseOrEnd() {
    lastTickRef.current = null;
    saveProgress(true);
    flushWatchTime(true);
  }

  // Watch-page keyboard shortcuts: Space play/pause, arrows seek 5s, F fullscreen, M mute.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, textarea, select, button, a, [contenteditable='true'], [role='textbox']")) return;
      const action = resolvePlayerShortcut(event.key);
      if (!action) return;
      const video = videoRef.current;
      if (!video) return;
      event.preventDefault();

      if (action === "toggle") {
        if (video.paused || video.ended) void video.play().catch(() => {});
        else video.pause();
      } else if (action === "back") {
        video.currentTime = seekTarget(video.currentTime, video.duration, -5);
      } else if (action === "forward") {
        video.currentTime = seekTarget(video.currentTime, video.duration, 5);
      } else if (action === "mute") {
        video.muted = !video.muted;
      } else if (action === "fullscreen") {
        const wrapper = wrapRef.current;
        if (!wrapper) return;
        if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
        else void wrapper.requestFullscreen?.().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function onLoadedMetadata() {
    const video = videoRef.current;
    if (!video || resumeAppliedRef.current) return;
    resumeAppliedRef.current = true;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : episode.durationSeconds;
    latestRef.current = { position: video.currentTime, duration };
    if (initialPosition >= 2 && initialPosition < duration - 1) {
      try {
        video.currentTime = Math.min(initialPosition, Math.max(0, duration - 1));
      } catch {
        // Seeking before the buffer is ready should never block the player.
      }
    }
  }

  const type = episode.videoProvider === "demo" ? "video/mp4" : contentTypeForKey(episode.videoKey);

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      aria-keyshortcuts="Space ArrowLeft ArrowRight F M"
      aria-label="Video player. Shortcuts: Space play or pause, Left and Right seek 5 seconds, F fullscreen, M mute."
      className="h-full w-full bg-black outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fuchsia-300/70"
    >
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={episode.coverUrl}
        aria-label={`Video player for ${episode.title}`}
        className="h-full w-full bg-black"
        onLoadedMetadata={onLoadedMetadata}
        onPlay={onPlay}
        onTimeUpdate={onTimeUpdate}
        onPause={onPauseOrEnd}
        onEnded={onPauseOrEnd}
      >
        <source src={`/api/episodes/${episode.id}/stream`} type={type} />
        Your browser does not support video playback. Try a current version of Chrome, Firefox, or Safari.
      </video>
    </div>
  );
}
