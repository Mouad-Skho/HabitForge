/**
 * Pure scheduling domain (MC-22). No DB, no Express — pure functions over Luxon.
 * Callers (services) load Habit + User.timezone and pass them in.
 *
 * Governing rules: docs/2_HABITFORGE_PROJECT_CONTEXT.md §3 (DST policy) + Editing Deadline.
 *  - C1 forward gap  : nonexistent local time -> shift forward by the gap, minutes preserved.
 *  - C2 backward     : duplicated local time  -> pick the FIRST occurrence only (no duplicates).
 *  - C4/C5 isolation : a DST shift affects only the affected occurrence; later ones revert.
 *  - C6 relative     : deadline shifts WITH the occurrence (preserves elapsed-time window).
 *  - C7 fixed local  : deadline keeps its original local time (no automatic DST extension).
 *  - D1 deadline     : editing window derived from scheduling output, never the device clock.
 *  - A2/A4 storage   : UTC instants; local wall-clock via the user's IANA timezone.
 */
import { HabitFrequency } from "@prisma/client";
import { DateTime } from "luxon";

/** Local wall-clock time of day (no date, no zone). */
export interface WallClock {
  hour: number; // 0..23
  minute: number; // 0..59
}

/** Everything the scheduler needs, already loaded from the DB. */
export interface ScheduleConfig {
  frequency: HabitFrequency; // DAILY | SELECTED_DAYS
  scheduledDays: number[]; // ISO weekdays 1..7 (Mon..Sun); [] when DAILY
  scheduledTime: WallClock; // the habit's configured local time
  timezone: string; // IANA id from users.timezone (e.g. "Africa/Casablanca")
}

/** A single resolved occurrence. */
export interface Occurrence {
  localDate: string; // YYYY-MM-DD (habit occurrence's local calendar date)
  wallClock: WallClock; // resolved HH:mm after DST handling (may differ from config on gap days)
  instantUtc: DateTime; // the UTC instant (UTC-flagged) to store/compare
  timezone: string; // IANA id this occurrence was resolved in
  isDstAdjusted: boolean; // true when C1/C2 changed the wall-clock / offset for this date
}

/**
 * How a check-in completion deadline is derived from an occurrence (C6 vs C7).
 * Kept as a pure abstraction so a `RELATIVE` policy can be introduced later
 * WITHOUT any schema change: the current editing window (next occurrence time)
 * is just the special case { kind: "FIXED_LOCAL", atTime: <next wall clock> }.
 */
export type DeadlinePolicy =
  | { kind: "FIXED_LOCAL"; atTime: WallClock } // C7: original local time, no DST extension
  | { kind: "RELATIVE"; offsetMinutes: number }; // C6: elapsed window measured from the occurrence

/** Parse a YYYY-MM-DD local date into numeric parts (zone-independent). */
function parseLocalDate(localDate: string): { year: number; month: number; day: number } {
  const [y, m, d] = localDate.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined || Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) {
    throw new Error(`Invalid local date: ${localDate}`);
  }
  return { year: y, month: m, day: d };
}

/** Fail fast if the timezone id is not a valid IANA zone (A4). */
function assertZone(zone: string): void {
  if (!DateTime.local().setZone(zone).isValid) throw new Error(`Invalid IANA timezone: ${zone}`);
}

/** Does the habit occur on this local calendar date? (frequency + scheduledDays) */
export function occursOn(config: ScheduleConfig, localDate: string): boolean {
  const { year, month, day } = parseLocalDate(localDate);
  const weekday = DateTime.fromObject({ year, month, day }, { zone: config.timezone }).weekday;
  if (config.frequency === HabitFrequency.DAILY) return true;
  return config.scheduledDays.includes(weekday);
}

/**
 * Resolve one local date to a concrete occurrence, applying DST rules:
 *  - build the local datetime (date + wallClock) in config.timezone,
 *  - if it falls in a forward gap  -> shift forward by the gap (minutes preserved) (C1),
 *  - if it is ambiguous (fall back) -> keep the first occurrence (C2),
 *  - return the UTC instant + the effective wall clock.
 * Throws if config.timezone is not a valid IANA zone.
 */
export function resolveOccurrence(config: ScheduleConfig, localDate: string): Occurrence {
  assertZone(config.timezone);
  const { year, month, day } = parseLocalDate(localDate);
  const dt = DateTime.fromObject(
    { year, month, day, hour: config.scheduledTime.hour, minute: config.scheduledTime.minute },
    { zone: config.timezone },
  );
  if (!dt.isValid) throw new Error(`Invalid local time for ${localDate}: ${dt.invalidReason ?? "unknown"}`);

  // C1 forward gap: Luxon shifts a nonexistent local time forward; detect via wall-clock drift.
  const gapShifted =
    dt.hour !== config.scheduledTime.hour || dt.minute !== config.scheduledTime.minute;

  // C2 backward ambiguity: at a fall-back the wall clock repeats. Luxon resolves it to the
  // LATER occurrence; we must keep the FIRST. If the same wall clock also exists one hour
  // earlier (same hour/minute, different offset) then that earlier instant is the first one.
  let chosen = dt;
  const oneHourEarlier = dt.minus({ hours: 1 });
  const ambiguous =
    oneHourEarlier.hour === dt.hour &&
    oneHourEarlier.minute === dt.minute &&
    oneHourEarlier.offset !== dt.offset;
  if (ambiguous) chosen = oneHourEarlier;

  return {
    localDate,
    wallClock: { hour: chosen.hour, minute: chosen.minute },
    instantUtc: chosen.toUTC(),
    timezone: config.timezone,
    isDstAdjusted: gapShifted || ambiguous,
  };
}

/**
 * All occurrences whose local date is in [fromLocalDate, toLocalDate] (inclusive).
 * Skips non-matching days; returns them ordered ascending by instantUtc.
 */
export function occurrencesInRange(
  config: ScheduleConfig,
  fromLocalDate: string,
  toLocalDate: string,
): Occurrence[] {
  assertZone(config.timezone);
  const start = DateTime.fromISO(fromLocalDate, { zone: config.timezone }).set({ hour: 12 });
  const end = DateTime.fromISO(toLocalDate, { zone: config.timezone }).set({ hour: 12 });
  if (!start.isValid || !end.isValid) throw new Error("Invalid range bounds");
  if (end < start) return [];

  const out: Occurrence[] = [];
  for (let cur = start; cur <= end; cur = cur.plus({ days: 1 })) {
    const key = cur.toISODate();
    if (key && occursOn(config, key)) out.push(resolveOccurrence(config, key));
  }
  return out.sort((a, b) => a.instantUtc.toMillis() - b.instantUtc.toMillis());
}

/**
 * The next occurrence strictly after a given instant. Returns null when the
 * search window (horizonDays) is exhausted.
 */
export function nextOccurrenceAfter(
  config: ScheduleConfig,
  afterInstantUtc: DateTime,
  horizonDays = 366,
): Occurrence | null {
  assertZone(config.timezone);
  let cursor = afterInstantUtc.setZone(config.timezone).set({ hour: 12, minute: 0, second: 0, millisecond: 0 });
  const afterMs = afterInstantUtc.toMillis();
  for (let i = 0; i <= horizonDays; i++) {
    const key = cursor.toISODate();
    if (key && occursOn(config, key)) {
      const occ = resolveOccurrence(config, key);
      if (occ.instantUtc.toMillis() > afterMs) return occ;
    }
    cursor = cursor.plus({ days: 1 });
  }
  return null;
}

/**
 * Compute the completion deadline for an occurrence under a policy (C6/C7).
 *  - FIXED_LOCAL: the given local time on the occurrence's date (no DST extension),
 *  - RELATIVE: occurrence.instantUtc + offsetMinutes (shifts with the occurrence).
 * Returns a UTC-flagged DateTime.
 */
export function computeDeadline(occurrence: Occurrence, policy: DeadlinePolicy): DateTime {
  if (policy.kind === "RELATIVE") {
    // C6: shifts WITH the occurrence, preserving the elapsed-time window.
    return occurrence.instantUtc.plus({ minutes: policy.offsetMinutes }).toUTC();
  }
  // C7: fixed local wall-clock on the occurrence's date; no DST extension.
  const { year, month, day } = parseLocalDate(occurrence.localDate);
  return DateTime.fromObject(
    { year, month, day, hour: policy.atTime.hour, minute: policy.atTime.minute },
    { zone: occurrence.timezone },
  ).toUTC();
}

/**
 * Check-in editing deadline (D1): the next occurrence's scheduled_time for the same habit,
 * expressed as { kind: "FIXED_LOCAL" } under the current rules. Purely derived from
 * scheduling output — no device clock (C8/D2). Returns null when no next occurrence exists.
 */
export function editingDeadlineUtc(
  config: ScheduleConfig,
  afterInstantUtc: DateTime,
  horizonDays = 366,
): DateTime | null {
  const next = nextOccurrenceAfter(config, afterInstantUtc, horizonDays);
  if (!next) return null;
  // D1: the next occurrence's scheduled_time (FIXED_LOCAL under current rules).
  return computeDeadline(next, { kind: "FIXED_LOCAL", atTime: next.wallClock });
}