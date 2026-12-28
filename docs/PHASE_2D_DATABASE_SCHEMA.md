# Neha Enterprises — Phase 2D Database Schema

Additive migration: [20261228000500-create-sales-pos-orders-tables.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/migrations/20261228000500-create-sales-pos-orders-tables.js)

## Verified Database State (Post-Migration)

| Database | Tables (incl. `SequelizeMeta`) | Migrations | Products | Categories | Roles | Permissions | Orders | Customers | Suppliers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `neha_enterprises_dev` | 89 | 5 | 0 | 58 | 9 | 152 | 0 | 0 | 0 |
| `neha_enterprises_test` | 89 | 5 | 0 | 60* | 9 | 152 | 0 | 0 | 0 |

\* Two residual synthetic category rows exist only inside `neha_enterprises_test` from prior test suites; `neha_enterprises_dev` contains zero fictional commercial records.

## Pre-Phase 2D Backup

- File: `scratch/backups/neha_enterprises_dev_pre_2d.sql`
- Size: `426,446 bytes`
- Method: `mysqldump` snapshot taken prior to applying migration `20261228000500`.

## 22 New Additive InnoDB Tables (`utf8mb4_0900_ai_ci`)

| # | Table | Purpose |
| ---: | --- | --- |
| 1 | `customers` | Centralized retail, wholesale, business, walk-in, and guest customer directory (`credit_limit_paise = 0` by default) |
| 2 | `customer_addresses` | Multiple shipping/billing addresses linked to `customers` |
| 3 | `pc_builds` | Saved Custom PC configurations (`share_code`, `slots_json`, `compat_status`, `estimated_power_w`) |
| 4 | `carts` | Server-authoritative shopping carts (customer or hashed guest token) |
| 5 | `cart_items` | Cart line references (no trusted client price columns) |
| 6 | `delivery_zones` | Configurable PIN-code serviceability, delivery fee, threshold, and installation availability |
| 7 | `pos_sessions` | Cashier shift sessions with opening/expected/counted float and variance |
| 8 | `pos_cash_movements` | Drawer cash-in, cash-out, and sale movement log |
| 9 | `orders` | Immutable commercial order headers (integer paise totals, channel, status, idempotency key) |
| 10 | `order_items` | Immutable price, tax, discount, and product title snapshots |
| 11 | `order_status_history` | Append-only order state transition audit trail |
| 12 | `payments` | Payment records (`pending`/`captured`/`failed`/`refunded`) and gateway webhook event keys |
| 13 | `fulfillments` | Warehouse dispatch/pickup fulfillment headers |
| 14 | `fulfillment_items` | Line-level fulfilled quantities preventing double deduction |
| 15 | `delivery_assignments` | Courier/delivery partner assignment scaffold |
| 16 | `returns` | Customer and retail return headers |
| 17 | `return_items` | Line-level returned quantities routed to `quality_hold` |
| 18 | `refunds` | Controlled refund ledger linked to captured payments |
| 19 | `quotations` | B2B and PC Builder quotation headers |
| 20 | `quotation_items` | Quotation line items with expiry and conversion lock |
| 21 | `commercial_documents` | Draft-watermarked invoice/receipt/credit-note snapshots |
| 22 | `notifications` | In-app/external notification queue (`disabled_provider` for external channels) |

## Migration Safety

- Additive only — prior 4 migrations untouched.
- Zero `DROP DATABASE`, `TRUNCATE`, `sync({ force: true })`, or `sync({ alter: true })`.
- `down()` is guarded to prevent destructive data loss in populated environments.
