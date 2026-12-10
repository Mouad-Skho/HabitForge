/**
 * Regression harness - one command to prove every completed module still works.
 * Reads seed data (yassine@habitforge.test / Password123!).
 * The single write-check (starter-actions is_current, MC-18) is rolled back in `finally`.
 *
 * Run:  npx tsx prisma/verify_all.ts
 */
import { HabitStatus } from "@prisma/client";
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

  // ---- summary ----
  console.log(`\n${fail === 0 ? "PASS" : "FAIL"}: ${pass} passed, ${fail} failed.`);
  if (fail > 0) process.exitCode = 1;
}

main().finally(() => prisma.$disconnect());
