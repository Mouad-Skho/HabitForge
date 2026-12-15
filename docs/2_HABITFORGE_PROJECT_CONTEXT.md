# HabitForge – Project Context (Source file for the Project)

Last updated from conversation: Phase 1 (System Design), Business Rules complete; ERD design next.
Legend: **[Confirmed]** = in project brief or decided by the user · **[Assumption]** · **[Recommendation]** · **[Pending]**

---

## 1. Project Summary
HabitForge – Micro-Habit & Streak Tracker is a full-stack web platform (Bootcamp Final Project, 11-page brief). It helps users turn big goals into a 2-minute "Starter Action", log daily check-ins, track streaks, and receive weekly AI nudges. It has two environments: a personal **Habit & Check-In Portal** and a **Program & Cohort Workspace** (Admin/Coach management of participants).

Problems solved [Confirmed]: goals too big to sustain; dropping habits when busy/low-energy; no easy way to log progress; losing motivation when a streak breaks; not knowing why some days succeed and others fail.

Roles [Confirmed]:
- **Admin**: manages platform, users, settings, categories, rules; views stats and audit logs.
- **Coach / Facilitator**: monitors only the participants assigned to them, reviews progress, gives guidance.
- **User / Member**: creates habits, sets Starter Actions, logs check-ins, views streaks and weekly nudges.

Example flow [Confirmed, brief p.10]: create habit → AI Starter Action → daily check-in → Express computes streak → missed day logged with reason → weekly AI nudge → dashboard.

Out of scope [Confirmed]: not a clinical/medical app; no real personal/medical data in demo (use synthetic data). Must consider Moroccan Law 09-08 (personal data protection): minimum data, controlled access, password protection, clear data policy.

---

## 2. Requirements

### Must Have (Functional) [Confirmed]
- **Auth & RBAC**: register/login, authentication, authorization, protected API routes, ownership checks (a user can't access another user's data), Admin/Coach/User separation. Backend must reject unauthorized requests even if the Frontend is bypassed.
- **Habit Management**: create, edit, pause, resume, archive; customizable Two-Minute Starter Action. Habit fields: Title, Goal, Category, Starter Action, Cadence, Preferred Time (Morning/Afternoon/Evening), Status (Active/Paused; Archived and Soft-deleted states are defined in Section 6, final data model decided in ERD), Current Streak, Best Streak, Total Check-ins.
- **Daily Check-ins** with 4 statuses: Completed – 2-Min Starter; Completed – Full Habit; Missed/Skipped (optional reason); Paused/Scheduled Off. Optional reflection note. No conflicting check-ins for the same habit on the same date.
- **Streak calculation & history**: Current Streak, Best Streak, history view. Computed by the Backend from real data, never by AI.
- **Weekly Consistency Nudges (AI)**: analyze habits, check-ins, completion rate, streak changes, skip reasons. User can view, mark as read, mark as helpful, regenerate.
- **Interactive AI Habit Coach (confirmed by user 2026-12-11)**: authenticated users can chat with the coach and receive practical habit suggestions. Express sends at most the last 10 turns and a minimal summary of that user's active/paused habits (title, goal, status, current streak) plus 7-day completed/missed totals. Do not send reflection notes or raw check-in history. Chat is not persisted in the database; the frontend holds the visible conversation in memory. AI must not compute authoritative streaks.
- **Notifications** (in-app): daily check-in reminders, end-of-day prompts, weekly nudge ready, streak milestones, workspace updates.
- **Workspace Dashboard**: total active habits, completed check-ins, streak overview, completion rate, recent nudges, activity, filters by habit/category/date.
- **AI Starter Action generation** (Flask) with structured JSON output, validation, and fallback.
- Input validation, error handling, persistent DB, tests, synthetic demo data.

### Should Have [Confirmed]
Search & filtering; Weekly Habit Matrix (calendar grid); Drop-off insights; Re-entry guidance after a missed day.

### Could Have [Confirmed]
End-of-day digest; custom reminder times; multilingual interface; starter action presets; export check-in log (JSON/CSV).

### Non-functional [Confirmed / Recommendation]
Security, authorization, privacy, reliability (no lost check-ins), performance, usability (few steps to check in), maintainability, availability (core features keep working when AI is down).

---

## 3. Technology Decisions Register

| Component | Decision | Status |
|---|---|---|
| Frontend | **React.js + Vite + TypeScript** (replaces the brief's Next.js) | **Confirmed** – user confirmed the bootcamp allows this deviation |
| Frontend deployment | **Netlify** | **Confirmed** |
| Main backend | Node.js + Express.js + TypeScript | Required |
| AI backend | Python + Flask (separate service) | Required |
| Database | **PostgreSQL** | **Confirmed** – relational model, FK constraints, transactions, `UNIQUE(habit_id, check_in_date)`, partial unique indexes (one PENDING late request per habit/date), automatic cancellation in transactions |
| ORM | Prisma | Recommendation |
| Validation | Zod (Node) + Pydantic (Flask) | Recommendation |
| Auth | JWT access token (stateless) | Confirmed (MC-09) |
| Styling | Tailwind CSS | Recommendation |
| Version control | Git + GitHub (monorepo proposed) | Required / Proposed |
| Backend/AI deployment | e.g. Railway; DB e.g. Neon | Recommendation, not decided |
| Frontend language comfort | User's TypeScript level | **Pending question** (asked: TypeScript with React or only JavaScript?) |

AI provider: brief doesn't mandate one; free APIs / open-source / free-tier only; no paid enterprise API, no custom model training. Choose one that has a real free tier, JSON/structured output, usable rate limits, and works from Flask. [Pending]

Note on frontend change: since Next.js was dropped, learning needs shift to React components/props/state/hooks, React Router, protected routes, API calls to Express, TypeScript in React, form handling/validation.


### Time Zone Configuration [Confirmed]

| Decision | Selected Approach |
|---|---|
| Time Zone Strategy | Per-User |
| Time Zone Identifier | IANA Time Zone (e.g. `Africa/Casablanca`) |
| Initial Detection | Automatic suggestion from device |
| User Control | Confirm or manually change in Profile Settings |
| Timestamp Storage | UTC |
| Timestamp Display | User's configured local time |
| Time Zone Change Policy | Future Only |
#### Calendar Time vs Elapsed Time Policy [Confirmed]

- Calendar-based scheduling must use the User's configured IANA time zone.
- All actual timestamps must be stored in UTC.
- Elapsed durations must be calculated using UTC timestamps rather than subtracting displayed local clock values.
- Scheduled Habit times and calendar-based deadlines must follow the User's local time zone.
- DST adjustments must not change the intended duration of a Habit or activity.
- Relative deadlines linked to a scheduled occurrence must shift together with that occurrence when a DST adjustment is applied, preserving the intended elapsed-time window.
- Fixed local-time deadlines must remain governed by their original local-time rules and must not receive an automatic extension solely because of DST.
- The Backend must perform all deadline calculations and enforce them independently of the Client device clock.
#### Database Implications
- `users.timezone`: stores the user's current configured IANA time zone.
- Time zone changes are recorded in `audit_logs` (previous time zone, new time zone, UTC timestamp, actor). No separate history table.
- `habits.scheduled_time`: stores the scheduled local wall-clock time.
- `check_ins.check_in_date`: stores the habit occurrence's local calendar date.
- Event timestamps such as `created_at`, `updated_at`, and audit timestamps are stored in UTC.

#### Important Implementation Notes
- Device time zone changes during travel must not silently modify the user's configured time zone.
- Historical records must retain their original interpretation.
- Future scheduled occurrences must use the newly configured time zone after a change.
- The Backend must be the authoritative source for time-dependent business rules.

#### Backend Responsibilities
##### Daylight Saving Time (DST) Handling Policy [Confirmed]

- Habit scheduling must preserve the User's configured local wall-clock time under normal time zone conditions.
- When DST moves the clock forward and a scheduled local time becomes nonexistent, the scheduled occurrence must be shifted forward by the DST gap while preserving the original minutes.
  - Example: 02:30 becomes 03:30 when the clock jumps from 02:00 to 03:00.
- When DST moves the clock backward and a scheduled local time occurs twice, the system must select the first occurrence only.
- No duplicate Scheduled Occurrences may be generated for the repeated local time.
- DST adjustments must apply only to the affected Scheduled Occurrence and must not permanently modify the Habit's original scheduling configuration.
- Subsequent occurrences must return to the User's original configured local time.
- All actual timestamps must be stored in UTC.
- Elapsed durations must be calculated using UTC timestamps.
- Relative deadlines linked to a scheduled occurrence must shift together with that occurrence, preserving the intended elapsed-time window.
- Fixed local-time deadlines must follow their original local-time rules without automatic extensions.
- The Backend must handle and validate all DST transitions independently of the Client device clock.
- DST handling must be covered by automated tests for both forward and backward clock transitions.
---

## 4. Architecture

```
React + Vite + TS (Netlify)
        │  REST / JSON
Express + TS  ── Auth · Business Logic · Validation · Streaks · API · DB access
        │                         │
   PostgreSQL              Flask AI Service ── LLM provider
```

Principle: **AI generates suggestions. Backend controls facts and rules.**
### Simplicity Principle [Confirmed]
- The project is currently academic: choose the simplest design that satisfies the confirmed Business Rules and the brief.
- Scalability is preserved through clean structure, not extra features: foreign keys, unique constraints, indexes, UTC timestamps, status columns with CHECK constraints, a generic `audit_logs`, and separated controller/service/data layers.
- Do not add tables, services, or abstractions for hypothetical future needs (no Habit versioning, no microservices, no message queues, no advanced analytics) until required.
- Simplification must never weaken confirmed security, privacy, authorization, or audit rules.
- When two designs satisfy the rules, prefer the one with fewer tables and fewer moving parts.

| Task | Owner |
|---|---|
| Generate Starter Action, analyze weekly patterns | Flask / AI |
| Current/Best streak, completion rate, ownership, saving check-ins, validating AI output | Express |

Service flow example: Frontend → `POST /api/habits` → Express validates + saves → on AI request Express sends data to Flask → Flask calls LLM, returns JSON → Express validates JSON (Zod), saves → Frontend displays.

AI JSON example (Starter Action): `starter_action`, `duration_minutes` (=2), `explanation`, `next_step`. Express validates required fields, types, sane duration, that it's actually short/simple, no unexpected data.

AI fallback: if Flask/LLM is down → use templates / rule-based nudge; tracking, check-ins and streaks keep working.

Suggested monorepo structure [Recommendation]: `frontend/`, `backend/` (src/modules: auth, users, habits, checkins, streaks, nudges, notifications, workspaces; middleware; services; utils; prisma/schema.prisma; tests), `ai-service/` (routes, services, schemas, prompts, tests), `docs/` (er-diagram, uml, api), README. Each module: controller, service, routes, validation. Keep Controllers / Services / DB access separate; business logic independent of HTTP layer.

---

## 5. Suggested Database Design [Recommendation – simplified per Simplicity Principle; final ERD to follow]
Tables (target ≈ 15): users, workspaces, workspace_members, coach_assignments, coach_change_requests, categories, habits, habit_pauses, starter_actions, check_ins, habit_shares, late_check_in_requests, weekly_nudges, notifications, audit_logs. (HabitTemplate deferred.)

Key tables/fields:
- users: id, name, email (unique), password_hash, global role (e.g. ADMIN / regular user), is_active, timestamps. Platform Admin is a global role on `users`; Coach and Member roles are workspace-specific and stored in `workspace_members.workspace_role`.
- workspaces: id, name, description
- workspace_members: id, workspace_id, user_id, workspace_role (MEMBER/COACH), status (ACTIVE/LEFT/REMOVED), joined_at, left_at; UNIQUE(workspace_id, user_id). Rejoining reactivates the same row; departure history is kept in `audit_logs`.
- coach_assignments: id, workspace_id, coach_member_id, member_id (both → workspace_members.id), initiated_by (ADMIN/COACH), status (PENDING/ACTIVE/ENDED/REJECTED), created_at, ended_at. A Coach invitation is a PENDING row until the User accepts. Reassignment creates a new row; rows are never deleted.
- categories: id, name, description, is_active
- habits: id, user_id, category_id, title, goal, cadence, preferred_time, status, current_streak, best_streak, created_at → **must be extended** with scheduling info decided in chat: `frequency` (Daily / Selected Days), `scheduled_days`
- starter_actions: habit_id, action_text, explanation, next_step, source (AI/template/user), created_at
- check_ins: habit_id, check_in_date, status, skip_reason, reflection_note, timestamps; **UNIQUE(habit_id, check_in_date)**
- weekly_nudges: user_id, week_start, highlights, friction_points, next_week_actions (JSON), is_read, is_helpful
- notifications: user_id, type, title, message, is_read
- audit_logs: actor_id, action, entity_type, entity_id, details (JSON), created_at. For Admin Check-in overrides, actor_id identifies the Admin, while details stores reason, old_values, and new_values.

Relationships: User→Habits 1:N; Habit→CheckIns 1:N; Habit→StarterActions 1:N (keeps history); User→WeeklyNudges 1:N; User→Notifications 1:N; User ↔ Shared Workspace: M:N via WorkspaceMember [Confirmed]; Coach↔Member M:N via CoachAssignments; Category→Habits 1:N.

Workflows to diagram before coding: (A) Create Habit with AI, (B) Daily Check-in (validate → check duplicate date → save → recalc streak → update dashboard), (C) Weekly Nudge (Express computes real stats → sends structured context to Flask → validates JSON → saves nudge + notification).
UML to prepare: Use Case, ER, Class, Sequence, Activity (check-in).


### ERD Implications from Confirmed Business Rules [simplified]

- `habits`: `status` (ACTIVE / PAUSED / ARCHIVED) and `deleted_at` for Soft Delete.
- `habit_pauses`: `habit_id`, `paused_at`, `resumed_at` (UTC); enough to reproduce streaks and Grace Period usage.
- `habit_shares`: workspace-scoped; `revoked_at`; re-sharing creates a new row.
- `coach_change_requests`: status PENDING/APPROVED/REJECTED, reviewed by platform Admin.
- `late_check_in_requests`: status (PENDING/APPROVED/REJECTED/CANCELLED), `cancelled_by` (USER/SYSTEM), `cancellation_reason` (USER_REQUEST / WORKSPACE_DEPARTURE / COACH_REMOVED / ACCOUNT_DELETION), `decided_by`, `decided_at`, `cancelled_at`. Partial unique index on `habit_id` + `requested_date` for statuses PENDING, APPROVED, REJECTED.
- `audit_logs`: generic; also records time zone changes, workspace departures, sharing and revocation events; no cascading deletion; actor reference survives anonymization (anonymized actor identifier).
- Removed as unnecessary for now: `user_timezone_history`, `workspace_invitations`, `coach_assignment_history`.
---

## 6. Business Rules

### DECIDED (Confirmed by the user in chat)
1. **Separate progress metrics.**
   - **Consistency Streak**: consecutive days the user did the Starter Action or the Full Habit.
   - **Full Completion Rate** = Full Completions ÷ Eligible Days × 100.
2. Completed – 2-Min Starter **maintains** the Consistency Streak, but is **not** counted as a full completion.
3. Completed – Full Habit maintains the streak and **counts** as a full completion.
4. **Eligible Days = Scheduled Days only** (exclude paused days and scheduled-off days; not all calendar days).
5. Missed/Skipped on a **scheduled** day → **breaks** the Consistency Streak and counts as an incomplete eligible day.
6. **Scheduled Off does NOT break the streak** (does not increase the count; excluded from Full Completion Rate).
7. Days outside the habit's schedule do not affect the streak.
8. Because of 4–7, a Habit needs schedule data (`frequency`, `scheduled_days`, `preferred_time`), which affects the DB schema and Streak Service.

Worked examples agreed in chat:
- Mon Full, Tue Starter, Wed Starter, Thu Missed, Fri Full → best streak 3, current streak 1, Full Completion Rate 40% (if all 5 days eligible).
- Mon Full, Tue Starter, Wed Off, Thu Full, Fri Missed (user does Mon–Fri) → streak survives Wednesday, breaks Friday.

### Core Habit & Streak Rules
#### Paused Habits & Resume Grace Period [Confirmed]

1. **Pause Policy – Exclude Paused Period**
   - Pausing a habit does not reset or break its existing Consistency Streak.
   - Paused days are excluded from Eligible Days, Consistency Streak calculations, and Full Completion Rate.
   - Paused days are neither successful nor missed days.
   - The existing streak value is preserved throughout the pause.

2. **Resume Policy**
   - When a habit is resumed, streak tracking continues from its previously preserved value.
   - The first scheduled day after resuming receives a one-time Grace Period.

3. **Resume Grace Period**
   - If the user records `MISSED` on the first scheduled day after resuming, the existing Consistency Streak is preserved.
   - A Grace Period Miss does not increase the streak and does not count as a full completion.
   - The Grace Period is consumed after that first scheduled day, whether the user completes the habit or misses it.
   - If the user records `STARTER_COMPLETED` or `FULL_COMPLETED`, the streak increases normally.
   - Any subsequent `MISSED` on a scheduled day breaks the Consistency Streak and resets the current streak to zero.
   - `SCHEDULED_OFF` and days outside the habit schedule do not consume the Grace Period. It remains available until the first scheduled day is evaluated.
   
   **Grace Period – Eligible but Incomplete**

   - The first scheduled day after resuming a Habit remains an **Eligible Day**, even when the Grace Period is used.
   - If the user records `MISSED` on that day, the existing Consistency Streak is preserved, but the day is still counted in the **Eligible Days** denominator of the Full Completion Rate.
   - A Grace Period Miss does not count as a **Full Completion**.
   - Therefore, a Grace Period Miss preserves the streak but may reduce the Full Completion Rate.

4. **Repeated Pause/Resume**
   - Each new pause/resume cycle grants one new Grace Period, subject to the same rules.

5. **Implementation Note**
   - The backend must determine the first scheduled day after resuming and ensure the Grace Period can only be used once per resume cycle.
   - Pause/resume history must be retained so streak calculations can be reproduced and audited.

#### Habit Archiving Policy [Confirmed]

- Users can archive their Habits when they no longer wish to actively track them.
- A Habit can be archived even if it has existing Check-ins or historical progress.
- Archived Habits must no longer appear in the active Habit list.
- No new Scheduled Occurrences or Check-ins can be created for an archived Habit.
- Existing Check-ins, Streak History, and historical progress must be preserved.
- Archived Habits must remain accessible through the archived Habits section.
- Historical data from archived Habits must remain available for statistics and reporting.
- Archiving a Habit must not physically delete its data.
#### Habit Restore & Streak Reset Policy [Confirmed]

- Users can restore previously archived Habits.
- Restoring a Habit returns it to the Active Habits list.
- The Habit's previous scheduling configuration is preserved and resumed.
- No Scheduled Occurrences or Check-ins are generated retroactively for the archived period.
- Restoring an archived Habit starts a new Consistency Streak.
- The previous Current Streak must not be resumed or continued after restoration.
- Historical Check-ins, previous Streak History, and Best Streak must be preserved.
- No automatic Grace Period is granted after restoring an archived Habit.
- The first scheduled occurrence after restoration follows the normal Check-in and Streak rules.
- Archive/Restore behavior must remain independent of the Pause/Resume Grace Period policy.
#### Missed vs Skipped Policy [Confirmed]

- `MISSED`: Automatically recorded when the scheduled habit occurrence passes without a valid Check-in.
- `SKIPPED`: Explicitly selected by the User to indicate an intentional decision to skip a scheduled occurrence.
- Both states count as Eligible Days.
- Both states break the current Streak.
- Neither state counts as a Full Completion.
- `MISSED` is generated by the Backend after the applicable completion deadline.
- `SKIPPED` requires an explicit User action and must be recorded with its timestamp.
- A skipped occurrence must not be treated as a scheduled day off.
- Historical state changes must follow the Check-in Editing Deadline and Admin Override rules.

#### Habit Editing Policy [Confirmed]

- Users may edit their active Habits, including scheduling settings, targets, and Starter Actions.
- Changes to a Habit must apply to future Scheduled Occurrences only.
- Existing Check-ins must remain unchanged and preserve the historical state and configuration under which they were recorded.
- Historical Check-ins and Streak History must not be recalculated or modified based on updated Habit settings.
- Editing a Habit must not retroactively modify past completion records or progress statistics.
- Habit Versioning is not required at this stage.
- The Backend must ensure that updates do not unintentionally modify existing historical records.
##### Habit Editing During Pending Late Check-in Request Policy [Confirmed]

- Users may edit future Habit settings while an associated Late Check-in Request is in `PENDING` status.
- Allowed edits include future schedule, target, and Starter Action settings, following the Future Occurrences Only policy.
- Users must not modify the data on which the pending request is based, including:
  - `requested_date`
  - `requested_status`
  - Request reason
  - Any supporting information or evidence associated with the request.
- Changes to future Habit settings must not modify or invalidate the pending request or its review context.
- The assigned Coach must review the request using the original information submitted by the User.
- The backend must enforce these restrictions independently of frontend validation.
##### Late Check-in Request Cancellation Policy [Confirmed]

- Users may cancel their own Late Check-in Requests while the request is in `PENDING` status.
- Once cancelled, the request status must change to `CANCELLED`.
- Only the User who submitted the request may cancel it manually. The only other cancellation path is system-initiated automatic cancellation (see Pending Late Check-in Request Restrictions).
- Requests with a final status (`APPROVED`, `REJECTED`, or `CANCELLED`) cannot be cancelled again.
- The assigned Coach must be notified when a request is cancelled.
- The cancellation event must be recorded in Audit History, including the User, request, and cancellation timestamp.
- Once cancelled, the Coach's temporary access associated with that request must be revoked immediately.
- Cancelled request records must remain available for historical tracking and auditing.
- The Backend must enforce all cancellation permissions and status transitions.
#### Late Check-in Request Resubmission Policy [Confirmed]

- After a request reaches `CANCELLED` status, the User may submit a new Late Check-in Request for the same Habit and scheduled date.
- The new request is a new record with its own ID. The cancelled request is never reopened or overwritten.
- The cancelled request and its Audit History remain preserved.
- Only one `PENDING` request may exist per Habit and scheduled date at any time.
- A new request is not allowed if an `APPROVED` request already exists for that Habit and date.
- After a `REJECTED` request, a new request for the same Habit and date is not allowed, because the Coach's decision is final. Any exception requires an audited Admin action.
- Each new request triggers a new Coach notification and new request-scoped Temporary Coach Access, and is recorded in Audit History.
- The Backend enforces this rule independently of the Frontend (e.g. unique index on `habit_id` + `requested_date` for statuses `PENDING`, `APPROVED`, `REJECTED`).
#### Habit Soft Deletion & Restoration Policy [Confirmed]

- Users may delete their Habits through a Soft Delete operation.
- Soft-deleted Habits must no longer appear in the Active Habits list.
- Existing Check-ins, Streak History, and historical progress must be preserved.
- Soft-deleted Habits must remain recoverable by their owners.
- Restoring a soft-deleted Habit must return it to the Active Habits list.
- Restoration must not create Scheduled Occurrences or Check-ins retroactively for the period during which the Habit was deleted.
- Historical records must remain unchanged after restoration.
- Soft deletion must not physically remove the Habit or its associated historical records from the database.
- The Backend must prevent new Check-ins and normal scheduling operations while a Habit is soft-deleted.
#### Pending Late Check-in Request & Habit Deletion Policy [Confirmed]

- Users must not be allowed to soft-delete a Habit while it has an associated Late Check-in Request with `PENDING` status.
- The Habit must remain available and unchanged until the pending request is reviewed and reaches a final status (`APPROVED`, `REJECTED`, or `CANCELLED`).
- The assigned Coach must retain temporary and limited access to the information necessary to review the pending request, according to the Temporary Coach Access Policy.
- Once the request is resolved, the User may proceed with the Habit deletion.
- Late Check-in Request records and their review history must be preserved for auditing purposes, even after the associated Habit is soft-deleted.
- The Backend must enforce this restriction independently of frontend controls.
#### Pending Late Check-in Request Restrictions [Confirmed]

**Blocked while a request is `PENDING`:**
- Archiving the Habit (soft deletion is already blocked above).


**Automatic cancellation while a request is `PENDING`:**
The request is automatically set to `CANCELLED` by the system when any of the following occurs:
- The User leaves the Workspace.
- The assigned Coach is removed from the Workspace.
- The User requests account deletion.

Rules:
- The action itself (leaving, Coach removal, account deletion) is not blocked by a pending request.
- Automatic cancellation is recorded in Audit History with the reason and UTC timestamp.
- Temporary Coach Access is revoked immediately.
- The User is notified. The Coach is notified if still assigned.
- A User who is still a member of the Workspace may submit a new request under the Resubmission Policy.
- The Backend enforces all of this independently of the Frontend.

#### Check-in Editing Deadline [Confirmed]

Users may edit a previously submitted Check-in until the `scheduled_time` of the next scheduled occurrence of the same Habit.

**Example:**
- Monday, 08:00: User submits `STARTER_COMPLETED`.
- Tuesday, 07:30: User can still edit Monday's Check-in.
- Tuesday, 08:00: The editing deadline expires if this is the next scheduled occurrence's `scheduled_time`.

**Rules:**
1. The Backend determines the editing deadline using `scheduled_time` and the user's `timezone`.
2. The deadline must not rely solely on the device's local clock.
3. After the deadline, the user cannot edit the Check-in.

### Admin Override [Confirmed]

An Admin may edit a Check-in after the user's editing deadline has expired.

**Rules:**
1. Admin editing is an administrative exception. It does not extend or restore the user's editing permission.
2. Every Admin override must be recorded in `Audit History`, including at least:
   - `admin_id`
   - `reason`
   - `old_values`
   - `new_values`
   - `created_at`
3. After an accepted edit, the Backend recalculates `Consistency Streak` and `Full Completion Rate`.

**Implementation Note:**
Recalculation of metrics and `Audit History` are adopted technical implementation decisions to maintain data integrity and traceability. They are not explicitly specified in the original project brief.

### Late Check-in Request & Approval [Confirmed]

Users may submit a request to create a late Check-in for a past scheduled occurrence of a Habit.

**Workflow:**
1. The user selects the Habit and the missed scheduled date.
2. The user selects the intended Check-in status (`STARTER_COMPLETED` or `FULL_COMPLETED`).
3. The user provides a reason explaining why the Check-in was not recorded on time.
4. The request is submitted with `PENDING` status.
5. The assigned Coach / Facilitator reviews the request and decides whether to approve or reject it.
6. If approved, the Backend creates the Check-in and recalculates `Consistency Streak` and `Full Completion Rate`.
7. If rejected, no Check-in is created.

**Rules:**
- Only the Coach / Facilitator assigned to the user may review the request.
- Users cannot approve their own requests.
- Pending requests must not affect streaks or completion rates.
- Only one `PENDING` request may exist per Habit and scheduled date (see Resubmission Policy).
- Approval and rejection decisions must be recorded in `Audit History`.
- The Backend must enforce authorization and validate all requests and decisions.

#### Temporary Coach Access for Late Check-in Review [Confirmed]

- A User may submit a Late Check-in Request for a Habit that has not been shared with their assigned Coach.
- The assigned Coach is granted temporary and request-scoped access to review that specific Late Check-in Request.
- This access is limited to the information strictly necessary to evaluate the request, including the Habit identification, scheduled occurrence date, requested Check-in status, and the User's justification.
- Temporary review access does not grant access to the full Habit details, unrelated Check-ins, complete progress history, or other private User data.
- The temporary access does not create a permanent Habit Share or modify the existing sharing permissions.
- Only the Coach assigned to the User within the relevant Workspace may review the request.
- Temporary access must end when the request is approved, rejected, or cancelled.
- If the request is pending, the assigned Coach retains access only for the purpose of reviewing that request.
- All review actions and decisions must be recorded in Audit History.
- The Backend must enforce request-scoped authorization and prevent access to unrelated User data.

### Time Zone Handling [Confirmed]

#### 1. Per-User Time Zone Strategy
- Each user has their own configured time zone.
- The system automatically suggests an initial time zone based on the user's device during registration.
- The user must confirm the suggested time zone or manually select another one through account settings.
- Each user's habits, schedules, check-ins, streaks, and deadlines are evaluated using their configured time zone.
- A change to one user's time zone must not affect other users' habits or calculations.

#### 2. UTC Storage and Local Display
- Actual event timestamps must be stored in UTC.
- Event timestamps must be displayed according to the user's configured time zone.
- Habit `scheduled_time` represents a local wall-clock time in the user's configured time zone.
- `check_in_date` represents the local calendar date of the scheduled habit occurrence.
- Historical check-in dates must not change when the user changes their time zone.
- Use IANA time zone identifiers, such as `Africa/Casablanca` or `Europe/Paris`, rather than fixed UTC offsets.

#### 3. Time Zone Change Policy – Future Only
- A user's time zone change applies to future scheduled occurrences only.
- Historical check-ins, pause/resume records, and audit timestamps must remain unchanged.
- The system must record each time zone change, including:
  - Previous time zone.
  - New time zone.
  - Change timestamp (UTC).
  - User or administrator responsible for the change.
- Future schedules and deadlines must use the newly configured time zone.

#### 4. Backend Responsibilities
- The Backend is responsible for determining scheduled occurrences, local dates, editing deadlines, grace periods, and streak calculations.
- The Backend must use the user's configured time zone rather than relying solely on the browser or device clock.
- UTC timestamps are used for storage and calculations involving actual instants; local dates and times are used for habit scheduling.
- Daylight Saving Time (DST) edge cases must be handled and tested before implementation.

### Workspace Membership Policy [Confirmed]

#### 1. Personal Workspace
- Each User has a private personal area to manage their own habits and check-ins.
- Personal habits remain independent of Shared Workspaces.
- A Coach cannot access a user's personal data unless the user has explicitly made it available under an authorized project rule.

#### 2. Multiple Shared Workspaces
- A User may belong to multiple Shared Workspaces simultaneously.
- Each Shared Workspace represents a separate program, cohort, or training group.
- A User may have a different Coach in each Shared Workspace.
- Membership and permissions are managed independently for each Workspace.
- Leaving one Workspace does not affect the user's account, personal habits, or membership in other Workspaces.

#### 3. Workspace Membership and Access Control
- Each membership must have its own workspace-specific role.
- A Coach may access only participants assigned to them within the authorized Workspace.
- A User must not access another member's private records.
- The Backend must enforce Workspace membership, role permissions, and ownership checks on every protected request.

#### 4. Database Implications
- Use a many-to-many relationship between Users and Shared Workspaces through `workspace_members`.
- Enforce a unique constraint on `(workspace_id, user_id)` to prevent duplicate memberships.
- Store the user's role and membership status within the membership record.
- Keep Coach assignments scoped to the relevant Workspace.
- Workspace membership changes must not delete the user's personal data or records in other Workspaces.

### Habit Sharing & Workspace Privacy Policy [Confirmed]

#### 1. User Privacy and Ownership
- Users retain full ownership and control over their personal habits.
- Joining a Workspace does not automatically grant the Coach access to the user's habits.
- Users explicitly choose which habits they want to share with a Coach.
- Unshared habits remain private.

#### 2. Coach Access
- A Coach can view only habits explicitly shared by the User within an authorized Workspace.
- Coach access is limited to the Workspace in which the habit was shared.
- The Coach may view the shared habit's associated progress and Check-ins, subject to the sharing permissions.
- A Coach cannot create, edit, delete, or change the ownership of a User's habits.
- A Coach cannot access habits shared in another Workspace unless separately authorized.

#### 3. Sharing Management
- Users can share or revoke access to their habits.
- Sharing must be explicitly authorized by the User.
- Revoking sharing immediately removes the Coach's future access to the shared habit.
- Sharing and revocation actions must be recorded in Audit History.
- Sharing a habit with one Workspace must not automatically share it with other Workspaces.

#### 4. Admin Permissions
- Admin access to private Habit content is restricted by default (see Restricted Administrative Access Policy below).
- Admin permissions are independent of Workspace membership.
- Admin is a single global platform role. References to "Workspace Admin" in the Coach Assignment, Coach Change Request, and Coach Removal policies mean the platform Admin acting on that Workspace. A per-Workspace Admin role is deferred.
- Administrative access and sensitive modifications must be recorded in Audit History.
#### Restricted Administrative Access Policy [Confirmed]

- Admins have system-level permissions to manage User accounts, Workspaces, memberships, and platform configuration.
- Administrative privileges do not automatically grant unrestricted access to Users' private Habit content, Check-ins, or personal progress records.
- Access to private User content is restricted by default.
- Exceptional access may be granted when a legitimate administrative or operational need exists.
- Exceptional access must require a documented justification.
- All exceptional access to private User data, including viewing and modification, must be recorded in Audit History.
- The Backend must enforce these restrictions independently of frontend visibility or UI controls.
- Admin access restrictions must not prevent authorized system maintenance or essential administrative operations.
#### 5. Backend Authorization
- The Backend must verify User ownership, Workspace membership, Coach assignment, and explicit sharing permissions before returning habit data.
- Frontend visibility controls are not sufficient for authorization.
- Unauthorized access attempts must be rejected by the Backend.
#### 6. Sharing Revocation & Audit History [Confirmed]

- When a User revokes habit sharing, the Coach's access to that habit must be revoked immediately.
- Revocation must take effect at the Backend authorization level, not only in the Frontend.
- Previously authorized Coaches must no longer be able to retrieve the habit or its associated progress and Check-ins.
- Existing sharing records must not be physically deleted.
- The system must retain the original sharing record and record the revocation timestamp (`revoked_at`).
- Sharing and revocation events must be recorded in Audit History, including the User, Habit, Workspace, action, and UTC timestamp.
- Revocation must not delete the original habit, Check-ins, or historical progress.
- Re-sharing a previously revoked habit must create a new sharing record rather than reactivate or overwrite the previous record.

#### Account Deletion, Anonymization & Audit Retention Policy [Confirmed]

- Users may request deletion of their accounts. After approval, the account is removed from active use.
- PII must be deleted or irreversibly anonymized, subject to legal obligations. Pseudonymization alone is not equivalent to anonymization.
- Audit History is not deleted with the account. Retained audit records keep the action, affected resource and UTC timestamp, and reference the actor through an anonymized identifier.
- Audit records are retained only for a documented purpose, for a defined retention period [Pending: duration], with access restricted to authorized Admins.
- Historical and statistical data may be retained only if irreversibly anonymized.
- Backup data follows a defined deletion/retention policy.
- Account deletion is not permission to retain identifiable data indefinitely.
- Compliance with Moroccan Law No. 09-08 and applicable CNDP requirements is required.

**Database Implications:**
- No cascading deletion of audit records.
- The actor reference must survive user anonymization (anonymized actor identifier).
#### Workspace Departure Policy [Confirmed]

- When a User leaves a Shared Workspace, their Habits, Check-ins, and historical progress must be preserved.
- Leaving a Workspace must not delete the User's Habits or associated historical records.
- Any Habit sharing within the departed Workspace must be automatically revoked.
- The assigned Coach must immediately lose access to the User's previously shared Habits and their associated progress and Check-ins within that Workspace.
- Sharing and revocation history must be retained in Audit History.
- Leaving one Workspace must not affect the User's membership, sharing permissions, or access in other Workspaces.
- Leaving a Shared Workspace must not affect the User's account or Personal Workspace.

#### Workspace Rejoining & Sharing Restoration Policy [Confirmed]

- When a User rejoins a previously departed Shared Workspace, previously revoked Habit Shares must remain revoked.
- Rejoining a Workspace must not automatically restore any previous Habit sharing permissions.
- Coaches must not regain access to previously shared Habits solely because the User has rejoined the Workspace.
- The User must explicitly share each Habit again to grant access.
- Each new sharing action must create a new sharing record rather than reactivate a previously revoked share.
- Previous sharing and revocation records must remain available for audit and historical tracking.
### Workspace Membership & Coach Assignment
#### Coach Assignment Policy [Confirmed]

- A Coach may be assigned to a User within a Workspace through either direct Admin assignment or a Coach invitation.
- Admins may directly assign Coaches to Users within their Workspaces.
- Coaches may invite Users to join their coaching relationship within a Workspace.
- A Coach invitation must be explicitly accepted by the User before the assignment becomes active.
- Admins retain oversight and management authority over Coach assignments within their Workspaces.
- Assigning a Coach does not automatically grant access to the User's private Habits, Check-ins, or personal progress.
- Access to Habit data remains subject to the Explicit Habit Sharing Policy.
- Coach assignments must remain scoped to their respective Workspaces and must not automatically grant access to other Workspaces.
#### Coach Change Request Policy [Confirmed]

- Users may request a change of their currently assigned Coach within a Workspace.
- Coach change requests must be submitted to the Workspace Admin for review.
- A change request must remain pending until the Admin approves or rejects it.
- The current Coach assignment must remain unchanged while the request is pending.
- Only an authorized Admin may approve or reject the request.
- Upon approval, the new Coach assignment becomes effective and replaces the previous assignment.
- Rejected requests must not modify the existing Coach assignment.
- All Coach assignment changes, approvals, and rejections must be recorded in Audit History.
- Changing a Coach must not automatically grant access to the User's private Habits or Check-ins. Explicit Habit Sharing rules remain applicable.
### Coach Removal Policy

- When a Workspace Admin removes a Coach from a Workspace, the Coach's assignment is terminated immediately.
- The assignment history must be preserved for auditing purposes.
- Users assigned to the removed Coach become temporarily unassigned until a new Coach is assigned.
- Removing a Coach does not delete or modify users' Habits, Check-ins, or historical progress.
- The removal applies only to the relevant Workspace and does not affect other Workspace memberships or assignments.
---

## 7. Development Roadmap (agreed order)
> Live task tracking (sub-tasks, dependencies, claim-based ownership) lives in `4_ROADMAP.md`. This section defines the agreed phase order.
> Note: the `// PHASE 1/2/3` comments in `backend/prisma/schema.prisma` are **DB build groups** and are unrelated to the numbered development phases below. The entry point is `LandingPage` at `/` (MC-01).
1. **System Design** (current): Business Rules, user permissions, DB ERD, API endpoints, workflows.
2. Environment setup: Node + TypeScript, React + Vite, Express, Python + Flask, PostgreSQL, GitHub. (Verify each service runs with a health check; watch CORS, env vars.)
3. Database: Prisma, schema, relationships, migrations, unique constraints, synthetic seed data.
4. Authentication & Security: register, login, password hashing (Argon2/bcrypt), session/JWT, auth + role middleware, ownership checks.
5. Core Backend: habit CRUD, starter actions, check-in API, Streak Service, history, dashboard statistics; unit tests.
6. AI integration: Flask API, LLM provider, Starter Action + Weekly Nudge endpoints, JSON schema validation, timeouts/rate limits, fallback.
7. Frontend: login/register, user dashboard, habit pages, check-in UI, streak visualization, nudge UI, Admin and Coach workspaces.
8. Integration & testing: notifications, weekly trigger (scheduled jobs), search/filter, calendar view, analytics, unit/integration/authorization/streak/AI/frontend tests.
9. Deployment & documentation: deploy frontend (Netlify), Express, Flask, DB; production env vars; test from an external browser; README; demo data; presentation.

For each phase verify: tasks done, expected output met, dependencies satisfied, difficulties addressed.

Recommended MVP: register/login; create/edit/pause habit; AI Starter Action; daily check-in; streak calculation; history; weekly nudge; personal dashboard; Admin + Coach dashboards; basic role/ownership permissions; category management; PostgreSQL; Express API; Flask AI; validation; tests; deployment. After MVP: calendar matrix, advanced analytics, custom reminder times, export, multilingual UI. MVP order does not remove any mandatory deliverable.

---

## 8. Deliverables & Evaluation [Confirmed]
Required: functional full-stack app; Habit & Check-in Portal; Program & Cohort Workspace; Auth & RBAC; habit management; AI Starter Action generation; daily check-ins; deterministic streaks; weekly nudges; in-app notifications; workspace dashboard; PostgreSQL or MongoDB; input validation & error handling; tests; GitHub repo; README; synthetic demo data; live deployment; final presentation.

README must cover: project overview, architecture, setup instructions, environment variables, database choice, AI service integration, deployment steps.

Evaluation criteria: functional completeness; AI integration quality (real AI tied to habit/check-in data, structured output, validation, fallback – not just a chatbot); frontend & UX (clear, responsive); backend & DB (API design, authorization, streak accuracy, persistence); deployment & documentation.

---

## 9. Security Checklist [Recommendation unless noted]
Password hashing (Argon2/bcrypt); auth middleware; role-based and ownership-based authorization; input validation; rate limiting on auth and AI endpoints; CORS config; secrets in env vars; audit logs for admin actions; HTTPS in production. Coach must only access members actually assigned to them, enforced by the backend even if the ID is known. Middleware chain: Request → Authentication → Role → Ownership → Controller → Response.

---

## 10. Risks
High: streak logic ambiguity; date/time zones; unauthorized data access; invalid AI JSON; AI downtime; duplicate check-ins (use DB unique constraint); too many features (stick to MVP). Medium: deployment across several services (test each independently).

---

## 11. Learning Checklist
**Must know**: TypeScript; async/await & promises; React components/props/state/hooks; React Router and protected routes; REST & HTTP status codes; Express routing & middleware; authentication vs authorization; SQL & PostgreSQL relationships; Prisma & migrations; DB constraints & transactions; Flask REST API; JSON schema validation; Git/GitHub; environment variables.
**Should know**: JWT access/refresh tokens; Zod; TanStack Query; Prisma relations; Vitest/Jest; Postman; Docker basics; CORS; scheduled jobs; responsive design; basic LLM prompt engineering.
**Nice to know**: Redis; background job queues; PostgreSQL indexing; Docker Compose; CI/CD; observability/logging; advanced structured outputs; rate-limiting strategies.

Key concepts to master: authentication vs authorization; middleware; CRUD; ORM; deterministic logic (same input → same streak); service-to-service communication (Express → Flask → LLM); schema validation.

---

## 12. Open Clarification Questions (for the bootcamp instructor)

Only unresolved questions are listed here. Decisions already confirmed by the user must not be treated as pending.

**Business logic:**
- Confirm whether the habit frequency options are limited to Daily and Selected Days.

**Users / Workspace:**
- Can a coach manage participants across multiple workspaces?
- Can the platform have multiple Admins?

**AI:**
- Which LLM provider is allowed by the bootcamp?
- Are weekly nudges generated automatically or on demand?
- What is the maximum allowed Starter Action duration?
- Should previous AI generations be retained?
- Can users edit an AI-generated Starter Action before saving it?

**Notifications / Deployment / Evaluation:**
- Are notifications in-app only, or is email also required?
- Are automatic reminders expected to use scheduled jobs?
- Are there specific design system requirements?
- What is the final deadline, and is the project individual or team-based?
- Are there additional evaluation criteria?

---

## 13. Pre-Code Checklist
- Can explain HabitForge in 2 minutes; understands User/Coach/Admin and role of micro-habits, streaks, nudges.
- Core streak and pause/resume rules confirmed (Section 6). Remaining business rules and role permissions must be finalized before implementation.
- Designs made: Use Case, ER, tables, API endpoints, frontend pages, AI workflow.
- Environment ready: Node + npm, Python env, PostgreSQL, GitHub repo, test run of React/Vite, Express, Flask.
- Planning: MVP defined, modules split, tasks per phase, base tests, synthetic demo data.

---

## 14. Current Progress Tracker (update as we go)

**Phase 4–7 – Implementation: IN PROGRESS** (auth, core backend and main frontend flows are implemented; per-task status lives in `4_ROADMAP.md`)

**Implementation snapshot (2026-12-07, branch `feature/integrate-auth-core`):**
- Backend (Express 5 + Prisma): JWT auth (register/login), auth middleware, RBAC `requireRole`, ownership checks, helmet, rate limiting.
- Modules: `auth`, `habits` (CRUD + 4-status check-in + streak calc), `dashboard` (summary).
- Frontend (React + Vite + TS + TanStack Query): router + protected routes, API client, login/register, dashboard, habit create/edit/detail, check-in UI.
- Tests: `computeStreaks` unit tests (Vitest, 8 cases).
- Known gaps: CORS, Starter Actions (C5.2), Completion Rate (C5.5), Late Check-in (C5.7), Shares/Coach/Workspaces (C5.8), AI endpoints (I6.*), full test coverage.

**Done:**
- User confirmed an interactive in-app AI coach chat with habit suggestions. Data-minimizing context and non-persistence policy selected.
- Project brief analysis and requirements understanding.
- Frontend framework chosen: React + Vite + TypeScript.
- Bootcamp permission for React + Vite confirmed.
- Netlify confirmed for frontend deployment.
- Core streak and completion rules decided (Section 6, items 1–8).
- Pause Policy confirmed: **Exclude Paused Period**.
- Resume Grace Period confirmed: **one-time grace period on the first scheduled day after resuming**.
- Pause/resume history retention confirmed as an implementation requirement.
- Check-in Editing Deadline confirmed: users can edit a previous Check-in until the next scheduled occurrence of the same Habit.
- Admin Override confirmed: Admins can edit expired Check-ins as an administrative exception, with Audit History.
- Backend recalculation of Consistency Streak and Full Completion Rate after accepted edits confirmed as an implementation requirement.
- Late Check-in Request & Approval confirmed: users may request a late Check-in for a past scheduled occurrence, subject to approval by their assigned Coach / Facilitator.
- No fixed submission time limit for late Check-in requests; the assigned Coach / Facilitator evaluates each request individually.
- Approved late Check-ins trigger recalculation of Consistency Streak and Full Completion Rate; pending or rejected requests do not affect these metrics.
- Late Check-in approval and rejection decisions must be recorded in Audit History.
- Per-User Time Zone Strategy confirmed.
- UTC timestamp storage and local-time display confirmed.
- Future Only Time Zone Change Policy confirmed.
- Multi-Workspace Membership confirmed.
- Personal Workspace model confirmed.
- Explicit Habit Sharing and Coach access restrictions confirmed.
- Immediate sharing revocation and sharing history retention confirmed.
- Account Deletion, Anonymization & Audit Retention policy confirmed (merged).
- DST Handling Policy confirmed.
- Habit Editing Policy confirmed (future occurrences only).
- Habit Archiving/Restore (new streak) and Soft Delete/Restore confirmed.
- Missed vs Skipped Policy confirmed.
- Late Check-in: Pending Request & Deletion, Editing during Pending, Cancellation, Resubmission, and Temporary Coach Access confirmed.
- Restricted Administrative Access Policy confirmed.
- Workspace Departure/Rejoining confirmed.
- Coach Assignment, Coach Change Requests, and Coach Removal confirmed.
- REJECTED resubmission rule confirmed (not allowed; Admin exception only).
- Pending Late Check-in Request Restrictions confirmed (archive blocked; auto-cancel on leave / Coach removal / account deletion).
- Database selected: PostgreSQL.
- Simplicity Principle adopted (academic project, scalable structure).
- Global Admin only; `workspace_role` limited to MEMBER / COACH.
**Current task:**
Interactive AI Coach chat (I6.8): authenticated chat UI/API, recent-turn context, minimal own-habit context, rate limit and fallback.
Status: the protected chat page and API client are in the frontend; the authenticated Express route, Flask validation/generation route, per-user habit summary, rate limit, and fallback are implemented. `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` are empty locally, so live replies currently use the labeled fallback until an allowed provider is configured.

**Pending:**
- Confirm user's TypeScript comfort level.
- Choose authentication method and AI provider.
- Define the roles/permissions matrix.
- Define the audit retention period.
- Decide the Archive/Soft Delete data model (`status` + `archived_at` / `deleted_at`) in the ERD.
- Apply Simplicity Principle when designing the ERD (≈ 15 tables).
- Design ERD (including scheduling and pause/resume history fields).
- Prepare API specification (endpoints, request/response).
- Draw workflows and UML diagrams.
- Environment setup, followed by implementation phases.

**Next planned stage after Business Rules:**
**System Design Workshop**
1. Business Rules Specification.
2. Database ERD.
3. API Specification.
4. Workflows and UML diagrams.
