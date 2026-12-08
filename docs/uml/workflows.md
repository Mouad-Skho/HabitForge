# HabitForge – Core Workflows (S1.4, Phase 1)

Sequence/flow of the three workflows named in §5 of `2_HABITFORGE_PROJECT_CONTEXT.md`.
Diagrams use Mermaid (rendered on GitHub). Formal UML comes in `S1.5`.

Rule enforced everywhere: **Express controls facts (validation, persistence,
streaks). Flask/AI only generates suggestions.**

---

## A. Create Habit with AI (Starter Action)

1. Frontend → `POST /api/habits` (title, goal, categoryId, frequency, scheduledDays, scheduledTime, preferredTime).
2. Express: auth → ownership → validate (Zod) → save `Habit` (status `ACTIVE`).
3. Express → Flask: request Starter Action for the habit context.
4. Flask → LLM → structured JSON `{ starter_action, duration_minutes(=2), explanation, next_step }`.
5. Express: validate JSON (Zod) → save `StarterAction` (source `AI`, isCurrent `true`).
6. Fallback: if Flask/LLM is down → save a template Starter Action (source `TEMPLATE`); habit creation still succeeds.
7. Frontend displays the habit + its Starter Action.

```mermaid
sequenceDiagram
participant FE as Frontend
participant EX as Express
participant FL as Flask/AI
participant LLM
FE->>EX: POST /api/habits
EX->>EX: auth + validate + save Habit
EX->>FL: request Starter Action (context)
alt AI available
FL->>LLM: prompt
LLM-->>FL: JSON suggestion
FL-->>EX: structured JSON
EX->>EX: validate (Zod) + save StarterAction (source=AI)
else AI down
EX->>EX: save template StarterAction (source=TEMPLATE)
end
EX-->>FE: 201 habit + starter action
```

---

## B. Daily Check-in

1. Frontend → `POST /api/checkins` (habitId, checkInDate, status, skipReason?, reflectionNote?).
2. Express: auth → ownership → validate (Zod).
3. Express: check duplicate → `UNIQUE(habit_id, check_in_date)`; reject conflicts with 409.
4. Express: resolve scheduled occurrence + eligibility (user timezone; exclude paused / scheduled-off).
5. Express: save `CheckIn`.
6. Streak service: recompute `currentStreak` / `bestStreak` / Full Completion Rate (handles Grace Period on first scheduled day after resume).
7. Express: refresh dashboard aggregates → 201.

```mermaid
flowchart TD
A[POST /api/checkins] --> B[auth + ownership + validate]
B --> C{duplicate habit+date?}
C -- yes --> X[409 conflict]
C -- no --> D[resolve occurrence + eligibility]
D --> E[save CheckIn]
E --> F[recalc streak + completion rate]
F --> G[update dashboard]
G --> H[201 Created]
```

---

## C. Weekly Nudge

1. Trigger: weekly job or on-demand (§12 open: automatic vs on-demand).
2. Express: compute real stats (check-ins, completion rate, streak changes, skip reasons) — **AI never computes these**.
3. Express → Flask: structured context (stats JSON).
4. Flask → LLM → JSON `{ stats, highlights, friction_points, next_week_actions }`.
5. Express: validate JSON (Zod) → save `WeeklyNudge`.
6. Express: create `Notification` (type `WEEKLY_NUDGE_READY`).
7. Fallback: if Flask/LLM is down → rule-based nudge (source `FALLBACK`); check-ins/streaks unaffected.

```mermaid
sequenceDiagram
participant JOB as Trigger
participant EX as Express
participant FL as Flask/AI
participant LLM
JOB->>EX: run weekly nudge
EX->>EX: compute real stats (facts)
EX->>FL: structured context
alt AI available
FL->>LLM: prompt
LLM-->>FL: JSON nudge
FL-->>EX: structured JSON
EX->>EX: validate (Zod) + save WeeklyNudge
else AI down
EX->>EX: rule-based nudge (source=FALLBACK)
end
EX->>EX: create Notification (WEEKLY_NUDGE_READY)
```

## Open question
- Weekly nudge trigger: automatic (scheduled job) vs on-demand (§12).