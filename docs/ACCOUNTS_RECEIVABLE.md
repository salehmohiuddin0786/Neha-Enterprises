# Neha Enterprises — Accounts Receivable (Phase 2E)

Implemented via unified `party_ledger_entries` (`party_type = 'customer'`) and `payment_allocations` in [financeController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/financeController.js).

- Tracks customer invoices, receipts, advances, credit notes, refunds, and reversals.
- Configurable ageing buckets: `current`, `d1_30` (1–30 days), `d31_60` (31–60), `d61_90` (61–90), `d90_plus` (>90 days).
- Payment allocation (`POST /admin/finance/party-ledger/allocate`) rejects cross-party and excess allocations (`409`).
- Business credit remains disabled by default (`customers.credit_approved = 0`, `credit_limit_paise = 0`).
