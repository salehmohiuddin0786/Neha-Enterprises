# Neha Enterprises — Retail POS Workflow (Phase 2D)

Implemented in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js).

## Operational Flow
1. **Open Cashier Shift**: `POST /api/v1/admin/pos/sessions` (`sales:create`) records opening cash float.
2. **Complete POS Sale**: `POST /api/v1/admin/pos/sales` runs in a single MySQL transaction:
   - Resolves authoritative unit prices in integer paise.
   - Supports **split payments** (e.g., cash + UPI/card reference).
   - Validates and allocates serial/IMEI units (`in_stock` → `sold`) and rejects duplicate or already-sold serials.
   - Posts atomic `sales_issue` stock movement through Phase 2C inventory ledger.
   - Logs cash drawer movement in `pos_cash_movements`.
   - Saves draft-watermarked invoice snapshot in `commercial_documents`.
   - Emits `accounting_event_outbox` record for Phase 2E posting.
3. **Close Cashier Shift**: `POST /api/v1/admin/pos/sessions/:id/close` reconciles expected vs counted drawer cash and records variance.

## Honest Scope Notes
- Physical thermal printer (58mm/80mm) and hardware barcode scanner testing remain pending owner hardware (deferred to Phase 2F).
- Frontend `/admin/pos` screen remains synchronized with existing design; full live POS counter cutover of every UI control continues in Phase 2E/2F.
