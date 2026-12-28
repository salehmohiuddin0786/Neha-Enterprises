# Neha Enterprises — Phase 2E Financial Test Report

Exact Section 29 isolated test scenario executed strictly inside `neha_enterprises_test` (`backend/tests/phase2e.test.js`):

| Metric | Expected | Verified |
| --- | ---: | ---: |
| Opening Cash (`CASH_IN_HAND`) | ₹1,00,000.00 | ₹1,00,000.00 |
| Purchase (10 units @ ₹10,000 + 18% GST) | ₹1,18,000.00 | ₹1,18,000.00 |
| Supplier Payment / Outstanding | ₹50,000 / ₹68,000 | ₹50,000 / ₹68,000 |
| Sales Revenue (4 units @ ₹15,000 excl. GST) | ₹60,000.00 | ₹60,000.00 |
| Output GST (18% on ₹60,000) | ₹10,800.00 | ₹10,800.00 |
| Input GST (18% on ₹1,00,000) | ₹18,000.00 | ₹18,000.00 |
| Net GST Payable / (Credit) | `(₹7,200.00)` | **`-720000 paise`** |
| Cost of Goods Sold (4 × ₹10,000) | ₹40,000.00 | **`4000000 paise`** |
| Gross Profit | ₹20,000.00 | **`2000000 paise`** |
| Operating Expense (no GST) | ₹5,000.00 | **`500000 paise`** |
| **Net Profit** | **₹15,000.00** | **`1500000 paise`** |
| Trial Balance Difference | `0` | **`0`** (`balanced: true`) |
| Balance Sheet Difference | `0` | **`0`** (`balanced: true`) |
| Customer Allocation Remaining (`70,800 - 40,000`) | ₹30,800.00 | **`3080000 paise`** |

Also verified: duplicate `idempotency_key` block, unbalanced journal `400`, locked period `409`, negative cash guard `409`, excess AR allocation `409`, bank statement match, outbox worker posting + honest failure tracking, notification worker `disabled_provider` guard, reservation expiry release, warranty claim lifecycle, and CWE-1236-safe CSV Trial Balance export.
