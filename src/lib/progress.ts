export const MIN_RESUME_SECONDS = 2;
export const COMPLETION_RATIO = 0.9;

export type NormalizedProgress = {
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
};

function roundTenths(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Clamp raw player progress to a valid range and decide whether the episode is finished. */
export function normalizeProgress(positionSeconds: number, durationSeconds: number): NormalizedProgress {
  const duration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 0;
  const rawPosition = Number.isFinite(positionSeconds) && positionSeconds > 0 ? positionSeconds : 0;
  const position = duration > 0 ? Math.min(rawPosition, duration) : rawPosition;
  return {
    positionSeconds: roundTenths(position),
    durationSeconds: roundTenths(duration),
    completed: duration > 0 && position >= duration * COMPLETION_RATIO,
  };
}

/** True when a saved position should appear in the Continue watching row. */
export function isContinueWatching(positionSeconds: number, durationSeconds: number): boolean {
  if (!Number.isFinite(positionSeconds) || !Number.isFinite(durationSeconds)) return false;
  if (durationSeconds <= 0) return false;
  if (positionSeconds < MIN_RESUME_SECONDS) return false;
  return positionSeconds < durationSeconds * COMPLETION_RATIO;
}

/** Width of the progress bar on a resume card, 0–100. */
export function progressPercent(positionSeconds: number, durationSeconds: number): number {
  if (!Number.isFinite(positionSeconds) || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
  const pct = (positionSeconds / durationSeconds) * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

/** Whole seconds left in the episode, never negative. */
export function remainingSeconds(positionSeconds: number, durationSeconds: number): number {
  if (!Number.isFinite(positionSeconds) || !Number.isFinite(durationSeconds)) return 0;
  return Math.max(0, Math.ceil(durationSeconds - positionSeconds));
}

/** Where the player should start for a returning fan. Finished or barely-started videos start at 0. */
export function resumePosition(positionSeconds: number, durationSeconds: number): number {
  if (!isContinueWatching(positionSeconds, durationSeconds)) return 0;
  return roundTenths(Math.max(0, Math.min(positionSeconds, durationSeconds - 1)));
}
