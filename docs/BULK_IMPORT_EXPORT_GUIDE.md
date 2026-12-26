# Neha Enterprises — Bulk Import & Export Guide (Phase 2B)

Implemented in `backend/src/services/bulkImportExportService.js` + `backend/src/controllers/importExportController.js` using pure-JS **`exceljs`** (avoids `xlsx` prototype-pollution advisories).

## 1. Bulk Import (`POST /api/v1/admin/products/import`)
- **Blank Template**: `GET /api/v1/admin/products/import-template?format=xlsx|csv` (`12` columns, zero sample/supplier data).
- **Modes**: `preview` (validates & logs `import_jobs` without mutating `products`) and `commit` (**all-or-nothing DB transaction** — if even 1 row fails validation, `0` rows are committed and `422` is returned!).
- **Checks**: Required `sku`/`title`/`slug`/`category_slug`, valid price/MRP relationship, duplicate SKU/slug/barcode within file and against DB, max `500` rows per upload.
- **Note**: Zeshaan Electronics Excel catalogue is **never** imported.

## 2. Export (`GET /api/v1/admin/products/export?format=csv|xlsx`)
- **CWE-1236 Formula Neutralization**: Prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'` in both CSV and XLSX exports.
- **Field-Level RBAC**: `purchase_cost_rupees` column is omitted automatically unless the requesting user holds `canViewCostAndMargins`.
- **Audit Logged**: Every export records format, row count, and whether cost data was included.
