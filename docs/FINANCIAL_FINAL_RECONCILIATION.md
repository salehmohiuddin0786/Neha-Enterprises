# Neha Enterprises — Financial Final Reconciliation Report (Phase 1G)

**Engines**: `lib/money.js` (integer paise), `lib/pricingEngine.js`, `lib/orderCalculationEngine.js`, `lib/accountingEngine.js`  
**Fixtures**: `SYNTHETIC_JOURNALS` in `data/adminFixtures.js` (clearly labelled synthetic demonstration data — zero real transactions)

---

## 1. Accounting Invariants Enforced
1. **Integer Paise Arithmetic**: Zero floating-point drift across subtotals, discounts, GST, journals, and margins.
2. **Balanced Double-Entry**: `validateJournalEntry` enforces `lines.length >= 2`, valid `CHART_OF_ACCOUNTS` code, no negative or dual-sided lines, and `sum(debitPaise) === sum(creditPaise)`.
3. **Immutable Posted Entries**: Corrections use `createReversalJournal` (mirror debit/credit lines), never silent deletion.
4. **Asset vs Expense Separation**: Purchases debit `1200 Inventory (Asset)`, **never** immediate COGS. COGS (`5000`) posts only upon sale.
5. **GST Separation**: Output GST (`2200`) and Input GST (`1400`) remain strictly separate from `4000 Sales Revenue`.
6. **Margin vs Markup Distinction** (`lib/pricingEngine.js`):
   - `Gross Margin % = (Sell - Cost) / Sell × 100`
   - `Markup % = (Sell - Cost) / Cost × 100`

## 2. Verified Reconciliation Numbers

### A. Seed Fixture (`SYNTHETIC_JOURNALS`)
| Metric | Value (Synthetic Demo) |
| --- | --- |
| Net Sales | ₹1,00,000 |
| Cost of Goods Sold (COGS) | ₹70,000 |
| **Gross Profit** | **₹30,000** |
| Operating Expenses | ₹5,000 |
| **Net Profit** | **₹25,000** |
| **Balance Sheet — Total Assets** | **₹6,43,000** |
| **Balance Sheet — Liabilities + Equity + Profit** | **₹6,43,000** (Difference: `0` paise) |

### B. Expanded Phase 1G Lifecycle (`tests/phase1g.test.mjs`)
Tested credit purchase → supplier payment → credit sale with Output GST + COGS → customer payment → sales return + reversal journal:
- Trial Balance: **`balanced: true`** (`totalDebitPaise === totalCreditPaise`)
- Balance Sheet: **`balanced: true`** (`assetsPaise === liabilities + equity + netProfit`)
- Exact rounding edge cases verified (negative price rejected, `sell > MRP` rejected, below-cost flagged `requiresApproval: true`).

## 3. Classification & Limitations
- **Classification**: **B** (Accurate pure-JS calculation engines operating on synthetic fixtures).
- **Important**: No real GST rates, invoices, payment receipts, or commercial financial reports are generated. Owner/CA must configure HSN/tax slabs before Phase 2 launch.
