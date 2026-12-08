/**
 * D3.5 - Verify D3.3 partial indexes + core constraints exist on the live DB.
 * Prints results to the console (unlike `prisma db execute`, which hides them).
 * Run:  npx tsx prisma/verify_constraints.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const EXPECTED = [
  "hp_one_open_uq",
  "sa_one_current_uq",
  "lcr_one_open_or_final_uq",
  "ccr_one_pending_uq",
  "habits_user_status_idx",
  "notif_unread_idx",
  "lcr_coach_pending_idx",
  "ccr_pending_idx",
  "ci_habit_date_uq",
];

async function main() {
  const rows = await prisma.$queryRawUnsafe<
    { indexname: string; is_unique: boolean; is_partial: boolean }[]
  >(`
    SELECT indexname,
           indexdef LIKE '%UNIQUE%' AS is_unique,
           indexdef LIKE '%WHERE%'  AS is_partial
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname IN (${EXPECTED.map((n) => `'${n}'`).join(",")})
    ORDER BY indexname;
  `);

  console.table(rows);

  const found = new Set(rows.map((r) => r.indexname));
  const missing = EXPECTED.filter((n) => !found.has(n));

  if (missing.length === 0) {
    console.log(`PASS: all ${EXPECTED.length} indexes exist.`);
  } else {
    console.log(`FAIL: missing ${missing.length} -> ${missing.join(", ")}`);
    process.exitCode = 1;
  }
}

main().finally(() => prisma.$disconnect());