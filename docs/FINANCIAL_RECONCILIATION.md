# Neha Enterprises — Financial Reconciliation (Phase 2E)

Endpoint: `GET /api/v1/admin/finance/reconciliation` (`canViewFinancialReports`).

Checks executed live against MySQL without fabricating balancing entries:
1. `total_debit_eq_credit`
2. `every_journal_balanced`
3. `balance_sheet_equation`
4. `no_orphaned_journal_lines`
5. `no_negative_stock`
6. `no_duplicate_serial_sold`
7. `no_expired_active_reservations`
8. `no_failed_outbox_events`

Any failed/DLQ outbox event surfaces honestly as `ok: false` rather than being masked or silenced (verified in `phase2e.test.js`).
