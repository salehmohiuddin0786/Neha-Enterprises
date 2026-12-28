# Neha Enterprises — Stock Count & Adjustments (Phase 2C)

- **Adjustments** (`POST /api/v1/admin/inventory/adjustments`): Supports `positive`, `negative`, `damage`, `repair`, `quality_hold`, `quality_release`. Requires explicit `reason`; generates `ADJ-000001`, ledger movement, outbox event, and audit log. Never allows silent balance editing.
- **Physical Counts** (`POST /api/v1/admin/inventory/stock-counts`): Generates `CNT-000001`, snapshots `expected_qty`, stores `counted_qty` & `variance_qty` **without overwriting system stock**. Only approved adjustments modify balances.
