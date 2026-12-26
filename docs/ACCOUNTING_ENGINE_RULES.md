# Neha Enterprises — Accounting Engine Rules

Implemented in integer **paise** precision inside [lib/accountingEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/accountingEngine.js).

- **13 Account Heads**: Cash (`1010`), Bank (`1020`), Inventory (`1200`), Accounts Receivable (`1300`), Tax Receivable (`1400`), Accounts Payable (`2100`), Tax Payable (`2200`), Capital (`3000`), Sales Revenue (`4000`), Sales Returns (`4100`), COGS (`5000`), Purchase Returns (`5100`), Operating Expenses (`6000`).
- **Double-Entry Balance**: Every posted journal must satisfy `sum(debitPaise) === sum(creditPaise) > 0`.
- **Perpetual Inventory**: Purchases debit **Inventory (Asset)**, never immediate COGS; COGS is recognized separately at sale time.
- **Tax Separation**: GST collected credits **Tax Payable (`2200`)**, never Sales Revenue (`4000`).
- **Immutable History**: Corrections create controlled **reversal entries** (`createReversalJournal`) instead of silent deletion.
