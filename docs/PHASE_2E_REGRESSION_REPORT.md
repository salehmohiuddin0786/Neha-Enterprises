# Neha Enterprises — Phase 2E Regression Report

- **Frontend Unit Tests**: **`36/36` PASS** (`262.7ms`) across `phase1c`–`phase1g`.
- **Backend Jest Suites**: **`5/5` suites, `31/31` tests PASS** (`phase2a`, `phase2b`, `phase2c`, `phase2d`, `phase2e`).
- **Key Defects Caught & Fixed During Phase 2E**:
  1. `accounting_event_outbox.status` ENUM only allowed `('pending', 'processed')` — fixed cleanly via additive migration `20261228000700` extending ENUM to `('pending','processing','processed','posted','failed','dead_letter')`.
  2. `runReservationExpiryWorker` updated to match exact Phase 2C `postStockMovement(payload, transaction)` signature (`release_reserve`) and `stock_reservation_items` schema (`status='active'`, `quantity`).
  3. Phase 2E `AdminFinanceView` and `AdminDashboardView` wired directly to live MySQL APIs in backend mode while preserving Phase 1 demo mode intact.
