# Neha Enterprises — Warehouse Fulfillment (Phase 2D)

Implemented via `fulfillOrder` in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js) (`POST /api/v1/admin/orders/:id/fulfill`, requires `orders:approve`).

## Single-Deduction Guarantee
- Online checkout reserves stock without prematurely reducing `physical_qty`.
- `fulfillOrder` atomically:
  1. Verifies remaining unfulfilled quantity across `order_items` vs `fulfillment_items`.
  2. Releases active stock reservation linked to the order.
  3. Posts a single `sales_issue` movement via Phase 2C `postStockMovement`.
  4. Records `fulfillments` and `fulfillment_items` rows.
  5. Writes order transition to `order_status_history`.
- Verified in `phase2d.test.js`: duplicate fulfillment attempts cannot double-deduct warehouse stock.
