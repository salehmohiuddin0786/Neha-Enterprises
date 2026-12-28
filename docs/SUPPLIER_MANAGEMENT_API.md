# Neha Enterprises — Supplier Management API (Phase 2C)

Endpoints:
- `GET /api/v1/admin/suppliers` (`purchases:view`)
- `POST /api/v1/admin/suppliers` (`purchases:create` + CSRF)

Validates required `code` (unique uppercase), `legalName`, `displayName`, and Indian **GSTIN format** (`^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$` — format check only, no external GST portal verification claimed). Zero fictional suppliers seeded in `neha_enterprises_dev`.
