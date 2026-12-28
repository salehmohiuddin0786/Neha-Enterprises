# Neha Enterprises — Purchase Return Workflow (Phase 2C)

`POST /api/v1/admin/purchase-returns` (`purchases:approve` + CSRF):
- Validates posted GRN reference and prevents returning more than eligible `accepted_qty`.
- Generates concurrency-safe `PR-000001` reference.
- Posts `purchase_return` movement via `inventoryLedgerService` (blocks returning reserved/sold/unavailable stock!).
- Emits `inventory.purchase_return` event to `accounting_event_outbox` for Phase 2E financial credit-note/payable integration.
