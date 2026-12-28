# Neha Enterprises — B2B Quotation Workflow (Phase 2D)

Implemented via `createQuotation` and `convertQuotationToOrder` in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js).

## Endpoints
- `POST /api/v1/admin/quotations` (`b2b:create`) — Creates quotation header (`quotations`) and immutable line items (`quotation_items`) using server-side pricing.
- `POST /api/v1/admin/quotations/:id/convert` (`b2b:approve`) — Converts an approved quotation into an order atomically and locks the quotation to prevent double conversion (verified in `phase2d.test.js`).

## Pending Owner / Phase 2E Work
- Automated email/WhatsApp quotation PDF dispatch (external providers disabled).
- Dedicated interactive UI builder form on `/admin/quotations/new` and `/admin/quotations/[id]` (currently honestly deferred).
