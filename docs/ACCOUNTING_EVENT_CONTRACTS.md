# Neha Enterprises — Accounting Event Contracts (Phase 2D)

Reuses existing `accounting_event_outbox` table via `emitAccountingEvent` in [orderEngineService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/orderEngineService.js).

## Idempotent Outbox Pattern
- Uses `INSERT IGNORE` keyed on unique `event_key` inside the originating MySQL transaction so commercial state and financial events commit or roll back atomically.
- Status starts as `pending` — Phase 2E double-entry posting worker consumes these events into balanced journal entries.
- Events emitted in Phase 2D: checkout order placement, payment capture webhooks, POS sales completion, returns, and refunds.
- Zero premature/unbalanced journal entries are auto-posted in Phase 2D.
