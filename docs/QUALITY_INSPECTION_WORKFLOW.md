# Neha Enterprises — Quality Inspection Workflow (Phase 2C)

- Newly registered serialised/refurbished devices default to `inspection_status: "pending"` and `device_status: "quality_hold"` (**excluded from sellable stock**).
- `POST /api/v1/admin/inventory/serials/:id/inspect` supports `passed` (`in_stock`), `repair_required` (`repair`), `failed` / `supplier_return` (`damaged`).
- Records immutable `inventory_serial_events` row + `audit_logs` entry.
- Refurbished attributes tracked per unit: `cosmetic_grade`, `battery_health`, `inspection_notes` (private, never exposed publicly).
