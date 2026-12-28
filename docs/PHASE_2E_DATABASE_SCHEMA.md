# Neha Enterprises — Phase 2E Database Schema

## Verified State (Post-Migrations 6 & 7)
- **Total Tables**: **`111`** (`89` Phase 2D + `22` new additive InnoDB tables in `20261228000600`).
- **Total Migrations**: **`7`** (added `20261228000600-create-accounting-finance-warranty-tables.js` and `20261228000700-extend-outbox-status-enum.js`).
- **Pre-Phase 2E Backup**: `scratch/backups/neha_enterprises_dev_pre_2e.sql` (`505,110 bytes`).
- **`neha_enterprises_dev` Integrity**: `0` products, `0` orders, `0` journals, `0` CoA rows (zero fictional commercial or financial data).

## 22 New Additive Tables
`financial_years`, `accounting_periods`, `chart_of_accounts`, `journal_entries`, `journal_lines`, `accounting_outbox_attempts`, `cash_bank_accounts`, `cash_bank_transactions`, `expense_categories`, `expenses`, `other_incomes`, `party_ledger_entries`, `payment_allocations`, `bank_reconciliation_periods`, `bank_statement_lines`, `hsn_sac_codes`, `warranty_records`, `warranty_claims`, `service_tickets`, `notification_attempts`, `worker_runs`, `accounting_config`.

## Additive Column Extensions
- `accounting_event_outbox`: `attempts`, `max_attempts`, `next_retry_at`, `locked_by`, `locked_at`, `last_error`, `journal_id`, `processed_at`, and `status` ENUM extended cleanly to include `processing`, `posted`, `failed`, `dead_letter` (preserving `processed`).
- `notifications`: `attempts`, `max_attempts`, `next_retry_at`, `last_error`, `processed_at`.
