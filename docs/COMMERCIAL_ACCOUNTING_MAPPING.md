# Neha Enterprises — Commercial Accounting Mapping (Phase 2E)

Defined in `buildJournalFromOutboxEvent` ([workersService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/workersService.js)):

| Event Type | Debit | Credit | Voucher |
| --- | --- | --- | --- |
| `pos.sale_completed` | `CASH_IN_HAND` / `UPI_CLEARING` / `CARD_CLEARING` | `SALES_REVENUE` + `OUTPUT_CGST`/`SGST`/`IGST` | `receipt` |
| `order.payment_captured` | `GATEWAY_CLEARING` | `ACCOUNTS_RECEIVABLE` | `receipt` |
| `return.completed` | `SALES_RETURNS` + `INPUT_CGST`/`SGST`/`IGST` | `REFUND_LIABILITY` | `credit_note` |
| `refund.approved` | `REFUND_LIABILITY` | `BANK_ACCOUNTS` | `payment` |
| Supplier purchase (manual/journal) | `INVENTORY` + `INPUT_CGST`/`SGST`/`IGST` | `ACCOUNTS_PAYABLE` (or `GRNI`) | `journal` |
| COGS recognition | `COGS` | `INVENTORY` | `journal` |
| Unmapped events | Kept in `failed`/`pending` with diagnostic message | Never silently discarded | — |

Owner/CA approval is required before switching the production inventory valuation policy (`accounting_config`) from `unconfigured` to `fifo` or `weighted_average`.
