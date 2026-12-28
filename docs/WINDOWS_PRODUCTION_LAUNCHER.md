# Neha Enterprises — Windows Production Launcher (Phase 4C)

Located in `scripts/windows/`:
- `build-production.bat` — validates env, runs `npm ci`, builds Next.js production bundle (`NEXT_PUBLIC_AUTH_MODE=backend`).
- `start-production.bat` — validates env, starts backend (`127.0.0.1:5050`), worker runner (`runWorkers.js`), and Next.js (`127.0.0.1:3000`), recording owned PIDs in `logs/pids/*.pid`.
- `stop-production.bat` — terminates **only** PIDs recorded inside `logs/pids/*.pid`; never kills unrelated Node.js or MySQL processes.
- `restart-production.bat` — stop + 2s pause + start.
- `health-check.bat` — verifies `/api/v1/ready` and frontend HTTP status.
- `backup-database.bat` — runs non-destructive `mysqldump --single-transaction --routines --triggers`.
