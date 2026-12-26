# Neha Enterprises — Public Catalogue API (Phase 2B)

All public endpoints apply an **explicit field allowlist** (`serializePublicProduct`) — NEVER returning `purchaseCostPaise`, `minApprovedPricePaise`, `inspectionNotes`, drafts, inactive/archived products, or `isTestFixture: true`.

| Method | Path | Parameters | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/v1/categories` | — | Active nav-visible root categories + nested subcategories |
| `GET` | `/api/v1/brands` | — | Active brands |
| `GET` | `/api/v1/products` | `q`, `category`, `brand`, `condition`, `minPrice`, `maxPrice`, `featured`, `trending`, `sort` (`price_asc`/`price_desc`/`featured`), `page`, `limit` | Paginated published products only |
| `GET` | `/api/v1/products/:slug` | `slug` | Returns `{ product }`, `{ redirectToSlug }` (from `product_slug_history`), or `404` (including archived message) |
| `GET` | `/api/v1/search/suggest` | `q` (`min 2 chars`) | Up to 6 matching products + 5 categories |
| `GET` | `/api/v1/cms/home` | — | Published homepage, scheduled banners/ads inside UTC window, visible navigation |
| `GET` | `/api/v1/media/:id/file` | `id` | Validated local image with `nosniff` |

Products default to `availabilityStatus: "unknown"` until verified inventory exists in Phase 2C.
