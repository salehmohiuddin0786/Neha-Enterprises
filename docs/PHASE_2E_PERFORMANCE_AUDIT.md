# Neha Enterprises — Phase 2E Performance Audit

- **Indexes**: Added targeted indexes `idx_je_txn_date`, `idx_je_source`, `idx_jl_account`, `idx_jl_journal`, `idx_cbt_acc_date`, `idx_ple_party` across new Phase 2E accounting tables.
- **Worker Concurrency**: Outbox worker uses `SELECT ... FOR UPDATE SKIP LOCKED` batched claiming (`batchSize = 25`).
- **Report Aggregation**: Trial balance, P&L, Balance Sheet, Cash Flow, and Reconciliation run single-query SQL aggregations instead of N+1 loops.
- **Frontend Bundles**: Updated post-build metrics recorded in `PHASE_2E_BROWSER_VERIFICATION.md` / final report after production builds complete.
