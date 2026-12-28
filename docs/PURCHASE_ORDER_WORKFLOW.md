# Neha Enterprises — Purchase Order Workflow (Phase 2C)

Controlled status transitions enforced server-side (`procurementController.js`):
- `draft` → `pending_approval` | `approved` | `cancelled`
- `pending_approval` → `approved` | `cancelled`
- `approved` → `ordered` | `partially_received` | `fully_received` | `cancelled`
- `ordered` → `partially_received` | `fully_received` | `cancelled`
- `partially_received` → `fully_received` | `closed`
- `fully_received` → `closed`

**Key Rule**: Purchase orders NEVER increase inventory. Stock posts only upon approved Goods Receipt (`POST /api/v1/admin/goods-receipts`). Uses integer-paise arithmetic and concurrency-safe `document_sequences` (`PO-000001`).
