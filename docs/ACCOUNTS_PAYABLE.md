# Neha Enterprises — Accounts Payable (Phase 2E)

Implemented via unified `party_ledger_entries` (`party_type = 'supplier'`) and `payment_allocations` in [financeController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/financeController.js).

- Tracks supplier invoices, payments, advances, debit notes, and reversals.
- Ageing buckets (`current`, `1–30`, `31–60`, `61–90`, `>90`) calculated dynamically from open invoices.
- Prevents payment allocations exceeding eligible outstanding invoice/payment balances (`409`).
