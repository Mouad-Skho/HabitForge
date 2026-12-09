/**
 * A4.5 - Verify the centralized access-policy layer against seed data.
 * Read-only (no writes). Run:  npx tsx prisma/verify_policy.ts
 */
import { PrismaClient } from "@prisma/client";
import {
  assertHabitOwner,
  assertActiveCoachOfMember,
  assertWorkspaceMember,
  canViewHabit,
} from "../src/domain/permissions/access-policy.js";

const prisma = new PrismaClient();
let pass = 0;
let fail = 0;

async function expectThrow(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    console.log(`FAIL  ${label}  (expected a throw, got success)`);
    fail++;
  } catch {
    console.log(`ok    ${label}`);
    pass++;
  }
}

async function expectOk(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    console.log(`ok    ${label}`);
    pass++;
  } catch (err) {
    console.log(`FAIL  ${label}  (${(err as Error).message})`);
    fail++;
  }
}

async function main() {
  const user = (email: string) =>
    prisma.user.findFirstOrThrow({ where: { email }, select: { id: true } });

  const sara = await user("sara@habitforge.test");     // ACTIVE coach of Yassine
  const omar = await user("omar@habitforge.test");     // coach of Lina (active), Mehdi (pending)
  const yassine = await user("yassine@habitforge.test"); // owns Morning run (shared)
  const lina = await user("lina@habitforge.test");

  const yassineHabit = await prisma.habit.findFirstOrThrow({
    where: { userId: yassine.id, title: "Morning run" },
    select: { id: true },
  });
  const ws = await prisma.workspace.findFirstOrThrow({ select: { id: true } });

  console.log("\n-- assertHabitOwner --");
  await expectOk("owner (yassine) can access own habit",
    () => assertHabitOwner(yassine.id, yassineHabit.id));
  await expectThrow("non-owner (sara) blocked on yassine's habit",
    () => assertHabitOwner(sara.id, yassineHabit.id));

  console.log("\n-- assertActiveCoachOfMember --");
  await expectOk("sara is active coach of yassine",
    () => assertActiveCoachOfMember(sara.id, yassine.id));
  await expectThrow("omar is NOT active coach of yassine",
    () => assertActiveCoachOfMember(omar.id, yassine.id));

  console.log("\n-- assertWorkspaceMember --");
  await expectOk("yassine is active member of workspace",
    () => assertWorkspaceMember(yassine.id, ws.id));

  console.log("\n-- canViewHabit --");
  const saraSees = await canViewHabit(sara.id, yassineHabit.id);
  console.log(`${saraSees ? "ok" : "FAIL"}    sara can view shared habit of her member`);
  if (saraSees) {
    pass++;
  } else {
    fail++;
  }

  const linaSees = await canViewHabit(lina.id, yassineHabit.id);
  console.log(`${!linaSees ? "ok" : "FAIL"}    lina cannot view yassine's habit`);
  if (!linaSees) {
    pass++;
  } else {
    fail++;
  }

  console.log(`\n${fail === 0 ? "PASS" : "FAIL"}: ${pass} passed, ${fail} failed.`);
  if (fail > 0) process.exitCode = 1;
}

main().finally(() => prisma.$disconnect());