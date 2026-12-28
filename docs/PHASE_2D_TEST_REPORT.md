# Neha Enterprises — Phase 2D Test Report

## Backend Jest Suites (`NODE_ENV=test`, `neha_enterprises_test`)
Command: `cd backend; $env:NODE_ENV="test"; npm test`

| Suite | Result | Duration |
| --- | --- | ---: |
| `tests/phase2d.test.js` | **PASS** | `12.84 s` |
| `tests/phase2c.test.js` | **PASS** | `9.71 s` |
| `tests/phase2b.test.js` | **PASS** | `8.82 s` |
| `tests/phase2a.test.js` | **PASS** | `7.24 s` |
| **Total** | **`4/4` suites, `25/25` tests PASS** | **`39.066 s`** |

### Key Phase 2D Assertions Covered in `phase2d.test.js`
- GST `inclusive`/`exclusive`/`unconfigured`, odd-paise CGST+SGST split, IGST, INR words.
- Server-authoritative cart (client price tamper ignored).
- PIN-code delivery zone check.
- Idempotent checkout & stock reservation.
- Cross-customer order isolation (`404`).
- HMAC-SHA256 payment webhook verification + duplicate event idempotency.
- Fulfillment single-deduction guarantee.
- Partial return routing to `quality_hold` + excess-return block.
- Controlled refund duplicate + excess-refund block (`canApproveRefunds`).
- POS split-payment + serial allocation (`in_stock` → `sold`) + duplicate serial rejection + cashier reconciliation (`expected=700000`, `variance=0`).
- B2B quotation creation, PC build save, double-conversion block, and sales summary excluding cancelled orders.

## Frontend Unit Regression (`node --test`)
- `tests/phase1c.test.mjs`, `tests/phase1d.test.mjs`, `tests/phase1e.test.mjs`, `tests/phase1f.test.mjs`, `tests/phase1g.test.mjs`
- Result: **`36/36` PASS** (`338.06 ms`), `0` failures.
