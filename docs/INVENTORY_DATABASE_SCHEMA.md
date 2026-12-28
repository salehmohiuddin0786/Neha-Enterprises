# Neha Enterprises — Inventory Database Schema (Phase 2C)

**Additive Migration**: `backend/migrations/20261226000400-create-inventory-procurement-tables.js` (`27` new tables). Previous migrations (`20261226000100`, `20261226000200`, `20261226000300`) are **unmodified**.

**Total Tables in `neha_enterprises_dev` & `neha_enterprises_test`**: **`67`** (`40` prior + `27` new).

- **Locations & Warehouses (`3`)**: `locations`, `warehouses`, `warehouse_zones`
- **Tracking & Numbering (`2`)**: `product_tracking_configs`, `document_sequences`
- **Perpetual Ledger, Balances, Reservations & Costing (`5`)**: `stock_movements` (append-only), `stock_balances` (atomic projection), `stock_reservations`, `stock_reservation_items`, `inventory_cost_layers`
- **Serial/IMEI Encrypted & Events (`2`)**: `inventory_serials` (AES-256-GCM ciphertext + HMAC-SHA256 fingerprint + masked display), `inventory_serial_events`
- **Transfers, Adjustments & Counts (`6`)**: `stock_transfers`, `stock_transfer_items`, `stock_adjustments`, `stock_adjustment_items`, `stock_counts`, `stock_count_items`
- **Suppliers, POs, GRNs & Purchase Returns (`8`)**: `suppliers`, `supplier_products`, `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`, `purchase_returns`, `purchase_return_items`
- **Accounting Prep (`1`)**: `accounting_event_outbox` (idempotent transactional outbox for Phase 2E).
