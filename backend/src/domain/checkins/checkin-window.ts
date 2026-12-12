/**
 * Pure check-in editing-window domain (MC-24). No DB, no Express — pure functions.
 * Consumes scheduling output (occurrence.ts) + a "now" instant passed by the service.
 *
 * Governing rules: docs/2_HABITFORGE_PROJECT_CONTEXT.md "Check-in Editing Deadline".
 *  - E3: editable until the next occurrence's scheduled_time.
 *  - E4: computed from scheduled_time + timezone, never the device clock.
 *  - E5: after the deadline -> not editable (Admin Override handled elsewhere).
 */
import { DateTime } from "luxon";
import { nextOccurrenceAfter, computeDeadline, type ScheduleConfig } from "../scheduling/occurrence.js";

/**
 * The deadline for editing a check-in dated `checkInLocalDate` (E3), as a UTC instant.
 * It is the `scheduled_time` of the next occurrence strictly AFTER the check-in's local day
 * (i.e. searched from the start of the following local day). Derived from scheduling output
 * only — no device clock (E4). Returns null when there is no subsequent occurrence.
 */
export function checkInEditDeadlineUtc(
  config: ScheduleConfig,
  checkInLocalDate: string,
): DateTime | null {
  // Start of the day AFTER the check-in's local date, in the habit's timezone.
  const dayAfterStart = DateTime.fromISO(checkInLocalDate, { zone: config.timezone })
    .plus({ days: 1 })
    .startOf("day");
  if (!dayAfterStart.isValid) throw new Error(`Invalid check-in date: ${checkInLocalDate}`);

  const next = nextOccurrenceAfter(config, dayAfterStart, 366);
  if (!next) return null;
  // Under current rules the deadline is the next occurrence's scheduled_time (FIXED_LOCAL).
  return computeDeadline(next, { kind: "FIXED_LOCAL", atTime: next.wallClock });
}

/**
 * Is the check-in for `checkInLocalDate` still editable at `nowUtc`? (E3/E4/E5)
 * Editable while `nowUtc` is strictly before the deadline. When there is no subsequent
 * occurrence (no deadline), the check-in remains editable.
 */
export function isCheckInEditable(
  config: ScheduleConfig,
  checkInLocalDate: string,
  nowUtc: DateTime,
): boolean {
  const deadline = checkInEditDeadlineUtc(config, checkInLocalDate);
  if (!deadline) return true;
  return nowUtc.toUTC().toMillis() < deadline.toMillis();
}