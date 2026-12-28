# Neha Enterprises — Background Worker Production Guide & System Health (Phase 4F)

- **Runner**: [runWorkers.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/scripts/runWorkers.js) executes `runAccountingOutboxWorker`, `runReservationExpiryWorker`, and `runNotificationQueueWorker` with `--once` or graceful `SIGINT`/`SIGTERM` interval loop.
- **Verified Smoke Test**: `NODE_ENV=test node src/scripts/runWorkers.js --once` executed cleanly against `neha_enterprises_test` and closed the MySQL pool gracefully (exit `0`).
- **System Health API**: `GET /api/v1/admin/system/health` (`audit:view` gated) exposes uptime, RSS/heap memory, host free memory, DB readiness, outbox/reservation/notification queue counts, masked provider status, and last 10 `worker_runs`. Zero credentials or env vars returned (`phase4.test.js` verified).
