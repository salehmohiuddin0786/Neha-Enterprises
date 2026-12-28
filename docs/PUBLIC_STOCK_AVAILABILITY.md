# Neha Enterprises — Public Stock Availability (Phase 2C)

Endpoint: `GET /api/v1/products/:slug/availability`
- Returns **only** `{ slug, availability, purchasable }` where `availability` is `in_stock`, `out_of_stock`, or `availability_pending`.
- **Strictly Masked**: Exact warehouse stock quantities, warehouse IDs, acquisition costs, and serial/IMEI identifiers are **never** exposed publicly.
- Verified in `backend/tests/phase2c.test.js` (`JSON` payload asserts no warehouse names or exact unit count `23`).
