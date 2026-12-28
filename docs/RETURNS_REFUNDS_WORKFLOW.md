# Neha Enterprises — Returns & Refunds Workflow (Phase 2D)

Implemented via `createReturn` and `createRefund` in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js).

## Returns (`POST /api/v1/account/returns`, `POST /api/v1/admin/returns`)
- Supports partial and full returns against ordered line items.
- Blocks cumulative returned quantities exceeding ordered quantities.
- Returned stock enters **`quality_hold`** via Phase 2C inventory ledger — never silently restored to sellable `available_qty` without inspection.

## Refunds (`POST /api/v1/admin/refunds`)
- Requires sensitive RBAC flag `canApproveRefunds`.
- Enforces idempotency / duplicate refund prevention.
- Blocks total refunds exceeding captured payment amounts (`phase2d.test.js` verified both duplicate and excess-refund rejection).
- Emits accounting outbox event for Phase 2E double-entry reversal.
