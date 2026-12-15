# HabitForge – REST API Endpoints (S1.3, Phase 1)

Source of truth for the API surface. Derived from `schema.prisma` models and
the Business Rules (§6 of `2_HABITFORGE_PROJECT_CONTEXT.md`).
Legend: **Access** = public / auth / role / owner / coach / Admin.

## Conventions
- Base path: `/api`  ·  Auth: `Authorization: Bearer <JWT access token>`
- Errors: `{ "error": { "code": string, "message": string } }`
- Timestamps: ISO-8601 UTC  ·  `check_in_date`: user-local calendar date
- Pagination: `?page&limit` on list endpoints

## Endpoints

| Unit | Method | Path | Access | Body (main fields) | Success | Notes |
|---|---|---|---|---|---|---|
| Health | GET | /api/health | public | – | 200 | exists (routes.ts) |
| Health | GET | /api/health/db | public | – | 200 | exists |
| Health | GET | /api/health/ai | public | – | 200 | exists |
| Auth | POST | /api/auth/register | public | name,email,password,timezone | 201 | hash password |
| Auth | POST | /api/auth/login | public | email,password | 200 | issue token |
| Auth | POST | /api/auth/logout | auth | – | 204 | |
| Auth | POST | /api/auth/refresh | auth | – | 200 | if refresh tokens used |
| Auth | GET | /api/auth/me | auth | – | 200 | current user |
| Users | GET | /api/users/me | auth | – | 200 | |
| Users | PATCH | /api/users/me | auth | name?,timezone? | 200 | tz change → audit |
| Users | POST | /api/users/me/deletion-request | auth | reason? | 202 | anonymization |
| Users | GET | /api/users | Admin | – | 200 | ?search&role |
| Categories | GET | /api/categories | auth | – | 200 | active only |
| Categories | POST | /api/categories | Admin | name,description? | 201 | |
| Categories | PATCH | /api/categories/:id | Admin | name?,description?,isActive? | 200 | |
| Habits | GET | /api/habits | owner | – | 200 | ?status&categoryId |
| Habits | POST | /api/habits | owner | title,goal,categoryId,frequency,scheduledDays,scheduledTime,preferredTime | 201 | |
| Habits | GET | /api/habits/:id | owner/coach | – | 200 | coach if shared |
| Habits | PATCH | /api/habits/:id | owner | subset of fields | 200 | future occurrences only |
| Habits | DELETE | /api/habits/:id | owner | – | 204 | soft delete |
| Habits | POST | /api/habits/:id/pause | owner | – | 200 | transition (MC-04=C) |
| Habits | POST | /api/habits/:id/resume | owner | – | 200 | transition (MC-04=C) |
| Habits | POST | /api/habits/:id/archive | owner | – | 200 | transition (MC-04=C) |
| Habits | POST | /api/habits/:id/restore | owner | – | 200 | transition (MC-04=C) |
| Starter Actions | POST | /api/habits/:id/starter-action | owner | regenerate? | 201 | AI generation |
| Starter Actions | GET | /api/habits/:id/starter-actions | owner/coach | – | 200 | history |
| Starter Actions | POST | /api/habits/:id/starter-actions | owner | actionText,explanation?,nextStep?,durationMinutes | 201 | manual |
| Check-ins | POST | /api/checkins | owner | habitId,checkInDate,status,skipReason?,reflectionNote? | 201 | UNIQUE habit/date |
| Check-ins | PATCH | /api/checkins/:id | owner | status?,skipReason?,reflectionNote? | 200 | within editing deadline |
| Check-ins | GET | /api/habits/:id/checkins | owner/coach | – | 200 | ?from&to |
| Check-ins | POST | /api/checkins/:id/override | Admin | status,reason | 200 | admin override + audit |
| Late Requests | POST | /api/late-requests | owner | habitId,requestedDate,requestedStatus,reason | 201 | PENDING |
| Late Requests | GET | /api/late-requests | owner/coach | – | 200 | ?status |
| Late Requests | POST | /api/late-requests/:id/cancel | owner | – | 200 | PENDING only |
| Late Requests | POST | /api/late-requests/:id/approve | coach | decisionNote? | 200 | creates check-in |
| Late Requests | POST | /api/late-requests/:id/reject | coach | decisionNote? | 200 | |
| Workspaces | GET | /api/workspaces | auth | – | 200 | my memberships |
| Workspaces | POST | /api/workspaces | Admin | name,description? | 201 | |
| Workspaces | GET | /api/workspaces/:id | member | – | 200 | |
| Workspaces | PATCH | /api/workspaces/:id | Admin | name?,description? | 200 | |
| Workspaces | GET | /api/workspaces/:id/members | member | – | 200 | |
| Workspaces | POST | /api/workspaces/:id/members | Admin | userId,workspaceRole | 201 | |
| Workspaces | DELETE | /api/workspaces/:id/members/:memberId | Admin | – | 204 | status LEFT/REMOVED |
| Workspaces | POST | /api/workspaces/:id/leave | member | – | 200 | revoke shares |
| Assignments | POST | /api/workspaces/:id/assignments | Admin | coachMemberId,memberId | 201 | PENDING invite |
| Assignments | GET | /api/workspaces/:id/assignments | Admin/coach | – | 200 | |
| Assignments | POST | /api/assignments/:id/accept | coach | – | 200 | |
| Assignments | POST | /api/assignments/:id/remove | Admin | reason? | 200 | |
| Change Requests | POST | /api/workspaces/:id/change-requests | member | currentAssignmentId,preferredCoachMemberId?,reason | 201 | |
| Change Requests | POST | /api/change-requests/:id/approve | Admin | decisionNote? | 200 | |
| Change Requests | POST | /api/change-requests/:id/reject | Admin | decisionNote? | 200 | |
| Shares | POST | /api/habits/:id/shares | owner | workspaceId | 201 | |
| Shares | GET | /api/habits/:id/shares | owner | – | 200 | |
| Shares | DELETE | /api/habits/:id/shares/:shareId | owner | – | 204 | revoke (revoked_at) |
| Nudges | GET | /api/nudges | auth | – | 200 | ?weekStart |
| Nudges | GET | /api/nudges/:id | auth | – | 200 | |
| Nudges | POST | /api/nudges/:id/read | auth | – | 200 | |
| Nudges | POST | /api/nudges/:id/helpful | auth | isHelpful | 200 | |
| Nudges | POST | /api/nudges/regenerate | auth | – | 201 | AI regeneration |
| AI Coach | POST | /api/ai/chat | auth | message,history[] | 200 | recent turns + minimal own-habit summary; no persistence |
| Notifications | GET | /api/notifications | auth | – | 200 | ?unread |
| Notifications | POST | /api/notifications/:id/read | auth | – | 200 | |
| Notifications | POST | /api/notifications/read-all | auth | – | 200 | |
| Dashboard | GET | /api/dashboard | auth | – | 200 | ?from&to&categoryId |

### AI Coach contract (I6.8)

`POST /api/ai/chat` requires the user's JWT. The frontend sends the current message and up to 10 recent turns:

```json
{
  "message": "How can I make reading a daily habit?",
  "history": [
    { "role": "user", "content": "I want to read more." },
    { "role": "assistant", "content": "What usually gets in the way?" }
  ]
}
```

The response is `{ "reply": "...", "source": "AI" | "FALLBACK" }`. Express derives a small habit summary from the authenticated user's own active/paused habits and recent completion totals. Do not accept habit context from the client, send reflection notes or raw check-in history, or persist chat turns.

## Open decisions impacting this file
- Whether nudges are generated automatically or on demand (§12).
