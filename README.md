# HabitForge

## Start the local app

Install dependencies once:

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

Then run this from the repository root after starting or restarting your computer:

```bash
npm run dev
```

This starts the API, waits for the database health check, then starts the frontend. The same command from `frontend/` also starts both services. Stop them with `Ctrl+C`.

The app runs at `http://localhost:5173`; the API runs at `http://localhost:3000`.
