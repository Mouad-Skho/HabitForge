/**
 * D3.5 - Verify D3.3 partial indexes + core constraints exist on the live DB.
 * Prints results to the console (unlike `prisma db execute`, which hides them).
 * Run:  npx tsx prisma/verify_constraints.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const INDEXES = [
  "users_email_lower_uq", "categories_name_lower_uq",
  "ca_one_active_coach_uq", "ca_open_pair_uq", "ca_coach_active_idx",
  "habits_user_status_idx", "hp_one_open_uq", "sa_one_current_uq",
  "hs_one_active_uq", "hs_workspace_active_idx",
  "lcr_one_open_or_final_uq", "lcr_coach_pending_idx",
  "ccr_one_pending_uq", "ccr_pending_idx", "notif_unread_idx",
  "ci_habit_date_uq",
];

const CHECKS = [
  "users_identity_chk", "wm_left_at_chk", "ca_not_self_chk", "ca_status_time_chk",
  "habits_schedule_chk", "habits_archived_at_chk", "habits_streaks_chk",
  "hp_order_chk", "sa_duration_chk", "ci_reason_chk", "hs_revoked_chk",
  "lcr_no_self_review_chk", "lcr_status_fields_chk", "lcr_cancel_reason_chk",
  "ccr_status_fields_chk", "wn_week_start_chk",
];

async function main() {
  const idx = await prisma.$queryRawUnsafe<{ name: string }[]>(
    `SELECT indexname AS name FROM pg_indexes WHERE schemaname='public' AND indexname IN (${INDEXES.map((n) => `'${n}'`).join(",")})`
  );
  const chk = await prisma.$queryRawUnsafe<{ name: string }[]>(
    `SELECT conname AS name FROM pg_constraint WHERE conname IN (${CHECKS.map((n) => `'${n}'`).join(",")})`
  );

  const foundIdx = new Set(idx.map((r) => r.name));
  const foundChk = new Set(chk.map((r) => r.name));
  const missIdx = INDEXES.filter((n) => !foundIdx.has(n));
  const missChk = CHECKS.filter((n) => !foundChk.has(n));

  console.log(`Indexes:  ${foundIdx.size}/${INDEXES.length}`, missIdx.length ? `MISSING -> ${missIdx.join(", ")}` : "OK");
  console.log(`Checks :  ${foundChk.size}/${CHECKS.length}`, missChk.length ? `MISSING -> ${missChk.join(", ")}` : "OK");

  if (missIdx.length || missChk.length) process.exitCode = 1;
  else console.log("PASS: all constraints present.");
}

main().finally(() => prisma.$disconnect());