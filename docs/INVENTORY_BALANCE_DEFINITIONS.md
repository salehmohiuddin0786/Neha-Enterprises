# Neha Enterprises — Inventory Balance Definitions (Phase 2C)

Every warehouse SKU balance tracks 9 explicit non-contradictory states inside `stock_balances`:
- `physical_qty`: Units physically present at the warehouse (includes sellable, damaged, quality-hold, repair).
- `sellable_qty`: Physical units cleared for sale.
- `reserved_qty`: Units held for active checkout/order reservations.
- **`available_qty = sellable_qty - reserved_qty`** (never double-subtracts damaged/hold!).
- `damaged_qty`: Physical units segregated as damaged.
- `quality_hold_qty`: Received units awaiting mandatory inspection (excluded from `sellable_qty`).
- `repair_qty`: Units undergoing service/repair.
- `in_transit_qty`: Dispatched from source warehouse, **not yet counted at destination**.
- `return_pending_qty`: Flagged for supplier return.
