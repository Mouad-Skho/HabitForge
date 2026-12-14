# HabitForge – Mentor Challenges Log

This file is the running ledger of **Mentor Challenges** for the HabitForge project.
It implements the "Mentor Challenge" rule from `1_PROJECT_INSTRUCTIONS.md`:

> give me a decision/scenario, let me choose and justify, then confirm or challenge my reasoning.

Legend: **[Open]** = awaiting my decision · **[Decided]** = I chose and it was confirmed · **[Challenged]** = my reasoning was corrected/rejected.

---

## Format of a Mentor Challenge

Each challenge records:

| Field | Meaning |
|---|---|
| **ID** | Sequential identifier (MC-01, MC-02, …) |
| **Topic** | The area under decision |
| **Phase** | Roadmap phase it belongs to (see `4_ROADMAP.md` / §7 of the context file) |
| **Scenario / Question** | The decision or scenario presented |
| **Options** | The possible choices |
| **My Choice** | What I selected |
| **My Justification** | Why I chose it |
| **Mentor Verdict** | Confirm / Challenge + reasoning |
| **Status** | [Open] · [Decided] · [Challenged] |
| **Date** | When it was raised |

---

## Ledger

### MC-01 — Entry Page Type
- **Topic:** Frontend – first page
- **Phase:** 7 (Frontend) · entry routing
- **Scenario / Question:** What is the official entry page for HabitForge?
- **Options:** (A) Public marketing Landing page · (B) Auth (Login/Register) · (C) Onboarding Wizard
- **My Choice:** (A) Public marketing Landing page, implemented as `LandingPage.tsx` on route `/`.
- **My Justification:** A public page explains the product before login and matches the confirmed entry point; the component is named `LandingPage` (page-type convention) and kept static at early phases.
- **Mentor Verdict:** Confirmed — naming kept as `LandingPage` (not `Welcome`) to preserve the "public, pre-auth" meaning and match the `*Page` convention.
- **Status:** [Decided]
- **Date:** 2026-12-06

### MC-02 — Wizard vs Pages Order
- **Topic:** Build order – Onboarding
- **Phase:** 7 (Frontend) · Wizard sits last
- **Scenario / Question:** Should I start with the Wizard, or build some pages first?
- **Options:** (A) Start with the Wizard · (B) Build Auth + Habit pages first, Wizard last
- **My Choice:** (B) Build Auth + Habit pages first, Wizard last.
- **My Justification:** The Wizard wraps Habit creation + AI Starter Action, so it depends on both; building the standalone pages first removes that dependency.
- **Mentor Verdict:** Confirmed — the Wizard becomes a dedicated final task (`F7.11`) instead of being merged into `F7.6`.
- **Status:** [Decided]
- **Date:** 2026-12-06

### MC-03 — Phase 0 vs Phase 1 Order
- **Topic:** Frontend skeleton vs Backend Auth
- **Phase:** 4 (Auth) before 7 (Frontend)
- **Scenario / Question:** Do I build the Router/Layout first, then Auth beneath it, or build the Auth backend first then mount the UI?
- **Options:** (A) Router/Layout first · (B) Auth backend first
- **My Choice:** (B) Auth backend first.
- **My Justification:** Building register/login + middleware + ownership checks first lets the frontend be built against a ready, stable API instead of mocking it.
- **Mentor Verdict:** Confirmed — `Phase 4 (Auth)` stays before `Phase 7 (Frontend)`, matching the roadmap; no reorder needed.
- **Status:** [Decided]
- **Date:** 2026-12-06

### MC-04 — Habit State Transitions Representation
- **Topic:** API design – habit pause/resume/archive/restore
- **Phase:** 5 (Core Backend)
- **Scenario / Question:** How should habit state transitions be represented in the REST API?
- **Options:** (A) `PATCH /api/habits/:id` with `{status}` · (B) dedicated `POST /api/habits/:id/{pause,resume,archive,restore}` · (C) `PATCH` for normal fields + `POST` for sensitive transitions
- **My Choice:** (C) `PATCH` for normal fields + `POST` for sensitive transitions.
- **My Justification:** Normal field edits are plain updates, but pause/resume/archive/restore have side effects (`habit_pauses` row, streak reset on restore, audit), so they deserve explicit action paths; option C keeps simple edits simple without hiding side effects.
- **Mentor Verdict:** Confirmed — matches §6 (transitions with distinct side effects) while respecting the Simplicity Principle (no extra abstraction). Recorded in `docs/api/rest-endpoints.md`.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-05 — Workflow Document Form
- **Topic:** Documentation – format/location of the 3 core workflows
- **Phase:** 1 (System Design)
- **Scenario / Question:** How should the Create Habit, Daily Check-in and Weekly Nudge workflows be documented?
- **Options:** (A) Mermaid text diagrams in `docs/uml/workflows.md` · (B) exported image diagrams · (C) numbered textual steps only
- **My Choice:** (A) Mermaid text diagrams in `docs/uml/workflows.md`.
- **My Justification:** Text-based diagrams are version-controllable and reviewable in PRs, render on GitHub, and live in `docs/uml/` which §4 recommends; images are binary and hard to diff.
- **Mentor Verdict:** Confirmed — keeps diagrams in-repo as text (traceable for the PFE), matches the `docs/uml/` structure, and complements the formal UML in S1.5.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-06 — Applying Partial Indexes & CHECK Constraints
- **Topic:** Database – how Prisma-unsupported constraints are applied
- **Phase:** 3 (Database)
- **Scenario / Question:** Partial indexes and CHECK constraints cannot be expressed in Prisma Schema Language. How should they be applied?
- **Options:** (A) separate manual `prisma/extras.sql` · (B) append to the already-applied `migration.sql` · (C) a dedicated new migration (`migrate dev --create-only`)
- **My Choice:** (C) a dedicated new migration.
- **My Justification:** A migration is replayed automatically by `prisma migrate deploy` on every environment (Neon/local/CI); a separate file is a manual step that can be forgotten, and editing an applied migration breaks checksums.
- **Mentor Verdict:** Confirmed — the only requirement is guaranteed application across all environments; C makes constraints part of the migration history. The 4 `-> extras.sql` comments in `schema.prisma` will be updated to point to the migration.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-07 — Verifying Constraints on the Live DB
- **Topic:** Database – how to verify D3.3 constraints are actually applied
- **Phase:** 3 (Database)
- **Scenario / Question:** How do we prove the partial indexes exist on the live DB, given `psql` is unavailable and `prisma db execute` hides SELECT output?
- **Options:** (A) read-only verification script (SQL via Prisma/tsx) · (B) vitest integration test needs isolated DB · (C) both structural + behavioral
- **My Choice:** (A) a read-only SQL verification script run through Prisma/tsx.
- **My Justification:** It prints the actual rows, needs no extra DB and no `psql` install, and stays read-only (safe on Neon). Behavioral duplicate tests belong to C5.10/T8.5 on an isolated test DB, so B/C would over-scope D3.5.
- **Mentor Verdict:** Confirmed — `prisma/verify_constraints.ts` reported all 9 expected indexes (8 partial + `ci_habit_date_uq`); Phase 3 closed.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-08 — Closing Phase 3 & Ordering Phase 4
- **Topic:** Roadmap – finish Database phase before Auth
- **Phase:** 3 → 4
- **Scenario / Question:** After D3.5, do we finish D3.4 (seed) first, or start Phase 4 (Auth) immediately?
- **Options:** (A) run/finish seed then start A4.1 · (B) mark seed done and jump to A4.1 · (C) run seed + add behavioral constraint tests before Auth
- **My Choice:** (A) seed is complete and already executed.
- **My Justification:** The seed script covers all 15 models with realistic edge cases and was run successfully on a Neon dev branch, so Phase 3 is fully closed and provides ready accounts (admin@/coach@/member@) to test Auth.
- **Mentor Verdict:** Confirmed — Phase 3 closed (D3.1–D3.5 all done); proceed to Phase 4 with A4.1.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-09 — Authentication Mechanism
- **Topic:** Auth – JWT vs sessions
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Which authentication mechanism should Phase 4 use?
- **Options:** (A) JWT access token only · (B) JWT access + refresh token · (C) DB-backed sessions
- **My Choice:** (A) JWT access token only.
- **My Justification:** It is stateless and fits the serverless (Netlify Functions) deployment, needs no session store, `jsonwebtoken` is already installed, and satisfies the Simplicity Principle for an academic MVP; refresh tokens are deferred until needed.
- **Mentor Verdict:** Confirmed — matches §3/§12 and the serverless constraint. Recorded in `docs/api/rest-endpoints.md` and §3 of the context file.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-10 — Auth Module Structure
- **Topic:** Backend – how to structure the first module
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Single flat file, or four-layer module (routes/controller/service/schema)?
- **Options:** (A) four-layer module · (B) single file, split later · (C) two files (routes+service)
- **My Choice:** (A) four-layer module in `modules/auth/`.
- **My Justification:** Auth is the reference pattern the other 14 modules will copy (§4 requires controller/service/data separation); establishing it correctly avoids later re-architecture. The folder was created accordingly.
- **Mentor Verdict:** Confirmed — matches §4; `modules/auth/` built with schema/service/controller/routes.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-11 — Consolidating Constraints into Migration History
- **Topic:** Database – schema drift from a manually-run `migration.sql`
- **Phase:** 3 (Database)
- **Scenario / Question:** The 16 CHECK constraints, `lower(email)`/`lower(name)` unique indexes and 5 extra partial indexes were only in a non-applied `migrations/migration.sql` (run manually on Neon). They were absent from migration history, and the D3.3 migration also guessed two definitions wrong.
- **Options:** (A) consolidate everything into one new idempotent migration · (B) keep relying on the manual file · (C) edit the already-applied D3.3 migration
- **My Choice:** (A) one new idempotent migration `db_constraints`.
- **My Justification:** Makes the constraints part of migration history (applied automatically on every env), uses `migration.sql` as the source of truth (fixing the two wrong D3.3 definitions), and `DROP IF EXISTS` makes it safe on Neon where objects already exist. C is impossible (checksum).
- **Mentor Verdict:** Confirmed — deleted the wrong D3.3 migration, applied `20261207010000_db_constraints` successfully on Neon (`migrate deploy`), and D3.5 is corrected as a fuller check (36 objects, not 9).
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-12 — Register Return Value
- **Topic:** Auth – does register issue a token?
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Should `POST /auth/register` return a JWT (auto-login) or only the user, leaving login to `/auth/login`?
- **Options:** (A) register returns JWT (auto-login) · (B) register returns user only · (C) register returns JWT in a cookie
- **My Choice:** (A) register returns the JWT immediately.
- **My Justification:** Gives a seamless onboarding flow (Landing → Register → Wizard → Dashboard) with no intermediate login; the Wizard (F7.11) then needs no extra auth step. A shared `signToken` is reused by login later.
- **Mentor Verdict:** Confirmed — aligns with MC-02/MC-09 and the Wizard-onboarding flow; C rejected (MC-09 chose header-based JWT, no cookies).
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-13 — Auth Middleware Depth
- **Topic:** Auth – stateless token vs DB-backed check
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Should the auth middleware verify the JWT only, or also load the user from the DB?
- **Options:** (A) verify token only (stateless) · (B) verify + DB lookup for isActive · (C) A by default + optional requireActive
- **My Choice:** (B) verify token and load the user to confirm isActive.
- **My Justification:** isActive matters here (coach removal / account deactivation), so a valid token for a disabled account must be rejected immediately; correctness over micro-optimisation for an academic MVP. A reads `req.user` from claims only.
- **Mentor Verdict:** Confirmed — `authenticate` verifies the JWT then queries the user; verified via the protected `GET /auth/me`.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-14 — Role Middleware Shape
- **Topic:** Auth – how to enforce roles
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Fixed `requireAdmin`, or a `requireRole(...roles)` factory? How to distinguish forbidden from unauthenticated?
- **Options:** (A) `requireRole(...roles)` factory · (B) fixed `requireAdmin` · (C) factory + `requireAdmin` alias
- **My Choice:** (A) `requireRole(...roles)` factory, returning 403 for insufficient role and 401 when unauthenticated.
- **My Justification:** The factory is the standard Express pattern, reuses the same middleware for global roles now and contextual roles later, and keeps 401 (not authenticated) distinct from 403 (authenticated but not allowed).
- **Mentor Verdict:** Confirmed — `requireRole` reads `req.user.globalRole`; verified via the admin-only probe route. Note: `globalRole` (USER/ADMIN) differs from per-workspace `workspaceRole` (MEMBER/COACH), which is checked contextually in A4.5/C5.8.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-15 — Ownership Policy: Build Now vs Defer
- **Topic:** Authorization – where centralized access rules live
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** A4.5 is a policy layer, not an endpoint, and no resources exist yet (C5.x). Build it now, defer it, or build + re-audit?
- **Options:** (A) build the policy layer now · (B) defer until C5.1 · (C) build now + re-audit in C5.x
- **My Choice:** (A) build a centralized policy layer now.
- **My Justification:** §9 requires the backend to reject even a guessed id, so the rule must exist before any C5.x route is written; building it afterward risks "security on paper" patching. Data already exists in the seed (Sara is Yassine's active coach) to test it.
- **Mentor Verdict:** Confirmed — policy lives in `domain/permissions/access-policy.ts` (`assertHabitOwner`, `assertActiveCoachOfMember`, `assertWorkspaceMember`, `canViewHabit`), consumed by C5.x from day one.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-16 — CORS / Helmet / Rate Limiting Config
- **Topic:** Security hardening – HTTP layer
- **Phase:** 4 (Auth & Security)
- **Scenario / Question:** Which CORS origin policy and hardening config to use?
- **Options:** (A) single `FRONTEND_URL` · (B) allow-list (FRONTEND_URL + localhost:5173) · (C) `origin: true`
- **My Choice:** (B) an allow-list combining `FRONTEND_URL` and `localhost:5173`.
- **My Justification:** Serves both local Vite dev and the Netlify deployment without weakening security; (C) would violate §9. Helmet uses defaults; auth/AI endpoints get rate limiters per §9.
- **Mentor Verdict:** Confirmed — helmet defaults + CORS allow-list + `authLimiter`/`aiLimiter`; verified via typecheck.
- **Status:** [Decided]
- **Date:** 2026-12-07

### MC-17 — Habit Status Transitions: Where the Logic Lives
- **Topic:** Core Backend — habit lifecycle (ACTIVE/PAUSED/ARCHIVED)
- **Phase:** 5 (Core Backend)
- **Scenario / Question:** Inline `if`s in the service, a pure `domain/habits/habit-state-machine.ts`, or Prisma hooks?
- **Options:** (A) inline in service · (B) pure state-machine module in `domain/` · (C) Prisma middleware/hooks
- **My Choice:** (B) a pure state-machine module.
- **My Justification:** Keeps the domain rule free of Prisma and I/O (mirrors MC-15's policy layer), makes transitions unit-testable without a DB ahead of C5.10, and prevents transition logic from scattering across layers. Side effects (HabitPause open/close) stay in the service.
- **Mentor Verdict:** Confirmed — `resolveTransition`/`canTransition` guard the rule; `InvalidTransitionError` (409) is translated by the controller. `scheduledDays` is validated by Zod (DAILY => [], SELECTED_DAYS => >= 1 weekday in 1..7).
- **Status:** [Decided]
- **Date:** 2026-12-09

### MC-18 — One Current Starter Action per Habit
- **Topic:** Core Backend — starter_actions history & `is_current`
- **Phase:** 5 (Core Backend)
- **Scenario / Question:** `docs/2` defines `starter_actions` without `is_current`, yet `schema.prisma` enforces a partial unique `sa_one_current_uq`. How to guarantee a single current action?
- **Options:** (A) keep `is_current` + transaction · (B) drop it, use `createdAt` only · (C) keep it + update `docs/2`
- **My Choice:** (C) keep `is_current`, invalidate the old row inside a transaction, and update `docs/2`.
- **My Justification:** `schema.prisma` is the executable source of truth and the partial unique index is already applied/tested; `docs/2` must be aligned to remove the doc/schema conflict.
- **Mentor Verdict:** Confirmed — in `createStarterAction`, `updateMany(isCurrent=true -> false)` runs before `create(isCurrent=true)` inside `$transaction` (Postgres checks the partial index immediately, so order is mandatory). `docs/2` updated.
- **Status:** [Decided]
- **Date:** 2026-12-09

### MC-19 — Centralizing Route-Parameter Validation
- **Topic:** Backend — validating path params before the handler
- **Phase:** 5 (Core Backend)
- **Scenario / Question:** `:id` params reach the service unchecked; an invalid/empty id produced a 500 (`INTERNAL_ERROR`) instead of a clear client error. Where should format validation live?
- **Options:** (A) inline checks in each controller · (B) a shared `validateUuidParam(...names)` middleware factory · (C) rely on Prisma to reject bad ids
- **My Choice:** (B) a shared middleware factory `validateUuidParam(...names)` in `middleware/validate-params.middleware.ts`.
- **My Justification:** Mirrors the `requireRole(...roles)` factory (MC-14) for architectural consistency, rejects a malformed request with `400` before any DB call (no wasted Prisma queries), and is reusable across `habits` / `starter-actions` / `checkins` / `workspaces` under one rule. (C) leaks internal errors as `500` and couples validation to the ORM.
- **Mentor Verdict:** Confirmed — mounted as route-level middleware (e.g. `habitsRouter.use("/:id/starter-actions", validateUuidParam("id"), ...)`), so every nested handler is guarded at once. Silver-lining note: this is an independent defensive improvement, tracked here rather than buried in the C5.2 commit.
- **Status:** [Decided]
- **Date:** 2026-12-09

### MC-20 — Testing Standard for the Backend
- **Topic:** Quality / Testing — how the backend guards against regressions
- **Phase:** 5 (Core Backend)
- **Scenario / Question:** `npm test` passed with `--passWithNoTests` (no real tests), and the C5.2 `is_current` logic had no automated guard. Which testing approach do we adopt now: (A) keep the manual `verify_*` scripts, (B) a unified regression harness, (C) a full Vitest suite?
- **Options:** (A) manual scripts only · (B) unified regression harness now · (C) Vitest suite from the start
- **My Choice:** (B) a single-command regression harness (`backend/prisma/verify_all.ts`, exposed as `npm run verify`) covering all completed modules, with a documented migration to Vitest when the first pure unit lands.
- **My Justification:** Mirrors the existing `verify_*` script pattern (low friction), grows by one line per feature, and returns `exitCode = 1` so it can be wired into CI as a guard rail. The harness is non-destructive (its single write-check rolls back in `finally`). Deferring Vitest avoids config overhead until a pure unit (e.g. `checkin-window`, C5.3) makes it worthwhile.
- **Mentor Verdict:** Confirmed — `npm run verify` reports PASS across state-machine, auth, categories, habits/access-policy and starter-actions `is_current`. CI wiring and Vitest migration are both planned follow-ups.
- **Status:** [Decided]
- **Date:** 2026-12-10

### MC-21 — Guarding the Seed Against Non-Local Databases
- **Topic:** Data safety / Dev environment — where the destructive seed may run
- **Phase:** 5 (Core Backend) · tooling
- **Scenario / Question:** `prisma db seed` begins with `TRUNCATE ... CASCADE` and pointed at the shared Neon database, so a single local run could wipe teammates' data. How do we protect against this: (A) rely on manual care, (B) add a code guard that refuses non-local hosts, (C) move seeding to a per-developer Neon branch?
- **Options:** (A) manual care only · (B) code guard refusing non-local hosts · (C) per-developer Neon branch
- **My Choice:** (B) + (C) combined — a fast-fail guard in `seed.ts` that refuses any non-local host unless `ALLOW_REMOTE_SEED=true`, plus each developer seeding only their own Neon branch (never the shared DB).
- **My Justification:** Turns a silent, irreversible risk (`TRUNCATE` on a shared resource) into a fail-fast constraint, matching the existing `NODE_ENV=production` guard pattern. CI is unaffected because it uses a local Postgres service host (`localhost`). Documented in `backend/.env.example` so teammates know the override.
- **Mentor Verdict:** Confirmed — the guard reads the DB host, blocks remote hosts by default, and stays overridable per-command (`$env:ALLOW_REMOTE_SEED="true"; npm run db:seed`). This is the design-time counterpart to the CI seeding step (MC-20).
- **Status:** [Decided]
- **Date:** 2026-12-11

### MC-22 — Scheduling Logic in a Pure Domain Unit (C5.6)  _(backfilled 2026-12-11)_
- **Topic:** Domain / Scheduling — where occurrence computation lives
- **Phase:** 5 (Core Backend) · C5.6
- **Scenario / Question:** Occurrence generation and DST handling could live in the service layer or in a dedicated pure unit. Where should it go?
- **Options:** (A) inside the service · (B) a pure `domain/scheduling/occurrence.ts` module using Luxon
- **My Choice:** (B) — all scheduling logic in a pure, DB-free, framework-free module built on Luxon.
- **My Justification:** Keeps DST/timezone math isolated from Express and Prisma, making it directly testable and mirroring the pure style of `habit-state-machine.ts`. Prevents duplicating calendar math across services.
- **Mentor Verdict:** Confirmed — validated by PR #11 and the TC-01..10 matrix in `verify_all`. Recorded retroactively: the decision was made during C5.6 but its log entry was initially omitted.
- **Status:** [Decided]
- **Date:** 2026-12-11

### MC-23 — Scheduling Unit Shape & Deadline Representation (C5.6)
- **Topic:** Domain / Scheduling — where occurrence & deadline logic lives, and how deadlines are modelled
- **Phase:** 5 (Core Backend) · C5.6
- **Scenario / Question:** C5.6 must resolve occurrences, DST transitions and deadlines. Where does the logic live, and how do we represent a "deadline" (relative vs fixed) given the schema has no field distinguishing them?
- **Options:** (A) logic in the service layer · (B) pure `domain/scheduling/occurrence.ts` + a `DeadlinePolicy` union with no DB field · (C) pure module + an explicit `deadlineKind` column
- **My Choice:** (B) — a pure Luxon-based module (`occurrence.ts`), with deadlines modelled as a discriminated union `DeadlinePolicy = FIXED_LOCAL | RELATIVE` and **no schema change**.
- **My Justification:** Matches MC-22 (pure, DB-free, testable) and keeps the DB untouched (no migration). The current editing window (next occurrence's `scheduled_time`, ctx Editing Deadline) is the special case `FIXED_LOCAL`; a `RELATIVE` policy stays available for future rules (e.g. auto-`MISSED`) without breaking callers. Mirrors the pure style of `habit-state-machine.ts`.
- **Mentor Verdict:** Confirmed — `FIXED_LOCAL` honors C7 (no DST extension) and `RELATIVE` honors C6 (shifts with the occurrence). A TC matrix (1-10) covers DAILY/SELECTED_DAYS, forward-gap, backward-ambiguity, isolation, deadline, and cross-timezone cases.
- **Status:** [Decided]
- **Date:** 2026-12-11

### MC-24 — Check-in Editing Window (C5.3)
- **Topic:** Domain / Check-ins — where the editing-deadline rule lives and how it is enforced
- **Phase:** 5 (Core Backend) · C5.3
- **Scenario / Question:** C5.3 allows editing a Check-in until the next occurrence's `scheduled_time`. Where does that window logic live, and what is the scope of the first C5.3 PR: (A) a pure `domain/checkins/checkin-window.ts` consuming scheduling output, plus POST/GET/PATCH, with auto-`MISSED` deferred — or (B) put the window logic in the service and generate `MISSED` inside C5.3?
- **Options:** (A) pure window unit (reuses `editingDeadlineUtc`) + register/read/edit, auto-`MISSED` deferred · (B) window logic in service + auto-`MISSED` now · (C) register/read only (defer edits)
- **My Choice:** (A) — a pure `checkin-window.ts` unit built on C5.6's `editingDeadlineUtc`, three endpoints (POST/GET/PATCH), all four statuses accepted, and automatic `MISSED` generation deferred.
- **My Justification:** Keeps the deadline rule pure and testable (mirrors MC-22/MC-23), reusing scheduling output instead of duplicating DST/timezone math. The unique `(habitId, checkInDate)` constraint already enforces one check-in per day (ctx). Auto-`MISSED` needs a scheduled sweep (cron/background) and deserves its own decision, so it is out of scope here.
- **Mentor Verdict:** Confirmed — the window is a pure function over (config, local date, now); the service computes `now` server-side and PATCH rejects after the deadline (E3/E4/E5). This also validates the earlier decision to block C5.3 on C5.6.
- **Status:** [Decided]
- **Date:** 2026-12-11

### MC-25 — Check-ins Route Surface Alignment (C5.3)
- **Topic:** API design — the URL surface of the check-ins endpoints
- **Phase:** 5 (Core Backend) · C5.3
- **Scenario / Question:** The first C5.3 build nested all three endpoints under the habit (`/habits/:id/check-ins`), but the approved `docs/api/rest-endpoints.md` defines create/edit at the root (`POST /api/checkins`, `PATCH /api/checkins/:id`) and only the read nested (`GET /api/habits/:id/checkins`). Which side moves: (A) change the code to match the documented surface, or (B) change the docs to match the code?
- **Options:** (A) match code to the approved docs · (B) match docs to the existing code
- **My Choice:** (A) — reshape the routes to the documented surface.
- **My Justification:** `rest-endpoints.md` is the agreed source of truth (S1.3) and the frontend API client is derived from it, so the code must follow the doc, not the reverse. Placing create/edit at the root also matches the payload, which already carries `habitId` in the body.
- **Mentor Verdict:** Confirmed — `POST /api/checkins`, `PATCH /api/checkins/:id`, `GET /api/habits/:id/checkins`. For edits the service derives `habitId` from the loaded record and still enforces ownership via `loadSchedule`.
- **Status:** [Decided]
- **Date:** 2026-12-12

### MC-26 — Pure Streak Calculator Domain Unit (C5.4)
- **Topic:** Domain / Streaks — where progress metrics are computed and under which rules
- **Phase:** 5 (Core Backend) · C5.4
- **Scenario / Question:** C5.4 computes Consistency Streak (and later Full Completion Rate). Where does this logic live, and how do we handle the ambiguous cases: today's uncommitted occurrence, the source of scheduled days, the start bound, and when a scheduled day becomes an implicit `MISSED`?
- **Options:** (A) compute streaks in the service from raw rows · (B) a pure `domain/streaks/streak-calculator.ts` consuming scheduling output + check-ins + pauses · (C) compute in the AI service
- **My Choice:** (B) — a pure, DB-free unit. Sub-decisions: (س1) current streak counts up to the last occurrence whose window closed, today never breaks early; (س2) scheduled days are generated via `occurrencesInRange` (a scheduled day without a check-in becomes an implicit `MISSED` once elapsed); (س3) the window starts at `max(createdAt, streakResetOn)`; (س4) C5.4 returns streak only (current/best/total) — the completion rate is C5.5; (ن5) a scheduled day "elapses" at its editing deadline (`editingDeadlineUtc`), matching the approved generation of `MISSED`.
- **My Justification:** Mirrors MC-22/MC-23/MC-24 (pure, testable, no IO) and honors the hard constraint that streaks are computed by the backend domain, **never by AI** (ctx §2.30). Generating occurrences reuses the DST-aware scheduler instead of duplicating calendar math; starting at `streakResetOn` respects the Restore-resets-streak rule while keeping `best`/history; using the editing deadline as the break point is consistent with the existing late/`MISSED` semantics.
- **Mentor Verdict:** Confirmed — the unit emits a per-day trace (`SUCCESS|BREAK|EXCLUDED|GRACE`) so tests assert the *reason* per day, not only the totals. Pause days are EXCLUDED; the first scheduled day after a resume is a GRACE day (a `MISSED` there preserves the streak but stays eligible). Validated by ST-01..ST-10 plus the two worked examples in ctx §6.
- **Status:** [Decided]
- **Date:** 2026-12-12

---

## Rules for this log
- Challenges are processed **phase by phase**, alongside the matching phase in `4_ROADMAP.md`.
- One challenge is raised and decided at a time (per the "one main question" rule).
- A decision only becomes `Confirmed` in `2_HABITFORGE_PROJECT_CONTEXT.md` after my explicit choice — record the conflict there if any.
- Never invent requirements here; label anything not in the brief as **Assumption** or **Recommendation**.