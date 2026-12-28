# Neha Enterprises — Cashier Reconciliation (Phase 2D)

Implemented via `pos_sessions` and `pos_cash_movements` in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js).

## Formula
- `expectedCashPaise = openingFloatPaise + SUM(cash_sale) + SUM(cash_in) - SUM(cash_out) - SUM(cash_refund)`
- `variancePaise = countedCashPaise - expectedCashPaise`
  - `0` = Balanced
  - `< 0` = Shortage
  - `> 0` = Overage

## Automated Verification
- Tested in [phase2d.test.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/tests/phase2d.test.js): opening float + split cash payment closed with exact `expected = 700000 paise` (₹7,000.00) and `variance = 0`.
