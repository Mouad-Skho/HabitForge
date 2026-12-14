/**
 * Pure streak domain (MC-26, C5.4). No DB, no Express — pure functions over preloaded data.
 * Callers (services) load the habit schedule, its check-ins and pauses, then pass them in.
 *
 * Governing rules: docs/2_HABITFORGE_PROJECT_CONTEXT.md §6.
 *  - STARTER_COMPLETED keeps the streak, FULL_COMPLETED keeps it and counts (rules 1-3);
 *  - only scheduled days are eligible; SCHEDULED_OFF and paused days are EXCLUDED (rules 4,6,7);
 *  - MISSED/SKIPPED on a scheduled day break the streak (rule 5);
 *  - the first scheduled day after a resume is a GRACE day (a MISSED there preserves the streak);
 *  - a scheduled day with no check-in becomes an implicit MISSED once its editing window closes (MC-24);
 *  - restore starts a fresh streak via `sinceLocalDate` = max(createdAt, streakResetOn).
 * Streaks are computed here only — never by the AI service (ctx §2.30).
 */
import type { CheckInStatus } from "@prisma/client";
import type { DateTime } from "luxon";
import {
  occurrencesInRange,
  editingDeadlineUtc,
  type ScheduleConfig,
} from "../scheduling/occurrence.js";

/** A check-in row, already loaded (mirrors `check_ins`). */
export interface CheckInRecord {
  localDate: string; // YYYY-MM-DD in the habit's timezone
  status: CheckInStatus;
}

/** A pause row, already loaded (mirrors `habit_pauses`). `resumedAt: null` = open pause. */
export interface PauseRecord {
  pausedAt: DateTime; // UTC
  resumedAt: DateTime | null; // UTC
}

/** Carried-over cache values, supplied when history precedes `sinceLocalDate` (e.g. restore). */
export interface StreakBaseline {
  bestStreak?: number;
  totalCheckIns?: number;
}

export interface StreakInput {
  schedule: ScheduleConfig;
  checkIns: CheckInRecord[];
  pauses: PauseRecord[];
  sinceLocalDate: string; // start bound = max(createdAt, streakResetOn), as a local date
  nowUtc: DateTime; // deterministic reference instant
  baseline?: StreakBaseline | undefined; // preserved best/total from before `sinceLocalDate`
}

export type DayOutcome = "SUCCESS" | "BREAK" | "EXCLUDED" | "GRACE";

/** Per-day trace: lets tests assert the *reason* for each day, not only the totals. */
export interface StreakDay {
  localDate: string;
  outcome: DayOutcome;
}

export interface StreakResult {
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  days: StreakDay[];
}

const DONE: CheckInStatus[] = ["STARTER_COMPLETED", "FULL_COMPLETED"];

function withinPause(instantMs: number, pauses: PauseRecord[]): boolean {
  return pauses.some((p) => {
    const start = p.pausedAt.toMillis();
    const end = p.resumedAt ? p.resumedAt.toMillis() : Number.POSITIVE_INFINITY;
    return instantMs >= start && instantMs < end;
  });
}

export function calculateStreak(input: StreakInput): StreakResult {
  const { schedule, checkIns, pauses, sinceLocalDate, nowUtc, baseline } = input;
  const toLocalDate = nowUtc.setZone(schedule.timezone).toISODate();
  if (!toLocalDate) throw new Error("Invalid `now` instant for streak calculation");

  const occurrences = occurrencesInRange(schedule, sinceLocalDate, toLocalDate);
  const statusByDate = new Map(checkIns.map((c) => [c.localDate, c.status]));

  // The first scheduled occurrence strictly after each resume is that cycle's GRACE day.
  const grace = new Set<string>();
  for (const p of pauses) {
    if (!p.resumedAt) continue;
    const resumeMs = p.resumedAt.toMillis();
    const first = occurrences.find((o) => o.instantUtc.toMillis() > resumeMs);
    if (first) grace.add(first.localDate);
  }

  const days: StreakDay[] = [];
  let run = 0;
  let best = 0;
  let total = 0;

  for (const occ of occurrences) {
    if (withinPause(occ.instantUtc.toMillis(), pauses)) {
      days.push({ localDate: occ.localDate, outcome: "EXCLUDED" });
      continue;
    }

    const status = statusByDate.get(occ.localDate);
    const isGrace = grace.has(occ.localDate);

    if (status && DONE.includes(status)) {
      run++;
      total++;
      best = Math.max(best, run);
      days.push({ localDate: occ.localDate, outcome: "SUCCESS" });
      continue;
    }

    if (status === "SCHEDULED_OFF") {
      days.push({ localDate: occ.localDate, outcome: "EXCLUDED" });
      continue;
    }

    if (status === "MISSED" || status === "SKIPPED") {
      if (isGrace && status === "MISSED") {
        days.push({ localDate: occ.localDate, outcome: "GRACE" });
        continue;
      }
      run = 0;
      days.push({ localDate: occ.localDate, outcome: "BREAK" });
      continue;
    }

    // No check-in yet: only a break once the editing window has closed (else the day is still open).
    const deadline = editingDeadlineUtc(schedule, occ.instantUtc);
    if (!deadline || nowUtc.toMillis() < deadline.toMillis()) continue;

    if (isGrace) {
      days.push({ localDate: occ.localDate, outcome: "GRACE" });
      continue;
    }
    run = 0;
    days.push({ localDate: occ.localDate, outcome: "BREAK" });
  }

  return {
    currentStreak: run,
    bestStreak: Math.max(baseline?.bestStreak ?? 0, best),
    totalCheckIns: (baseline?.totalCheckIns ?? 0) + total,
    days,
  };
}
