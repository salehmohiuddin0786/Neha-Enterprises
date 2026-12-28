# Neha Enterprises — Stock Transaction Safety (Phase 2C)

See [STOCK_LEDGER_IMPLEMENTATION.md](./STOCK_LEDGER_IMPLEMENTATION.md). Guarantees atomic InnoDB transactions, `SELECT ... FOR UPDATE` locks, deterministic ordering, `document_sequences` concurrency-safe numbering (`PO-`, `GRN-`, `PR-`, `TRF-`, `ADJ-`, `CNT-`, `RSV-`), idempotency keys, and full rollback on any step failure.
