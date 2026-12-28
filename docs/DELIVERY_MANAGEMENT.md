# Neha Enterprises — Delivery Management (Phase 2D)

Implemented via `delivery_zones` and `delivery_assignments` in [posReturnsB2bController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/posReturnsB2bController.js).

## Endpoints
- `GET /api/v1/delivery/check/:pincode` (public) — Returns configured serviceability, delivery fee (paise), free-delivery threshold, estimated label, and installation availability. Returns honest unconfigured state if a PIN code has no active row.
- `POST /api/v1/admin/delivery/zones` (`orders:edit`) — Creates or updates PIN-code zone configuration.

## Owner Configuration Required
- Zero fictional store pickup addresses, shipping charges, or serviceable PIN promises are seeded in `neha_enterprises_dev`.
- Live courier/logistics carrier APIs remain deferred (Phase 2E/2F).
