# Neha Enterprises — Warranty & Service Management (Phase 2E)

Implemented via `warranty_records`, `warranty_claims`, `service_tickets`, and [reportsWarrantyOpsController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/reportsWarrantyOpsController.js).

- Endpoints: `POST /admin/warranties`, `GET /admin/warranty-claims`, `POST /admin/warranty-claims`, `PATCH /admin/warranty-claims/:id`, `GET /admin/service-tickets`.
- Validates `expiry_date >= start_date`, rejects claims on expired or inactive warranties, tracks `repair`/`replacement`/`refund`/`rejected` resolutions and optional `replacement_serial_id`.
- Zero invented manufacturer warranty periods.
- Live-wired into `/admin/warranty-claims`, `/admin/replacements`, `/admin/installations`, and `/admin/support/categories`.
