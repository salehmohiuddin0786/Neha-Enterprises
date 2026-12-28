# Neha Enterprises — Accounting Worker Reliability Audit (Phase 2F)

- **Atomic Locking**: `SELECT ... FOR UPDATE SKIP LOCKED` inside MySQL transaction (`runAccountingOutboxWorker`).
- **Crash / Replay Safety**: Journal posted with unique `idempotency_key = "outbox:<event_key>"` so retries or crashes cannot double-post.
- **Retry & Dead-Letter**: Exponential backoff `min(3600, 2^(attempt-1) * 30)`s up to `max_attempts = 5`, then transitions cleanly to `dead_letter` with `last_error` preserved.
- **Observability**: Every run logged in `worker_runs`; every attempt logged in `accounting_outbox_attempts`; admin UI exposes `GET /admin/finance/outbox`, `POST /admin/finance/outbox/run`, and `POST /admin/finance/outbox/:id/retry`.
- **Reconciliation Visibility**: Failed/DLQ events surface honestly as `ok: false` in `GET /admin/finance/reconciliation`.
