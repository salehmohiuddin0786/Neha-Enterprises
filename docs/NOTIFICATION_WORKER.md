# Neha Enterprises — Notification Queue Worker (Phase 2E)

Implemented via `runNotificationQueueWorker` in [workersService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/workersService.js) (`POST /admin/workers/notifications/run`).

- Marks `in_app` notifications as `delivered` with attempt logged in `notification_attempts`.
- Keeps external channels (`email`, `sms`, `whatsapp`, `push`) strictly in **`disabled_provider`** until owner configures live providers — never falsely reporting external delivery.
- Retry/backoff columns (`attempts`, `max_attempts`, `next_retry_at`, `last_error`, `processed_at`) added cleanly to `notifications`.
