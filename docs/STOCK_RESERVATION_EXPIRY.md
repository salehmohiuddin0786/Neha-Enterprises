# Neha Enterprises — Stock Reservation Expiry Worker (Phase 2E)

Implemented via `runReservationExpiryWorker` in [workersService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/workersService.js) (`POST /admin/workers/reservation-expiry/run`).

- Scans `stock_reservations` where `status = 'active'` and `expires_at <= NOW(3)`.
- Locks each row with `FOR UPDATE`.
- **Safety Gate**: Never releases reservations linked to `confirmed`/`processing`/`packed`/`ready_for_pickup`/`shipped`/`out_for_delivery`/`delivered` orders.
- Reuses Phase 2C `postStockMovement` with `movementType = 'release_reserve'` and unique idempotency key `resv-exp:<reservationId>:<itemId>`.
- Logs execution inside `worker_runs`.
