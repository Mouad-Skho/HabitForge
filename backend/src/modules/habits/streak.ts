import { DateTime } from "luxon";
import type { CheckInStatus, HabitFrequency } from "@prisma/client";

const DONE: CheckInStatus[] = ["STARTER_COMPLETED", "FULL_COMPLETED"];
const MAX_DAYS = 3660;

function isScheduled(date: DateTime, frequency: HabitFrequency, days: number[]): boolean {
  if (frequency === "DAILY") return true;
  return days.includes(date.weekday);
}

export function computeStreaks(args: {
  checkIns: { checkInDate: Date; status: CheckInStatus }[];
  frequency: HabitFrequency;
  scheduledDays: number[];
  today: string;
}): { currentStreak: number; bestStreak: number } {
  const completed = new Set<string>();
  let earliest: string | null = null;

  for (const ci of args.checkIns) {
    const iso = DateTime.fromJSDate(ci.checkInDate, { zone: "utc" }).toISODate();
    if (!iso) continue;
    if (earliest === null || iso < earliest) earliest = iso;
    if (DONE.includes(ci.status)) completed.add(iso);
  }

  const today = DateTime.fromISO(args.today);

  let current = 0;
  let cursor = today;
  if (isScheduled(cursor, args.frequency, args.scheduledDays) && !completed.has(cursor.toISODate()!)) {
    cursor = cursor.minus({ days: 1 });
  }
  for (let i = 0; i < MAX_DAYS; i++) {
    if (isScheduled(cursor, args.frequency, args.scheduledDays)) {
      if (completed.has(cursor.toISODate()!)) current += 1;
      else break;
    }
    cursor = cursor.minus({ days: 1 });
  }

  let best = 0;
  if (earliest) {
    let run = 0;
    let day = DateTime.fromISO(earliest);
    for (let i = 0; i <= MAX_DAYS && day <= today; i++) {
      if (isScheduled(day, args.frequency, args.scheduledDays)) {
        if (completed.has(day.toISODate()!)) {
          run += 1;
          if (run > best) best = run;
        } else {
          run = 0;
        }
      }
      day = day.plus({ days: 1 });
    }
  }
  if (current > best) best = current;

  return { currentStreak: current, bestStreak: best };
}
