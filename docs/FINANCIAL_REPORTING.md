# Neha Enterprises — Financial Reporting (Phase 2E)

Implemented in [reportsWarrantyOpsController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/reportsWarrantyOpsController.js) (`canViewFinancialReports` sensitive flag enforced server-side).

- **Trial Balance** (`GET /admin/finance/trial-balance`): aggregates posted `journal_lines` by CoA head; supports JSON and **CWE-1236-safe CSV export** (`?format=csv`).
- **Profit & Loss** (`GET /admin/finance/profit-loss`): Gross Sales, Sales Returns, Discounts, Net Sales, COGS, Gross Profit, Other Income, Operating Expenses, Other Expenses, Net Profit.
- **Balance Sheet** (`GET /admin/finance/balance-sheet`): Current/Non-Current Assets, Liabilities, Equity + Current-Period Net Profit, verifies `Assets === Liabilities + Equity`.
- **Cash Flow** (`GET /admin/finance/cash-flow`): Operating, Investing, Financing activities; internal contra transfers excluded.
- Verified against exact Section 29 business scenario inside `neha_enterprises_test` (`Net Profit = ₹15,000`, `TB Diff = 0`, `BS Diff = 0`).
