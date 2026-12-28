# Neha Enterprises — Bank Reconciliation (Phase 2E)

Implemented via `bank_reconciliation_periods`, `bank_statement_lines`, and [financeController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/financeController.js).

- Endpoints: `POST /admin/finance/bank-recon` (creates period + deduplicates lines via unique `external_ref`), `POST /admin/finance/bank-recon/lines/:id/match` (validates exact amount + direction match against `cash_bank_transactions`, marks `reconciled = 1`).
- Imported statement lines never automatically create duplicate journal entries.
- Live bank API credentials remain unconfigured/disabled pending owner approval.
