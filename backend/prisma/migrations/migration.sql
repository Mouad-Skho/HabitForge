-- HabitForge – constraints & indexes Prisma cannot express.
-- Paste at the END of the generated prisma/migrations/<timestamp>_init/migration.sql
-- (use: npx prisma migrate dev --create-only --name init).
-- Status/role/type CHECKs are gone: they are now native enums in schema.prisma.

-- ============================ users ============================
CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));

ALTER TABLE users ADD CONSTRAINT users_identity_chk CHECK (
    (anonymized_at IS NULL     AND email IS NOT NULL AND password_hash IS NOT NULL)
 OR (anonymized_at IS NOT NULL AND email IS NULL     AND password_hash IS NULL AND is_active = FALSE)
);

-- ======================= workspace_members =====================
ALTER TABLE workspace_members ADD CONSTRAINT wm_left_at_chk CHECK (
    (status = 'ACTIVE'  AND left_at IS NULL)
 OR (status <> 'ACTIVE' AND left_at IS NOT NULL)
);

-- ======================= coach_assignments =====================
ALTER TABLE coach_assignments ADD CONSTRAINT ca_not_self_chk CHECK (coach_member_id <> member_id);
ALTER TABLE coach_assignments ADD CONSTRAINT ca_status_time_chk CHECK (
    (status = 'PENDING'  AND started_at IS NULL     AND ended_at IS NULL)
 OR (status = 'REJECTED' AND started_at IS NULL     AND ended_at IS NULL)
 OR (status = 'ACTIVE'   AND started_at IS NOT NULL AND ended_at IS NULL)
 OR (status = 'ENDED'    AND started_at IS NOT NULL AND ended_at IS NOT NULL)
);
CREATE UNIQUE INDEX ca_one_active_coach_uq ON coach_assignments (workspace_id, member_id) WHERE status = 'ACTIVE';
CREATE UNIQUE INDEX ca_open_pair_uq ON coach_assignments (workspace_id, coach_member_id, member_id) WHERE status IN ('PENDING', 'ACTIVE');
CREATE INDEX ca_coach_active_idx ON coach_assignments (coach_member_id) WHERE status = 'ACTIVE';

-- ========================== categories =========================
CREATE UNIQUE INDEX categories_name_lower_uq ON categories (lower(name));

-- ============================ habits ===========================
-- NOTE: changed vs. original. Prisma scalar lists cannot be NULL, so DAILY now means an EMPTY array.
ALTER TABLE habits ADD CONSTRAINT habits_schedule_chk CHECK (
    (frequency = 'DAILY' AND coalesce(cardinality(scheduled_days), 0) = 0)
 OR (frequency = 'SELECTED_DAYS'
     AND scheduled_days IS NOT NULL
     AND cardinality(scheduled_days) BETWEEN 1 AND 7
     AND scheduled_days <@ ARRAY[1,2,3,4,5,6,7]::SMALLINT[])
);
ALTER TABLE habits ADD CONSTRAINT habits_archived_at_chk CHECK ((status = 'ARCHIVED') = (archived_at IS NOT NULL));
ALTER TABLE habits ADD CONSTRAINT habits_streaks_chk CHECK (current_streak >= 0 AND best_streak >= current_streak AND total_check_ins >= 0);
CREATE INDEX habits_user_status_idx ON habits (user_id, status) WHERE deleted_at IS NULL;

-- ========================= habit_pauses ========================
ALTER TABLE habit_pauses ADD CONSTRAINT hp_order_chk CHECK (resumed_at IS NULL OR resumed_at > paused_at);
CREATE UNIQUE INDEX hp_one_open_uq ON habit_pauses (habit_id) WHERE resumed_at IS NULL;

-- ======================= starter_actions =======================
ALTER TABLE starter_actions ADD CONSTRAINT sa_duration_chk CHECK (duration_minutes > 0);
CREATE UNIQUE INDEX sa_one_current_uq ON starter_actions (habit_id) WHERE is_current;

-- ========================== check_ins ==========================
ALTER TABLE check_ins ADD CONSTRAINT ci_reason_chk CHECK (skip_reason IS NULL OR status IN ('MISSED', 'SKIPPED'));

-- ========================= habit_shares ========================
ALTER TABLE habit_shares ADD CONSTRAINT hs_revoked_chk CHECK (revoked_at IS NULL OR revoked_at >= shared_at);
CREATE UNIQUE INDEX hs_one_active_uq ON habit_shares (habit_id, workspace_id) WHERE revoked_at IS NULL;
CREATE INDEX hs_workspace_active_idx ON habit_shares (workspace_id) WHERE revoked_at IS NULL;

-- ================== late_check_in_requests =====================
ALTER TABLE late_check_in_requests ADD CONSTRAINT lcr_no_self_review_chk CHECK (decided_by IS NULL OR decided_by <> user_id);
ALTER TABLE late_check_in_requests ADD CONSTRAINT lcr_status_fields_chk CHECK (
    (status = 'PENDING'
        AND decided_by IS NULL AND decided_at IS NULL
        AND cancelled_by IS NULL AND cancelled_at IS NULL AND cancellation_reason IS NULL)
 OR (status IN ('APPROVED', 'REJECTED')
        AND decided_by IS NOT NULL AND decided_at IS NOT NULL
        AND cancelled_by IS NULL AND cancelled_at IS NULL AND cancellation_reason IS NULL)
 OR (status = 'CANCELLED'
        AND decided_by IS NULL AND decided_at IS NULL
        AND cancelled_by IS NOT NULL AND cancelled_at IS NOT NULL AND cancellation_reason IS NOT NULL)
);
ALTER TABLE late_check_in_requests ADD CONSTRAINT lcr_cancel_reason_chk CHECK (
    cancelled_by IS NULL
 OR (cancelled_by = 'USER'   AND cancellation_reason = 'USER_REQUEST')
 OR (cancelled_by = 'SYSTEM' AND cancellation_reason IN
        ('WORKSPACE_DEPARTURE', 'COACH_REMOVED', 'COACH_REASSIGNED', 'ACCOUNT_DELETION'))
);
CREATE UNIQUE INDEX lcr_one_open_or_final_uq ON late_check_in_requests (habit_id, requested_date) WHERE status IN ('PENDING', 'APPROVED', 'REJECTED');
CREATE INDEX lcr_coach_pending_idx ON late_check_in_requests (coach_assignment_id) WHERE status = 'PENDING';

-- ================== coach_change_requests ======================
ALTER TABLE coach_change_requests ADD CONSTRAINT ccr_status_fields_chk CHECK (
    (status = 'PENDING'
        AND decided_by IS NULL AND resolved_at IS NULL AND new_assignment_id IS NULL)
 OR (status = 'APPROVED'
        AND decided_by IS NOT NULL AND resolved_at IS NOT NULL AND new_assignment_id IS NOT NULL)
 OR (status = 'REJECTED'
        AND decided_by IS NOT NULL AND resolved_at IS NOT NULL AND new_assignment_id IS NULL)
 OR (status = 'CANCELLED'
        AND decided_by IS NULL AND resolved_at IS NOT NULL AND new_assignment_id IS NULL)
);
CREATE UNIQUE INDEX ccr_one_pending_uq ON coach_change_requests (workspace_id, member_id) WHERE status = 'PENDING';
CREATE INDEX ccr_pending_idx ON coach_change_requests (workspace_id) WHERE status = 'PENDING';

-- ========================= weekly_nudges =======================
ALTER TABLE weekly_nudges ADD CONSTRAINT wn_week_start_chk CHECK (EXTRACT(ISODOW FROM week_start) = 1);

-- ========================= notifications =======================
CREATE INDEX notif_unread_idx ON notifications (user_id) WHERE NOT is_read;

-- ========================== audit_logs =========================
CREATE FUNCTION audit_logs_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is append-only';
END;
$$;

CREATE TRIGGER audit_logs_no_update_delete
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION audit_logs_append_only();