# Neha Enterprises — Stock Reservation Architecture (Phase 2C)

- **Tables**: `stock_reservations` (`reference`, `idempotency_key`, `purpose`, `expires_at`, `status`) + `stock_reservation_items`.
- **Concurrency Safety**: Sorts reservation items deterministically by `balance_key` before locking `stock_balances` rows via `SELECT ... FOR UPDATE`, eliminating overselling and reducing deadlock probability.
- **Proven Race Protection**: `Promise.all` submitting two concurrent `15`-unit reservations against `18` available returns exact `[201, 409]`.
- **Release**: `POST /api/v1/admin/inventory/reservations/:id/release` supports full or partial release back to `available_qty`.
