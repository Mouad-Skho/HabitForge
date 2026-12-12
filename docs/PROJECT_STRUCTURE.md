# HabitForge — Project Structure

```text
habitforge/
├── netlify.toml                         # build, functions dir, /api proxy, SPA fallback
├── package.json                         # root scripts: dev, build, test
├── docker-compose.yml                   # local: postgres + ai-service
├── .gitignore
├── README.md
│
├── .github/
│   └── workflows/
│       ├── frontend.yml                 # lint + test
│       ├── backend.yml                  # lint + test (with postgres service)
│       └── ai-service.yml               # pytest
│
├── frontend/                            # React + Vite + TS → Netlify (static)
│   ├── public/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── app/
│   │   │   ├── router.tsx
│   │   │   ├── providers.tsx            # QueryClient, AuthProvider
│   │   │   └── guards/
│   │   │       ├── ProtectedRoute.tsx
│   │   │       └── RoleRoute.tsx
│   │   │
│   │   ├── api/
│   │   │   ├── client.ts                # fetch/axios wrapper, 431 handling
│   │   │   └── endpoints/
│   │   │       ├── auth.api.ts
│   │   │       ├── users.api.ts
│   │   │       ├── habits.api.ts
│   │   │       ├── checkins.api.ts
│   │   │       ├── late-requests.api.ts
│   │   │       ├── shares.api.ts
│   │   │       ├── workspaces.api.ts
│   │   │       ├── nudges.api.ts
│   │   │       ├── notifications.api.ts
│   │   │       ├── dashboard.api.ts
│   │   │       └── admin.api.ts
│   │   │
│   │   ├── features/                    # components / hooks / schemas.ts / types.ts
│   │   │   ├── auth/
│   │   │   ├── habits/
│   │   │   ├── checkins/
│   │   │   ├── streaks/
│   │   │   ├── nudges/
│   │   │   ├── notifications/
│   │   │   ├── dashboard/
│   │   │   ├── late-requests/
│   │   │   ├── sharing/
│   │   │   ├── workspaces/
│   │   │   └── admin/                   # users, categories, audit logs
│   │   │
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── HabitsPage.tsx
│   │   │   ├── HabitDetailPage.tsx
│   │   │   ├── CheckInPage.tsx
│   │   │   ├── NudgesPage.tsx
│   │   │   ├── NotificationsPage.tsx
│   │   │   ├── ProfilePage.tsx           # timezone, account deletion
│   │   │   ├── WorkspacePage.tsx
│   │   │   ├── CoachWorkspacePage.tsx
│   │   │   ├── AdminPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                      # Button, Input, Modal, Badge, Toast
│   │   │   └── layout/                  # AppShell, Sidebar, Navbar
│   │   ├── hooks/                       # useAuth, useDebounce
│   │   ├── lib/                         # date display helpers, constants
│   │   ├── types/
│   │   └── styles/index.css             # Tailwind entry
│   │
│   ├── tests/
│   ├── .env.example                     # VITE_API_URL=/api
│   ├── index.html
│   ├── tailwind.config.ts
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── backend/                             # Express + TS + Prisma + Netlify Functions
│   ├── netlify/
│   │   └── functions/
│   │       ├── api.ts                   # serverless(app) + handles /api/*
│   │       ├── generate-missed.ts       # scheduled: hourly
│   │       ├── reminders.ts             # scheduled: reminders / end-of-day
│   │       ├── weekly-nudge.ts          # scheduled: weekly trigger
│   │       └── weekly-nudge-background.ts # long task, calls Flask per user
│   │
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts                      # synthetic demo data
│   │
│   ├── src/
│   │   ├── app.ts                       # Express app (shared by functions + tests)
│   │   ├── dev-server.ts                # local dev only
│   │   ├── routes.ts                    # mounts all modules under /api
│   │   ├── config/
│   │   │   ├── env.ts                   # Zod-validated env vars
│   │   │   └── prisma.ts                # singleton PrismaClient
│   │   │
│   │   ├── middleware/
│   │   │   ├── authenticate.ts
│   │   │   ├── requireRole.ts            # global ADMIN
│   │   │   ├── requireWorkspaceRole.ts   # COACH / MEMBER
│   │   │   ├── ownership.ts
│   │   │   ├── validate.ts
│   │   │   ├── rateLimit.ts
│   │   │   └── errorHandler.ts           # each: routes, controller, service, schema
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/                   # profile, timezone, deletion request
│   │   │   ├── categories/
│   │   │   ├── habits/                  # CRUD, archive, soft delete, restore
│   │   │   ├── habit-pauses/             # pause/resume, grace period
│   │   │   ├── starter-actions/
│   │   │   ├── checkins/                # create, edit, editing deadline
│   │   │   ├── late-requests/            # request, approve, reject, cancel
│   │   │   ├── habit-shares/             # share, revoke
│   │   │   ├── workspaces/              # workspaces + members, leave/rejoin
│   │   │   ├── coach-assignments/        # assign, invite, change permissions
│   │   │   ├── nudges/
│   │   │   ├── notifications/
│   │   │   ├── dashboard/
│   │   │   └── audit/
│   │     │
│   │   ├── domain/                      # pure logic: no Express, no Prisma
│   │   │   ├── streaks/
│   │   │   │   ├── streak-calculator.ts
│   │   │   │   └── completion-rate.ts
│   │   │   ├── scheduling/
│   │   │   │   ├── occurrences.ts
│   │   │   │   ├── deadlines.ts
│   │   │   │   └── dst.ts
│   │   │   └── permissions/
│   │   │       └── access-policy.ts      # sharing + temporary coach access
│   │   │
│   │   ├── integrations/
│   │   │   └── ai/
│   │   │       ├── ai.client.ts          # HTTP call to Flask, short timeout
│   │   │       ├── ai.schemas.ts         # Zod validation of Flask JSON
│   │   │       └── ai.fallback.ts        # templates / rule-based nudges
│   │   │
│   │   ├── jobs/                        # job logic only (triggered by functions)
│   │   │   ├── generate-missed.job.ts
│   │   │   ├── reminders.job.ts
│   │   │   └── weekly-nudge.job.ts
│   │   │
│   │   └── utils/                       # ApiError, asyncHandler, logger
│   │
│   ├── tests/
│   │   ├── unit/                        # streaks, DST, deadlines
│   │   ├── integration/                 # API + test DB
│   │   └── authorization/               # user / coach / admin access
│   │
│   ├── .env.example
│   ├── tsconfig.json
│   └── package.json
│
├── ai-service/                          # Flask + separate server (Railway/Render)
│   ├── app/
│   │   ├── __init__.py                  # create_app()
│   │   ├── config.py
│   │   ├── routes/
│   │   │   ├── health.py                # GET /health
│   │   │   ├── starter_action.py        # POST /api/starter-action
│   │   │   └── weekly_nudge.py          # POST /api/weekly-nudge
│   │   ├── schemas/
│   │   │   ├── starter_action.py        # Pydantic
│   │   │   └── weekly_nudge.py
│   │   ├── services/
│   │   │   ├── llm_client.py            # only file that talks to the LLM provider
│   │   │   ├── starter_action_service.py
│   │   │   └── nudge_service.py
│   │   ├── prompts/
│   │   │   ├── starter_action.txt
│   │   │   └── weekly_nudge.txt
│   │   ├── security/
│   │   │   └── api_key_auth.py           # shared secret Express ↔ Flask
│   │   └── utils/
│   │       └── json_guard.py             # parse/repair LLM JSON
│   │
│   ├── tests/
│   ├── wsgi.py                          # gunicorn entry
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   └── README.md
│
└── docs/
    ├── business-rules.md
    ├── er-diagram/
    ├── uml/
    │   ├── use-case, sequence, activity
    │   ├── endpoint-spec
    │   └── workflows.md                 # create habit, check-in, weekly nudge
    └── deployment.md
```
