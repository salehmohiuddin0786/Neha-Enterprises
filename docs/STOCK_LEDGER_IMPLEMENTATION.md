# Neha Enterprises — Stock Ledger & Transaction Safety (Phase 2C)

Implemented in `backend/src/services/inventoryLedgerService.js`.

- **Single Perpetual Ledger**: `stock_movements` is the immutable append-only history supporting all **16 movement types** (`opening`, `purchase_receipt`, `purchase_return`, `sales_issue`, `sales_return`, `reserve`, `release_reserve`, `transfer_dispatch`, `transfer_receipt`, `adj_positive`, `adj_negative`, `damage`, `repair`, `quality_hold`, `quality_release`, `count_adj`).
- **Row-Level Locking**: Every mutation wraps in a MySQL InnoDB transaction with `SELECT ... FOR UPDATE` on `stock_balances.balance_key`.
- **Deterministic Lock Ordering**: Multi-item reservations sort items by `balance_key` before locking to reduce deadlocks.
- **Idempotency**: `stock_movements.idempotency_key` (`UNIQUE`) prevents duplicate posting across retries, GRNs, transfers, and opening stock.
- **Negative-Stock Guard**: Rejects any movement that drives `physical`, `sellable`, `available`, `reserved`, `damaged`, or `quality_hold` below `0` (`409 Conflict`).
- **Concurrency Proven**: Simultaneous `Promise.all` reservation test attempting `15 + 15` against `18` available returns exact `[201, 409]` — zero overselling.
