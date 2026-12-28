# Neha Enterprises — Customer Management (Phase 2D)

Implemented via `customers` and `customer_addresses` tables in [20261228000500-create-sales-pos-orders-tables.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/migrations/20261228000500-create-sales-pos-orders-tables.js) and [commerceController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/commerceController.js).

## Supported Customer Types
- `retail` — Individual storefront or showroom customers
- `wholesale` — Bulk trade accounts (`credit_approved = false`, `credit_limit_paise = 0` until explicitly approved)
- `business` — Corporate/GSTIN accounts
- `walk_in` — POS counter walk-ins
- `guest` — Guest online checkout records

## Endpoints
- `GET /api/v1/admin/customers` (`customers:view`) — Masks PII unless sensitive access is authorized.
- `POST /api/v1/admin/customers` (`customers:create`) — Creates centralized customer record with generated `customer_number`.
- `GET /api/v1/account/addresses` (`requireCustomerAuth`) — Customer self-service address list.
- `POST /api/v1/account/addresses` (`requireCustomerAuth`) — Adds shipping/billing address scoped to authenticated user.

## Privacy & Integrity
- Strict `user_id` ownership enforced on self-service endpoints.
- Public endpoints never expose customer PII, mobile numbers, emails, or GSTINs.
- Zero fictional customers seeded in `neha_enterprises_dev`.
