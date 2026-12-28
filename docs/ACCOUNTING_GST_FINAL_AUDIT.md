# Neha Enterprises — Accounting & GST Final Audit (Phase 5)

- **Double-Entry Engine & Section 29 Scenario (`phase2e.test.js` `6/6` PASS)**:
  - Net Sales `₹60,000` · COGS `₹40,000` · Gross Profit `₹20,000` · Opex `₹5,000` · **Net Profit `₹15,000`**
  - Input GST `₹18,000` · Output GST `₹10,800` · Net **`-₹7,200` credit**
  - Trial Balance diff = **`0`** · Balance Sheet diff = **`0`** · AR remaining = **`₹30,800`**
- **Verified Safeguards**: Unbalanced journal rejected (`400`), duplicate idempotency blocked, immutable posted journals + `REV-*` reversal vouchers, negative cash blocked (`409`), locked period backdated entry blocked (`409`), excess AR allocation blocked (`409`), `accounting_event_outbox` `SKIP LOCKED` worker + DLQ.
- **Dashboard SQL Defect Fixed**: `getDashboardSummary` updated from `orders.status` to `orders.order_status` and verified under `20`-way load (`0` errors).
- **Classification**: Engine **`PASS`** · Live FY/opening balances/GST filing **`BLOCKED`** (CA approval required).
