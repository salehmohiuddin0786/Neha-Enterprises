# Neha Enterprises — Storefront Backend Integration (Phase 2B)

- **Adapter**: [services/backendCatalogueService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/backendCatalogueService.js) wraps [lib/apiClient.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/apiClient.js) for both public catalogue/CMS reads and admin CRUD mutations.
- **Explicit Mode Separation**:
  - `NEXT_PUBLIC_AUTH_MODE=demo` (default): Phase 1 V3 synthetic demonstration remains 100% intact for design/UI review.
  - `NEXT_PUBLIC_AUTH_MODE=backend`: Authoritative MySQL REST integration — **zero silent fallback** to demo products, demo prices, or demo logins when backend fails or returns empty!
- **Dynamic Runtime PDP Without Rebuild**: [DynamicProductPageClient.js](file:///g:/Usama/Usama/Neha%20enterpises/components/products/DynamicProductPageClient.js) fetches `GET /api/v1/products/:slug` in backend mode, handles `{ redirectToSlug }` from slug history, renders `Product Archived` on archived `404`, honest `Catalogue Unavailable` on backend outage, and `image-unavailable.svg` when no photo is uploaded.
- **PC Builder**: Keeps `data/pcCompatibilityFixtures.js` strictly isolated (`isTestFixture: false` enforced on every public query); real component inventory awaits Phase 2C/owner data.
