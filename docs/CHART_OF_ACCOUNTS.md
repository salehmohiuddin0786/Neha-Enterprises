# Neha Enterprises — Chart of Accounts (Phase 2E)

Implemented in [accountingService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/accountingService.js) and `chart_of_accounts` table ([20261228000600-create-accounting-finance-warranty-tables.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/migrations/20261228000600-create-accounting-finance-warranty-tables.js)).

- **40 structural system accounts** across all 8 types: `asset`, `liability`, `equity`, `revenue`, `cogs`, `expense`, `other_income`, `other_expense`.
- Includes `Cash in Hand (1100)`, `Bank Accounts (1110)`, `UPI Clearing (1120)`, `Card Clearing (1130)`, `Payment Gateway Clearing (1140)`, `Accounts Receivable (1200)`, `Inventory (1300)`, `Damaged/Quality-Hold (1310)`, `Supplier Advances (1400)`, `Input CGST/SGST/IGST (1510–1530)`, `Accounts Payable (2100)`, `GRNI (2110)`, `Customer Advances (2200)`, `Refund Liability (2210)`, `Output CGST/SGST/IGST (2310–2330)`, `Owner Capital (3100)`, `Retained Earnings (3200)`, `Sales Revenue (4000)`, `Sales Returns (4100)`, `Discounts (4200)`, `Delivery Income (4300)`, `Service & Installation Income (4400)`, `COGS (5000)`, `Purchase Returns (5100)`, `Inventory Shrinkage (5200)`, `Operating Expenses (6000–6500)`.
- **Zero opening balances** invented. `neha_enterprises_dev` contains `0` rows until an authorized owner runs `POST /api/v1/admin/finance/accounts/init`.
- System accounts (`is_system = 1`) and unique `account_code` prevent duplicate or destructive edits.
