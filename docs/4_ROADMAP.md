# HabitForge – Development Roadmap & Task Tracker

Companion to `2_HABITFORGE_PROJECT_CONTEXT.md` (Section 7 = agreed phase order).
This file is the **shared task board** for the two-person team.
Update statuses as work progresses; keep one source of truth for branches/PRs.

Legend: ✅ Done · 🚧 In Progress · ⬜ Not Started · 🔒 Blocked
Ownership model: **claim-based** — every task is open to both teammates. Leave `TBD` until you start a task, then write your name in `Owner`.
`Depends on` lists Task IDs that must be finished first; do not start a task whose dependencies are not ✅.

---

## Phase Overview

| Phase | Title | Owner | Progress | Status |
|---|---|---|---|---|
| 1 | System Design | Mouad-Skho | ~70% | 🚧 |
| 2 | Environment Setup | Mouad-Skho | ~60% | 🚧 |
| 3 | Database | Mouad-Skho | 100% | ✅ |
| 4 | Auth & Security | Mouad-Skho | 100% | ✅ |
| 5 | Core Backend | Mouad-Skho | ~55% | 🚧 |
| 6 | AI Integration | TBD | ~5% | ⬜ |
| 7 | Frontend | TBD | ~5% | ⬜ |
| 8 | Integration & Testing | TBD | 0% | ⬜ |
| 9 | Deployment & Documentation | TBD | 0% | ⬜ |

---

## Phase 1 – System Design

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| S1.1 | Finalize Business Rules (Section 6) | Mouad-Skho | – | ✅ |
| S1.2 | Final ERD + Prisma schema | Mouad-Skho | S1.1 | ✅ |
| S1.3 | Enumerate REST API endpoints (input/output/status codes) | Mouad-Skho | S1.1 | ✅ |
| S1.4 | Workflows: Create Habit, Daily Check-in, Weekly Nudge | Mouad-Skho | S1.1 | ✅ |
| S1.5 | UML: Use Case, ER, Class, Sequence, Activity | TBD | S1.2 | ⬜ |

## Phase 2 – Environment Setup

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| E2.1 | Monorepo folders (frontend/ backend/ ai-service/ docs/) | Mouad-Skho | – | ✅ |
| E2.2 | Frontend running: React + Vite + TS + Tailwind 4 | Mouad-Skho | – | ✅ |
| E2.3 | Backend running: Express 5 + TS + serverless-http | Mouad-Skho | – | ✅ |
| E2.4 | AI service running: Flask + Pydantic | Mouad-Skho | – | ✅ |
| E2.5 | PostgreSQL local + Neon (pooled/direct URLs) | Mouad-Skho | – | 🚧 |
| E2.6 | GitHub repo + CI (ci.yml, 3 jobs) | Mouad-Skho | – | 🚧 |
| E2.7 | Verify 3 health checks (api, db, ai) | TBD | E2.5 | ⬜ |

## Phase 3 – Database

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| D3.1 | Prisma schema (15 models, enums, relations) | Mouad-Skho | S1.2 | ✅ |
| D3.2 | Initial migration applied | Mouad-Skho | D3.1 | ✅ |
| D3.3 | Partial indexes + constraints (dedicated migration) | Mouad-Skho | D3.2 | ✅ |
| D3.4 | Synthetic seed data (seed.ts) | Mouad-Skho | D3.2 | ✅ |
| D3.5 | Verify constraints (UNIQUE habit/date, partial unique) | Mouad-Skho | D3.3 | ✅ |

## Phase 4 – Auth & Security

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| A4.1 | Register endpoint + password hashing (bcrypt) | Mouad-Skho | D3.1 | ✅ |
| A4.2 | Login endpoint + token/session (JWT access token) | Mouad-Skho | A4.1 | ✅ |
| A4.3 | Auth middleware (verify token + isActive check) | Mouad-Skho | A4.2 | ✅ |
| A4.4 | Role middleware (ADMIN / COACH / MEMBER) | Mouad-Skho | A4.3 | ✅ |
| A4.5 | Ownership checks (centralized policy layer) | Mouad-Skho | A4.4 | ✅ |
| A4.6 | helmet, CORS, rate limiting on auth/AI | Mouad-Skho | A4.1 | ✅ |

## Phase 5 – Core Backend

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| C5.0 | Categories (read-only `GET /api/categories`) – support module | Mouad-Skho | A4.5 | ✅ |
| C5.1 | Habit CRUD (create/edit/pause/resume/archive) | Mouad-Skho | A4.5, C5.0 | ✅ |
| C5.2 | Starter Actions module (history, is_current) | Mouad-Skho | C5.1 | ✅ |
| C5.3 | Check-in API (4 statuses, unique per date) | Mouad-Skho | C5.1, C5.6 | ✅ |
| C5.4 | Streak domain: streak-calculator.ts | Mouad-Skho | C5.3 | ✅ |
| C5.5 | Completion Rate (Eligible Days) | TBD | C5.4 | ⬜ |
| C5.6 | Scheduling: occurrences, deadlines, DST | Mouad-Skho | C5.1 | ✅ |
| C5.7 | Late Check-in Requests module | TBD | C5.3 | ⬜ |
| C5.8 | Habit Shares + Coach Assignments + Workspaces | TBD | A4.4 | ⬜ |
| C5.9 | Dashboard aggregation | TBD | C5.4 | ⬜ |
| C5.10 | Unit tests (streak, deadlines, DST, ownership) | TBD | C5.5 | ⬜ |

> **Regression harness (done):** `backend/prisma/verify_all.ts` + `npm run verify` runs a
> cross-module regression check (state-machine, auth, categories, habits/access-policy,
> starter-actions `is_current`, scheduling, check-in window, check-ins db, streak calculator)
> — 38 checks, all green.
> Merged via PR #4; extend it with one line per new module. Foundation for C5.10 / MC-20.
> **Scheduling domain unit (MC-22/23):** `backend/src/domain/scheduling/occurrence.ts` — pure
> Luxon module (occurrences, DST C1/C2, `DeadlinePolicy` FIXED_LOCAL|RELATIVE). Merged via PR #11;
> now wired into the check-ins service.
> **Streak domain unit (MC-26):** `backend/src/domain/streaks/streak-calculator.ts` — pure module
> (Consistency Streak, pause/Grace, restore) consuming scheduling output; cache sync pending.

## Phase 6 – AI Integration

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| I6.1 | ai-service structure (routes/schemas/services/prompts) | TBD | E2.4 | ⬜ |
| I6.2 | LLM provider client + smoke test | TBD | I6.1 | ⬜ |
| I6.3 | Starter Action endpoint (Pydantic schema) | TBD | I6.2 | ⬜ |
| I6.4 | Weekly Nudge endpoint | TBD | I6.2 | ⬜ |
| I6.5 | Express→Flask client + Zod validation of AI JSON | TBD | I6.3 | ⬜ |
| I6.6 | Timeouts + rate limits | TBD | I6.5 | ⬜ |
| I6.7 | Fallback (template/rule-based) when AI down | TBD | I6.5 | ⬜ |

## Phase 7 – Frontend

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| F7.1 | Router + layout + protected routes | TBD | – | ⬜ |
| F7.2 | LandingPage (`/`, public, static) | TBD | F7.1 | ⬜ |
| F7.3 | Login / Register pages | TBD | F7.1, A4.2 | ⬜ |
| F7.4 | API client + TanStack Query setup | TBD | F7.1 | ⬜ |
| F7.5 | User Dashboard | TBD | C5.9 | ⬜ |
| F7.6 | Habit pages (list/create/edit) | TBD | C5.1 | ⬜ |
| F7.7 | Check-in UI | TBD | C5.3 | ⬜ |
| F7.8 | Streak visualization + history | TBD | C5.4 | ⬜ |
| F7.9 | Weekly Nudge UI | TBD | I6.4 | ⬜ |
| F7.10 | Admin & Coach workspaces | TBD | C5.8 | ⬜ |
| F7.11 | Onboarding Wizard (last; wraps Habit creation + AI Starter Action) | TBD | F7.6, I6.3 | ⬜ |

## Phase 8 – Integration & Testing

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| T8.1 | In-app Notifications | TBD | C5.8 | ⬜ |
| T8.2 | Weekly trigger (scheduled job) | TBD | I6.4 | ⬜ |
| T8.3 | Search & filtering | TBD | F7.6 | ⬜ |
| T8.4 | Weekly Habit Matrix (calendar grid) | TBD | F7.7 | ⬜ |
| T8.5 | Integration + authorization + streak + AI tests | TBD | T8.1 | ⬜ |

## Phase 9 – Deployment & Documentation

| ID | Task | Owner | Depends on | Status |
|---|---|---|---|---|
| P9.1 | Deploy frontend (Netlify) | TBD | F7.* | ⬜ |
| P9.2 | Deploy backend (Railway) | TBD | C5.* | ⬜ |
| P9.3 | Deploy AI service (Railway) | TBD | I6.* | ⬜ |
| P9.4 | Production env vars + external browser test | TBD | P9.1 | ⬜ |
| P9.5 | README (setup, env, architecture, deploy) | TBD | P9.2 | ⬜ |
| P9.6 | Demo data + final presentation | TBD | P9.4 | ⬜ |

---

## Team Workflow

Per `CONTRIBUTING.md`:
- Never push to `main`. One branch per task.
- Branch naming: `feature/`, `fix/`, `refactor/`, `docs/`.
- Every change goes through a Pull Request; CI checks must pass; ≥ 1 approval.
- Keep PRs small and focused; resolve review comments before merging.

Claiming a task: pick any ⬜ task whose dependencies are ✅, write your name in `Owner`, set its Status to 🚧, and open a branch.
Suggested branch pattern: `feature/<task-id>-<slug>` (e.g. `feature/c5.4-streak-calculator`).

## Merged Pull Requests

| PR | Branch | Scope | Status |
|---|---|---|---|
| #1 | feature/c5.1-habit-crud | C5.1 Habit CRUD + state machine; categories read-only | ✅ merged |
| #2 | fix/auth-password-hash-field | Restore `passwordHash` field (login 500) | ✅ merged |
| #3 | feature/c5.2-starter-actions | C5.2 Starter Actions + route-param validation (MC-19) | ✅ merged |
| #4 | feature/testing-harness | Regression harness (`verify_all`) + `npm run verify` (MC-20) | ✅ merged |
| #5 | docs/close-c5.2-harness | Close C5.2 + record harness (MC-20), merged-PR log, phase-5 progress | ✅ merged |
| #6 | docs/c5.3-depends-c5.6 | Block C5.3 on C5.6; start C5.6 | ✅ merged |
| #7 | ci/add-verify-harness | CI: seed DB + run regression harness (MC-20) | ✅ merged |
| #8 | fix/schema-comment-swallow | Un-swallow `Category.description` + `CoachAssignment` `@@map` | ✅ merged |
| #9 | chore/seed-guard | Refuse seeding non-local databases (MC-21) | ✅ merged |
| #10 | docs/mc-21-seed-guard | Record MC-21 seed guard + sync merged-PR log (#5-#9) | ✅ merged |
| #11 | feature/c5.6-scheduling-occurrence | Pure scheduling occurrence + deadline policies (MC-22/23) | ✅ merged |
| #12 | docs/c5.6-scheduling-merged | Mark C5.6 scheduling unit merged (#11) + sync PR log | ✅ merged |
| #13 | feature/c5.3-checkin-api | C5.3 Check-in API (4 statuses, edit window) + route-surface alignment (MC-24/25) | ✅ merged |
| #14 | feature/c5.4-streak-calculator | C5.4 pure streak calculator (MC-26) + regression tests; roadmap owner sync | ✅ merged |

## Open Decisions

- ~~Auth type: JWT vs secure sessions.~~ → JWT access token (decided: MC-09).
- ~~Testing standard: manual scripts vs unified harness vs Vitest.~~ → unified regression harness now (`npm run verify`); migrate to Vitest when the first pure unit lands (decided: MC-20).
- ~~Seeding a shared DB by accident.~~ → code guard refuses non-local hosts + per-developer Neon branch (decided: MC-21).
- LLM provider (free tier).
- Most `docs/2_...` Section 12 open questions.