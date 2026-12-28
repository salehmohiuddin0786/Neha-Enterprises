# Neha Enterprises — Phase 2C Permission Matrix

| Endpoint Group | Required Permission / Flag | Extra Enforcement |
| --- | --- | --- |
| `GET /api/v1/products/:slug/availability` | Public | Masks warehouse qty, costs, serial/IMEI |
| Locations / Warehouses (`GET`/`POST`) | `inventory:view` / `inventory:create` | CSRF on POST |
| Balances / Movements / Low-Stock | `inventory:view` | Read-only ledger |
| Valuation Preview | `inventory:view` + `canViewCostAndMargins` | `403` for `sales`/`inventory` without cost access |
| Opening Stock / Adjustments / Transfer Dispatch & Receive | `inventory:approve` | Mandatory reason + audit + outbox |
| Reservations / Transfers Create / Stock Counts | `inventory:create` / `edit` | `FOR UPDATE` locks |
| Serial Register / Inspect / List | `inventory:create` / `approve` / `view` | `?reveal=true` **restricted to `super-admin`/`admin`** + audit log |
| Suppliers / POs (`GET`/`POST`) | `purchases:view` / `purchases:create` | GSTIN format check |
| PO Approve / GRN Post / Purchase Return | `purchases:approve` | Over-receipt & idempotency guard |
