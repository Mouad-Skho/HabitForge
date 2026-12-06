# Backend

Express + TypeScript API, deployed as a Netlify Function. Prisma ORM connected to a Neon PostgreSQL database.

## Setup
```bash
npm ci
npx prisma generate
```

## Environment Variables

Copy `.env.example` to `.env` and fill in the real values:

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | Neon **pooled** connection string, used by the app at runtime. |
| `DIRECT_URL` | Yes | — | Neon **direct (unpooled)** connection string, used by Prisma migrations. |
| `AI_SERVICE_URL` | Yes | — | Base URL of the Flask AI service (e.g. `http://localhost:5000`). |
| `AI_SERVICE_KEY` | Yes | — | Shared secret sent as `X-API-Key`; must match the AI service value. |
| `JWT_SECRET` | Reserved | — | Reserved for auth (not used by the code yet). |
| `PORT` | No | `3000` | Dev server port. Ignored on Netlify. |

Notes:
- `DATABASE_URL` and `DIRECT_URL` differ only by the host: pooled uses `...-pooler...`, direct drops `-pooler`.
- These variables hold secrets — configure them in the Netlify dashboard, never in `netlify.toml`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local dev server (port 3000). |
| `npm run build` | `prisma generate` + type check. |
| `npm test` | Run tests (Vitest). |
| `npm run lint` | Lint the code. |