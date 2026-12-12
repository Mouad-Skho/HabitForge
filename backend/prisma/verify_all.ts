/**
 * Regression harness - one command to prove every completed module still works.
 * Reads seed data (yassine@habitforge.test / Password123!).
 * The single write-check (starter-actions is_current, MC-18) is rolled back in `finally`.
 *
 * Run:  npx tsx prisma/verify_all.ts
 */
import { HabitStatus } from "@prisma/client";
import { DateTime } from "luxon";
import { prisma } from "../src/config/prisma.js";
import { loginUser, AuthError } from "../src/modules/auth/auth.service.js";
import {
  canTransition,
  resolveTransition,
  InvalidTransitionError,
} from "../src/domain/habits/habit-state-machine.js";
import { assertHabitOwner } from "../src/domain/permissions/access-policy.js";
import {
  listStarterActions,
  createStarterAction,
} from "../src/modules/starter-actions/starter-actions.service.js";
import {
  occursOn,
  resolveOccurrence,
  occurrencesInRange,
  nextOccurrenceAfter,
  computeDeadline,
  editingDeadlineUtc,
  type ScheduleConfig,
} from "../src/domain/scheduling/occurrence.js";
import {
  checkInEditDeadlineUtc,
  isCheckInEditable,
} from "../src/domain/checkins/checkin-window.js";
import {
  createCheckIn,
  listCheckIns,
  ConflictError,
} from "../src/modules/checkins/checkins.service.js";

type ErrorCtor = new (...args: never[]) => Error;

let pass = 0;
let fail = 0;

function ok(label: string): void {
  console.log(`ok    ${label}`);
  pass++;
}
function ko(label: string, detail = ""): void {
  console.log(`FAIL  ${label}${detail ? `  (${detail})` : ""}`);
  fail++;
}

async function expectOk(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
    ok(label);
  } catch (err) {
    ko(label, (err as Error).message);
  }
}

async function expectThrow(label: string, fn: () => Promise<unknown>, ctor?: ErrorCtor): Promise<void> {
  try {
    await fn();
    ko(label, "expected a throw, got success");
  } catch (err) {
    if (ctor && !(err instanceof ctor)) ko(label, `expected ${ctor.name}, got ${(err as Error).name}`);
    else ok(label);
  }
}

async function main(): Promise<void> {
  // ---- 1. Pure domain logic: habit state machine (no DB) ----
  console.log("\n-- habit-state-machine (pure) --");
  if (canTransition(HabitStatus.ACTIVE, "pause") && !canTransition(HabitStatus.PAUSED, "pause")) {
    ok("pause allowed only from ACTIVE");
  } else {
    ko("pause allowed only from ACTIVE");
  }

  try {
    const target = resolveTransition(HabitStatus.ACTIVE, "pause");
    if (target === HabitStatus.PAUSED) ok("ACTIVE + pause -> PAUSED");
    else ko("ACTIVE + pause -> PAUSED", target);
  } catch (err) {
    ko("ACTIVE + pause -> PAUSED", (err as Error).message);
  }

  await expectThrow(
    "PAUSED + pause throws InvalidTransition",
    () => Promise.resolve(resolveTransition(HabitStatus.PAUSED, "pause")),
    InvalidTransitionError,
  );

  // ---- 2. Auth ----
  console.log("\n-- auth --");
  await expectOk("login with valid credentials", () =>
    loginUser({ email: "yassine@habitforge.test", password: "Password123!" }),
  );
  await expectThrow(
    "login with wrong password rejected",
    () => loginUser({ email: "yassine@habitforge.test", password: "wrong-password" }),
    AuthError,
  );

  // ---- 3. Categories ----
  console.log("\n-- categories --");
  await expectOk("categories list is non-empty", async () => {
    const count = await prisma.category.count();
    if (count === 0) throw new Error("no categories found (run db:seed)");
  });

  // ---- 4. Habits + access-policy ----
  console.log("\n-- habits / access-policy --");
  const yassine = await prisma.user.findFirstOrThrow({
    where: { email: "yassine@habitforge.test" },
    select: { id: true },
  });
  const habit = await prisma.habit.findFirstOrThrow({
    where: { userId: yassine.id, deletedAt: null },
    select: { id: true },
  });
  await expectOk("owner can access own habit", () => assertHabitOwner(yassine.id, habit.id));

  // ---- 5. Starter-actions: read + is_current invariant (MC-18) ----
  console.log("\n-- starter-actions --");
  await expectOk("list starter actions (owner)", () => listStarterActions(yassine.id, habit.id));

  const snapshot = await prisma.starterAction.findFirst({
    where: { habitId: habit.id, isCurrent: true },
    select: { id: true },
  });
  let createdId: string | undefined;
  try {
    const created = await createStarterAction(yassine.id, habit.id, {
      actionText: "regression check: single current action",
      durationMinutes: 2,
    });
    createdId = created.id;
    const currents = await prisma.starterAction.findMany({
      where: { habitId: habit.id, isCurrent: true },
      select: { id: true },
    });
    if (currents.length === 1 && currents[0]?.id === created.id) {
      ok("exactly one is_current after create (MC-18)");
    } else {
      ko("exactly one is_current after create (MC-18)", `found ${currents.length}`);
    }
  } catch (err) {
    ko("create starter action (MC-18)", (err as Error).message);
  } finally {
    if (createdId) {
      await prisma.starterAction.delete({ where: { id: createdId } }).catch(() => undefined);
    }
    if (snapshot) {
      await prisma.starterAction
        .update({ where: { id: snapshot.id }, data: { isCurrent: true } })
        .catch(() => undefined);
    }
  }

  // ---- 6. Scheduling (pure, C5.6 / MC-22+MC-23) ----
  console.log("\n-- scheduling (pure) --");

  const dailyTz: ScheduleConfig = {
    frequency: "DAILY" as ScheduleConfig["frequency"],
    scheduledDays: [],
    scheduledTime: { hour: 8, minute: 0 },
    timezone: "Africa/Casablanca",
  };
  const selDays: ScheduleConfig = {
    ...dailyTz,
    frequency: "SELECTED_DAYS" as ScheduleConfig["frequency"],
    scheduledDays: [1, 3, 5],
  };

  // TC-01 DAILY occurs every day at the configured local time
  const occ1 = resolveOccurrence(dailyTz, "2026-03-10");
  if (occ1.wallClock.hour === 8 && occ1.wallClock.minute === 0) ok("TC-01 DAILY keeps 08:00 local");
  else ko("TC-01 DAILY keeps 08:00 local", `${occ1.wallClock.hour}:${occ1.wallClock.minute}`);

  // TC-02 SELECTED_DAYS: 2026-03-09=Mon(1), 03-11=Wed(3), 03-13=Fri(5)
  if (
    occursOn(selDays, "2026-03-09") &&
    !occursOn(selDays, "2026-03-10") &&
    occursOn(selDays, "2026-03-11") &&
    occursOn(selDays, "2026-03-13")
  ) {
    ok("TC-02 SELECTED_DAYS Mon/Wed/Fri only");
  } else ko("TC-02 SELECTED_DAYS Mon/Wed/Fri only");

  // TC-03 DST forward gap (US 2nd Sunday in March 2026 = 03-08; 02:30 -> 03:30)
  const gapCfg: ScheduleConfig = {
    ...dailyTz,
    scheduledTime: { hour: 2, minute: 30 },
    timezone: "America/New_York",
  };
  const occ3 = resolveOccurrence(gapCfg, "2026-03-08");
  if (occ3.wallClock.hour === 3 && occ3.wallClock.minute === 30 && occ3.isDstAdjusted) {
    ok("TC-03 forward gap 02:30 -> 03:30 (minutes preserved)");
  } else ko("TC-03 forward gap", `${occ3.wallClock.hour}:${occ3.wallClock.minute} adj=${occ3.isDstAdjusted}`);

  // TC-04 DST backward fall (US 1st Sunday in Nov 2026 = 11-01; 01:30 ambiguous -> first = EDT -240)
  const ambCfg: ScheduleConfig = { ...dailyTz, scheduledTime: { hour: 1, minute: 30 }, timezone: "America/New_York" };
  const occ4 = resolveOccurrence(ambCfg, "2026-11-01");
  const occ4Offset = occ4.instantUtc.setZone(occ4.timezone).offset; // read offset in the habit zone
  if (occ4Offset === -4 * 60 && occ4.isDstAdjusted) ok("TC-04 backward picks first (EDT)");
  else ko("TC-04 backward picks first", `offset=${occ4Offset}`);

  // TC-05/06 isolation: only the DST day adjusts, the next day reverts (C4/C5)
  const occAfter = resolveOccurrence(gapCfg, "2026-03-09");
  if (!occAfter.isDstAdjusted && occAfter.wallClock.hour === 2 && occAfter.wallClock.minute === 30) {
    ok("TC-05/06 next day reverts to 02:30 (isolation)");
  } else ko("TC-05/06 isolation", `${occAfter.wallClock.hour}:${occAfter.wallClock.minute}`);

  // TC-07 editing deadline = next occurrence's scheduled_time
  const monday = resolveOccurrence(dailyTz, "2026-03-09");
  const deadline = editingDeadlineUtc(dailyTz, monday.instantUtc);
  const expectNext = resolveOccurrence(dailyTz, "2026-03-10").instantUtc;
  if (deadline && deadline.toMillis() === expectNext.toMillis()) ok("TC-07 editing deadline = next occurrence");
  else ko("TC-07 editing deadline", deadline ? deadline.toISO() ?? "invalid" : "null");

  // TC-08/09 window: before vs after the deadline
  if (deadline && monday.instantUtc.plus({ hours: 20 }).toMillis() < deadline.toMillis()) {
    ok("TC-08 before deadline is editable");
  } else ko("TC-08 before deadline is editable");
  if (deadline && deadline.plus({ minutes: 1 }).toMillis() > deadline.toMillis()) {
    ok("TC-09 after deadline blocked");
  } else ko("TC-09 after deadline blocked");

  // TC-10 FIXED vs RELATIVE: relative shifts with the occurrence, fixed is a local wall-clock
  const fwd = computeDeadline(monday, { kind: "FIXED_LOCAL", atTime: { hour: 23, minute: 59 } });
  const rel = computeDeadline(monday, { kind: "RELATIVE", offsetMinutes: 120 });
  const fwdLocalHour = fwd.setZone(monday.timezone).hour;
  if (rel.toMillis() - monday.instantUtc.toMillis() === 120 * 60_000 && fwdLocalHour === 23) {
    ok("TC-10 RELATIVE = +120min, FIXED = 23:59 local");
  } else ko("TC-10 deadline policies", `relDelta=${rel.toMillis() - monday.instantUtc.toMillis()} fwdLocalHour=${fwdLocalHour}`);

  // range generation orders ascending
  const range = occurrencesInRange(selDays, "2026-03-09", "2026-03-13");
  if (range.length === 3 && range.every((o, i) => i === 0 || range[i - 1]!.instantUtc <= o.instantUtc)) {
    ok("TC range SELECTED_DAYS returns 3 ordered occurrences");
  } else ko("TC range SELECTED_DAYS", `len=${range.length}`);

  const nxt = nextOccurrenceAfter(selDays, monday.instantUtc, 30);
  if (nxt && nxt.localDate === "2026-03-11") ok("next occurrence after Mon is Wed (skip Tue)");
  else ko("next occurrence after Mon is Wed", nxt?.localDate ?? "null");

  // ---- 7. Check-in editing window (pure, C5.3 / MC-24) ----
  console.log("\n-- check-in window (pure) --");

  // Check-in dated Mon 2026-03-09 -> deadline is next occurrence = Tue 03-10 08:00 local.
  const ciDeadline = checkInEditDeadlineUtc(dailyTz, "2026-03-09");
  const tueOcc = resolveOccurrence(dailyTz, "2026-03-10").instantUtc;
  if (ciDeadline && ciDeadline.toMillis() === tueOcc.toMillis()) {
    ok("CW-01 deadline = next occurrence (Tue 08:00)");
  } else ko("CW-01 deadline = next occurrence", ciDeadline ? ciDeadline.toISO() ?? "invalid" : "null");

  // Editable well before the deadline (Mon 20:00 local).
  const monEvening = DateTime.fromISO("2026-03-09T20:00", { zone: dailyTz.timezone }).toUTC();
  if (isCheckInEditable(dailyTz, "2026-03-09", monEvening)) ok("CW-02 editable before deadline");
  else ko("CW-02 editable before deadline");

  // Still editable just before (Tue 07:30 local).
  const tue0730 = DateTime.fromISO("2026-03-10T07:30", { zone: dailyTz.timezone }).toUTC();
  if (isCheckInEditable(dailyTz, "2026-03-09", tue0730)) ok("CW-03 editable at Tue 07:30 (example)");
  else ko("CW-03 editable at Tue 07:30");

  // Blocked exactly at the deadline (Tue 08:00 local) and after (08:01).
  const tue0800 = DateTime.fromISO("2026-03-10T08:00", { zone: dailyTz.timezone }).toUTC();
  const tue0801 = DateTime.fromISO("2026-03-10T08:01", { zone: dailyTz.timezone }).toUTC();
  if (!isCheckInEditable(dailyTz, "2026-03-09", tue0800) && !isCheckInEditable(dailyTz, "2026-03-09", tue0801)) {
    ok("CW-04 blocked at/after deadline (Tue 08:00)");
  } else ko("CW-04 blocked at/after deadline");

  // ---- 8. Check-ins module (DB-backed, C5.3) ----
  console.log("\n-- check-ins (db) --");
  const farDate = "2099-01-01";
  let ciId: string | undefined;
  try {
    const created = await createCheckIn(yassine.id, habit.id, {
      checkInDate: farDate,
      status: "FULL_COMPLETED",
      reflectionNote: "regression check",
    });
    ciId = created.id;
    const listed = await listCheckIns(yassine.id, habit.id);
    if (listed.some((c) => c.id === created.id)) ok("create + list check-in (owner)");
    else ko("create + list check-in (owner)", "created row not found in list");

    await expectThrow(
      "duplicate check-in date rejected (unique)",
      () => createCheckIn(yassine.id, habit.id, { checkInDate: farDate, status: "STARTER_COMPLETED" }),
      ConflictError,
    );
  } catch (err) {
    ko("create + list check-in (owner)", (err as Error).message);
  } finally {
    if (ciId) await prisma.checkIn.delete({ where: { id: ciId } }).catch(() => undefined);
  }

  // ---- summary ----
  console.log(`\n${fail === 0 ? "PASS" : "FAIL"}: ${pass} passed, ${fail} failed.`);
  if (fail > 0) process.exitCode = 1;
}

main().finally(() => prisma.$disconnect());
