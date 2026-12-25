export type PlayerAction = "toggle" | "back" | "forward" | "fullscreen" | "mute";

/** Map a KeyboardEvent.key to a player action. Returns null for keys we do not handle. */
export function resolvePlayerShortcut(key: string): PlayerAction | null {
  const normalized = key === "Spacebar" || key === "Space" ? " " : key;
  if (normalized === " ") return "toggle";
  if (normalized === "ArrowLeft") return "back";
  if (normalized === "ArrowRight") return "forward";
  const lower = normalized.toLowerCase();
  if (lower === "f") return "fullscreen";
  if (lower === "m") return "mute";
  return null;
}

/** Seek by delta seconds and stay inside 0..duration. */
export function seekTarget(currentSeconds: number, durationSeconds: number, deltaSeconds: number): number {
  const current = Number.isFinite(currentSeconds) && currentSeconds > 0 ? currentSeconds : 0;
  const duration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 0;
  const next = current + deltaSeconds;
  if (next <= 0) return 0;
  if (duration > 0 && next > duration) return duration;
  return next;
}
