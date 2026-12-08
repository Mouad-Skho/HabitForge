-- D3.3 - Partial indexes & constraints not expressible in Prisma Schema Language.
-- Applied automatically by `prisma migrate deploy` on every environment (Neon/local/CI).
-- Status/enum values are already enforced by native Postgres ENUMs (no CHECK needed).

-- One OPEN pause per habit
CREATE UNIQUE INDEX "hp_one_open_uq"
  ON "habit_pauses" ("habit_id")
  WHERE "resumed_at" IS NULL;

-- One CURRENT starter action per habit
CREATE UNIQUE INDEX "sa_one_current_uq"
  ON "starter_actions" ("habit_id")
  WHERE "is_current" = true;

-- One open/final late request per habit + requested date
CREATE UNIQUE INDEX "lcr_one_open_or_final_uq"
  ON "late_check_in_requests" ("habit_id", "requested_date")
  WHERE "status" IN ('PENDING', 'APPROVED');

-- Coach view: pending late requests
CREATE INDEX "lcr_coach_pending_idx"
  ON "late_check_in_requests" ("coach_assignment_id")
  WHERE "status" = 'PENDING';

-- One pending change request per member
CREATE UNIQUE INDEX "ccr_one_pending_uq"
  ON "coach_change_requests" ("member_id")
  WHERE "status" = 'PENDING';

CREATE INDEX "ccr_pending_idx"
  ON "coach_change_requests" ("workspace_id")
  WHERE "status" = 'PENDING';

-- Active habits lookup (exclude soft-deleted)
CREATE INDEX "habits_user_status_idx"
  ON "habits" ("user_id", "status")
  WHERE "deleted_at" IS NULL;

-- Unread notifications
CREATE INDEX "notif_unread_idx"
  ON "notifications" ("user_id")
  WHERE "is_read" = false;
