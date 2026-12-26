# Neha Enterprises — Financial Reconciliation Report (Synthetic Fixtures)

Computed strictly by [lib/accountingEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/accountingEngine.js) over the isolated `SYNTHETIC_JOURNALS` fixture set ([data/adminFixtures.js](file:///g:/Usama/Usama/Neha%20enterpises/data/adminFixtures.js)). Zero real financial transactions exist.

## Fixture Entries Summary
1. Capital contribution: DR Bank ₹5,00,000 / CR Capital ₹5,00,000
2. Inventory purchase (Asset): DR Inventory ₹1,00,000 / CR Accounts Payable ₹1,00,000
3. Sale (excl. GST from revenue): DR Bank ₹1,18,000 / CR Sales Revenue ₹1,00,000 + CR Tax Payable ₹18,000
4. Perpetual COGS: DR COGS ₹70,000 / CR Inventory ₹70,000
5. Operating Expense: DR Operating Expenses ₹5,000 / CR Bank ₹5,000

## Reconciliation Proof (Verified by Unit Test + Playwright)
- **Trial Balance**: `balanced: true`
- **Net Sales (excl. GST)**: ₹1,00,000
- **COGS**: ₹70,000
- **Gross Profit**: ₹30,000
- **Operating Expenses**: ₹5,000
- **Net Profit**: ₹25,000
- **Balance Sheet**: Total Assets **₹6,43,000** (Bank ₹6,13,000 + Inventory ₹30,000) === Liabilities + Equity **₹6,43,000** (AP ₹1,00,000 + Tax Payable ₹18,000 + Capital ₹5,00,000 + Net Profit ₹25,000) → **`balanced: true`**
- **Reversal Test**: Reversing `JRN-FIX-005` zeros Operating Expenses back to `₹0`.
