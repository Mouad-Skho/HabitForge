import { describe, expect, it } from "vitest";
import type { CheckInStatus } from "@prisma/client";
import { computeStreaks } from "./streak.js";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function ci(iso: string, status: CheckInStatus = "FULL_COMPLETED") {
  return { checkInDate: day(iso), status };
}

describe("computeStreaks (DAILY)", () => {
  it("counts consecutive completed days including today", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-12-05"), ci("2026-12-06"), ci("2026-12-07")],
      frequency: "DAILY",
      scheduledDays: [],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 3, bestStreak: 3 });
  });

  it("does not break the current streak when today is still pending", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-12-06")],
      frequency: "DAILY",
      scheduledDays: [],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 1, bestStreak: 1 });
  });

  it("keeps the best streak after a missed day resets the current one", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-12-01"), ci("2026-12-02"), ci("2026-12-03"), ci("2026-12-06")],
      frequency: "DAILY",
      scheduledDays: [],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 1, bestStreak: 3 });
  });

  it("counts STARTER_COMPLETED as done and SKIPPED as not done", () => {
    const r = computeStreaks({
      checkIns: [
        ci("2026-12-05", "STARTER_COMPLETED"),
        ci("2026-12-06", "SKIPPED"),
        ci("2026-12-07", "FULL_COMPLETED"),
      ],
      frequency: "DAILY",
      scheduledDays: [],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 1, bestStreak: 1 });
  });

  it("returns zeros when there are no check-ins", () => {
    const r = computeStreaks({
      checkIns: [],
      frequency: "DAILY",
      scheduledDays: [],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 0, bestStreak: 0 });
  });
});

describe("computeStreaks (SELECTED_DAYS)", () => {
  // 2026-12-07 is a Monday (weekday 1). Scheduled on Mon/Wed/Fri.
  it("skips non-scheduled days between completed scheduled days", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-11-30"), ci("2026-12-02"), ci("2026-12-04"), ci("2026-12-07")],
      frequency: "SELECTED_DAYS",
      scheduledDays: [1, 3, 5],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 4, bestStreak: 4 });
  });

  it("handles today scheduled but pending", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-12-02"), ci("2026-12-04")],
      frequency: "SELECTED_DAYS",
      scheduledDays: [1, 3, 5],
      today: "2026-12-07",
    });
    expect(r).toEqual({ currentStreak: 2, bestStreak: 2 });
  });

  it("handles today not scheduled", () => {
    const r = computeStreaks({
      checkIns: [ci("2026-11-30"), ci("2026-12-02"), ci("2026-12-04")],
      frequency: "SELECTED_DAYS",
      scheduledDays: [1, 3, 5],
      today: "2026-12-06", // Sunday, not scheduled
    });
    expect(r).toEqual({ currentStreak: 3, bestStreak: 3 });
  });
});
