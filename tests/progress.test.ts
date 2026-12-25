import { describe, expect, it } from "vitest";
import {
  COMPLETION_RATIO,
  MIN_RESUME_SECONDS,
  isContinueWatching,
  normalizeProgress,
  progressPercent,
  remainingSeconds,
  resumePosition,
} from "@/lib/progress";

describe("watch progress helpers", () => {
  it("clamps positions and calculates completion", () => {
    expect(normalizeProgress(-5, 100)).toEqual({ positionSeconds: 0, durationSeconds: 100, completed: false });
    expect(normalizeProgress(150, 100)).toEqual({ positionSeconds: 100, durationSeconds: 100, completed: true });
    expect(normalizeProgress(42.25, 100)).toEqual({ positionSeconds: 42.3, durationSeconds: 100, completed: false });
    expect(normalizeProgress(100, 100).completed).toBe(true);
    expect(normalizeProgress(100 * COMPLETION_RATIO, 100).completed).toBe(true);
    expect(normalizeProgress(100 * COMPLETION_RATIO - 0.1, 100).completed).toBe(false);
    expect(normalizeProgress(Number.NaN, 100)).toEqual({ positionSeconds: 0, durationSeconds: 100, completed: false });
    expect(normalizeProgress(5, 0)).toEqual({ positionSeconds: 5, durationSeconds: 0, completed: false });
  });

  it("only shows unfinished episodes that have really started", () => {
    expect(isContinueWatching(MIN_RESUME_SECONDS - 0.1, 60)).toBe(false);
    expect(isContinueWatching(MIN_RESUME_SECONDS, 60)).toBe(true);
    expect(isContinueWatching(53.9, 60)).toBe(true);
    expect(isContinueWatching(54, 60)).toBe(false);
    expect(isContinueWatching(60, 60)).toBe(false);
    expect(isContinueWatching(5, 0)).toBe(false);
    expect(isContinueWatching(Number.NaN, 60)).toBe(false);
    expect(isContinueWatching(4.6, 9)).toBe(true);
  });

  it("computes progress bar width and time left", () => {
    expect(progressPercent(0, 60)).toBe(0);
    expect(progressPercent(30, 60)).toBe(50);
    expect(progressPercent(60, 60)).toBe(100);
    expect(progressPercent(90, 60)).toBe(100);
    expect(progressPercent(-5, 60)).toBe(0);
    expect(progressPercent(10, 0)).toBe(0);
    expect(remainingSeconds(4.6, 11)).toBe(7);
    expect(remainingSeconds(11, 11)).toBe(0);
    expect(remainingSeconds(20, 11)).toBe(0);
    expect(remainingSeconds(Number.NaN, 11)).toBe(0);
  });

  it("resumes from a saved position only when it is useful", () => {
    expect(resumePosition(4.6, 11)).toBe(4.6);
    expect(resumePosition(1, 60)).toBe(0);
    expect(resumePosition(59, 60)).toBe(0);
    expect(resumePosition(11, 20)).toBe(11);
    expect(resumePosition(8.05, 9)).toBe(8);
    expect(resumePosition(10, 0)).toBe(0);
  });
});
