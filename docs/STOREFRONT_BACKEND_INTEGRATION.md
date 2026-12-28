# Neha Enterprises — Storefront Backend Integration (Updated Phase 2D)

- **Catalogue Adapter**: [services/backendCatalogueService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/backendCatalogueService.js) wraps public catalogue/CMS reads and admin CRUD mutations (Phase 2B).
- **Commerce Adapter (New in Phase 2D)**: [services/backendCommerceService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/backendCommerceService.js) wraps server-authoritative cart, coupon, guest-cart merge, checkout, delivery PIN check, PC build persistence, customer addresses/orders/returns, and Admin ERP POS/fulfillment/refunds/quotations/sales-summary/documents APIs.
- **Explicit Mode Separation**:
  - `NEXT_PUBLIC_AUTH_MODE=demo` (default): Phase 1 V3 synthetic demonstration remains 100% intact for design/UI review.
  - `NEXT_PUBLIC_AUTH_MODE=backend`: Authoritative MySQL REST integration — **zero silent fallback** to demo products, demo prices, demo orders, or demo admin logins.
- **Dynamic Runtime PDP**: [DynamicProductPageClient.js](file:///g:/Usama/Usama/Neha%20enterpises/components/products/DynamicProductPageClient.js) fetches `GET /api/v1/products/:slug`, handles slug redirects, archived `404`, and honest `image-unavailable.svg` placeholders.
- **PC Builder**: Keeps `data/pcCompatibilityFixtures.js` strictly isolated; `POST /api/v1/pc-builds` persists valid configurations to MySQL.
- **Honest Remaining Work**: Full interactive storefront page-by-page cutover of every `/cart`, `/checkout`, `/account/orders`, and `/admin/pos` control continues in Phase 2E while preserving the approved V3 Digital Playground design.
