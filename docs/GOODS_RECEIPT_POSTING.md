# Neha Enterprises — Goods Receipt Posting (Phase 2C)

`POST /api/v1/admin/goods-receipts` (`purchases:approve` + CSRF) executes atomically inside a single MySQL InnoDB transaction:
1. Checks `idempotency_key` (`UNIQUE` — duplicate calls return `200 { duplicate: true }` with zero double-posting).
2. Locks PO (`SELECT ... FOR UPDATE`) and verifies status is `approved`, `ordered`, or `partially_received`.
3. Locks each PO line, prevents **over-receipt** (`acceptedQty <= ordered_qty - received_qty`).
4. Inserts `goods_receipts` + `goods_receipt_items` (`GRN-000001`).
5. Calls `postStockMovement()` (`purchase_receipt` or `quality_hold` when `requiresInspection` is true) + emits `accounting_event_outbox` event.
6. Inserts `inventory_cost_layers` row preserving historical acquisition cost.
7. Updates PO line & header status (`partially_received` or `fully_received`) + writes `audit_logs`.
8. Rolls back 100% on any failure.
