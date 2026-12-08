-- D3.5 - Verify D3.3 partial indexes + core constraints exist on the live Neon DB.
-- Run in Neon SQL Editor (or: prisma db execute --file ... --schema ...).

-- 1) Structural check: expected 9 rows (8 partial + ci_habit_date_uq).
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'hp_one_open_uq', 'sa_one_current_uq', 'lcr_one_open_or_final_uq',
    'ccr_one_pending_uq', 'habits_user_status_idx', 'notif_unread_idx',
    'lcr_coach_pending_idx', 'ccr_pending_idx', 'ci_habit_date_uq'
  )
ORDER BY indexname;
-- PASS if 9 rows returned AND the 8 partial ones contain "WHERE" in indexdef.

-- 2) Confirm the uniqueness indexes are truly UNIQUE + partial.
SELECT indexname,
       indexdef LIKE '%UNIQUE%' AS is_unique,
       indexdef LIKE '%WHERE%'  AS is_partial
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'hp_one_open_uq', 'sa_one_current_uq', 'lcr_one_open_or_final_uq',
    'ccr_one_pending_uq'
  )
ORDER BY indexname;
-- PASS if all 4 rows show is_unique = true AND is_partial = true.

-- 3) Duplicate check for the existing Prisma unique (no partial).
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND indexname = 'ci_habit_date_uq';