# Neha Enterprises — Supplier, Warehouse & Opening Inventory Onboarding (Phase 3C)

- **Suppliers**: `/admin/suppliers` (live MySQL list) + `/admin/suppliers/new` (real `POST /admin/suppliers` verified in Chromium with GSTIN validation and audit logging). Zero fictional suppliers seeded in DEV.
- **Warehouses**: `/admin/locations` and `/admin/warehouses` connect to Phase 2C real APIs (`locations`, `warehouses`, `warehouse_zones`).
- **Opening Inventory**: `POST /admin/inventory/opening-stock` (`inventory:approve`) posts exclusively through the Phase 2C perpetual `stock_movements` ledger with idempotency keys (`op*`), preventing direct balance edits, duplicate opening stock, or duplicate serial/IMEI registrations.
- **Stop Gate**: Real opening inventory posting awaits owner-approved stock count sheet.
