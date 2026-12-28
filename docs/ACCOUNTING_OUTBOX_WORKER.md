# Neha Enterprises — Accounting Outbox Worker (Phase 2E)

Source of truth: `runAccountingOutboxWorker` in [workersService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/workersService.js).

## Features
- Additive retry/DLQ columns added to `accounting_event_outbox`: `attempts`, `max_attempts`, `next_retry_at`, `locked_by`, `locked_at`, `last_error`, `journal_id`, `processed_at`.
- Per-attempt log: `accounting_outbox_attempts`. Worker run audit: `worker_runs`.
- **Concurrent worker safety**: `SELECT ... FOR UPDATE SKIP LOCKED` inside transaction prevents duplicate claiming.
- **Exponential backoff**: `min(3600, 2^(attempt-1) * 30)` seconds.
- **Dead-letter handling**: marks `dead_letter` after `max_attempts` (default `5`); never silently discards failed financial events.
- **Idempotency**: posts journal with `idempotencyKey = "outbox:<event_key>"` so a crash mid-run cannot double-post.
- **Admin UI/API**: `GET /admin/finance/outbox`, `POST /admin/finance/outbox/run`, `POST /admin/finance/outbox/:id/retry`.
