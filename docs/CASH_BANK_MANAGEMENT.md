# Neha Enterprises — Cash & Bank Management (Phase 2E)

Implemented via `cash_bank_accounts`, `cash_bank_transactions`, and [financeController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/financeController.js).

- Supports multiple `cash`, `bank`, `upi_clearing`, `card_clearing`, and `gateway_clearing` accounts.
- Opening balance automatically posts a balanced `opening` journal entry (`Dr Cash/Bank`, `Cr Owner Capital`).
- **Contra Transfers** (`POST /admin/finance/cash-bank/transfer`): Cash↔Bank and Bank↔Bank transfers post balanced `contra` vouchers without inflating revenue/expenses and are excluded from operating cash flow totals.
- **Negative Cash Guard**: Rejects outgoing transfers/expenses exceeding balance unless `allow_overdraft = 1` is explicitly configured (`409`).
