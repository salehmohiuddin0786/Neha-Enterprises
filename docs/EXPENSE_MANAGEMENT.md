# Neha Enterprises — Expense Management (Phase 2E)

Implemented via `expense_categories`, `expenses`, and [financeController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/financeController.js).

- Endpoints: `GET /admin/finance/expenses`, `POST /admin/finance/expense-categories`, `POST /admin/finance/expenses`, `POST /admin/finance/expenses/:id/reverse`.
- Reuses `gstTaxService.js` (`calculateLineGst`) for optional input GST (CGST+SGST / IGST) — zero hardcoded rate.
- Checks sufficient balance on payment account (`409` if insufficient without overdraft).
- Supports recurring flags (`is_recurring`, `recurrence_rule`).
- Posted expenses are immutable; corrections use authorized reversals that restore cash/bank balance and post a `REV-*` reversal journal.
