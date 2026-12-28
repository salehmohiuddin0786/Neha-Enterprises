# Neha Enterprises — Stock Transfer Workflow (Phase 2C)

- `POST /api/v1/admin/inventory/transfers` (`inventory:create`): Creates `TRF-000001` between distinct warehouses.
- `POST /api/v1/admin/inventory/transfers/:id/dispatch` (`inventory:approve`): Posts `transfer_dispatch` — decrements source `physical_qty`/`sellable_qty` and increments source `in_transit_qty` (NOT available at destination yet!).
- `POST /api/v1/admin/inventory/transfers/:id/receive` (`inventory:approve`): Atomically decrements source `in_transit_qty` and posts `transfer_receipt` at destination. Duplicate receipt prevented via idempotency keys + status lock.
