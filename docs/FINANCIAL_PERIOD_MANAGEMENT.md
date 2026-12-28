# Neha Enterprises — Financial Period Management (Phase 2E)

Implemented via `financial_years`, `accounting_periods`, and `resolveOpenPeriod` in [accountingService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/accountingService.js).

- Endpoints: `GET /admin/finance/periods`, `POST /admin/finance/financial-years`, `PATCH /admin/finance/periods/:id/status` (`open`/`locked`/`closed`).
- Locked/closed periods reject backdated journal entries with `409 Conflict` (verified in `phase2e.test.js`).
- All lock/reopen transitions write immutable audit log entries; no financial year closes automatically.
