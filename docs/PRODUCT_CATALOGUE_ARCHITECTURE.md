# Neha Enterprises — Product Catalogue Architecture (Phase 1B)

## Overview

Phase 1B runs on a normalised, local **Stitch V3 demonstration dataset** (`data/products.js` + `data/categories.js`) accessed through a centralised service layer (`services/catalogueService.js`).

> **Strict scope adherence:** Zero Zeshaan Electronics Excel records are imported. All product names, prices (`₹*`), availability labels, and specifications are marked as demonstration data (`isSample: true`). No reviews, ratings, unverified warranties, or live stock quantities are fabricated.

## Data Sources

| File | Responsibility | Current Size / Counts |
|---|---|---|
| [data/categories.js](file:///g:/Usama/Usama/Neha%20enterpises/data/categories.js) | Top-level categories, nested subcategories, homepage category cards, brand lists, lookup helpers (`getCategoryBySlug`, `getSubcategoryBySlug`) | **9** top-level categories, **50** subcategories |
| [data/products.js](file:///g:/Usama/Usama/Neha%20enterpises/data/products.js) | Normalised demo product catalogue (`TRENDING_PRODUCTS` + `SHOP_CATALOGUE` combined into `ALL_PRODUCTS`) | **16** unique demo records (`16` unique slugs) |
| [data/navigation.js](file:///g:/Usama/Usama/Neha%20enterpises/data/navigation.js) | Header, mega menu, popular searches, popular categories, and footer navigation mapped to real Next.js routes | — |
| [services/catalogueService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/catalogueService.js) | Async/sync data access, filtering, sorting, facet extraction, category counts, related products, and search suggestions | Ready for API/MySQL swap |
| [lib/format.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/format.js) | `formatINR`, `calculateDiscountPercent`, `slugify`, `parseINRPrice` | Shared utility helpers |

## Product Record Schema

Each record in `data/products.js` uses a relational-friendly schema:

- Identity: `id`, `slug`, `brand`, `title`, `modelRef`
- Taxonomy: `category`, `categorySlug`, `subcategory`, `subcategorySlug`, `tab`
- Merchandising flags: `condition`, `isFeatured`, `isOffer`, `offerTags`, `isNew`, `sortOrder`, `badge`, `badgeClass`, `isSample`
- Pricing & availability: `price`, `mrp` (`null` when absent), `availabilityLabel`
- Media & provenance: `image`, `imageSource`, `gallery[]` (`{ src, alt }`)
- Attributes & copy: `specs`, `specAttributes` (object for dynamic facet filtering), `specifications[]` (`{ label, value }`), `quickViewDesc`, `description`, `warrantyNote` (`null` when unverified)
- Relationships & variants: `relatedSlugs[]`, `variants[]` (`{ label, price, mrp, desc }`)

## Category Distribution (Verified via Node)

| Category Slug | Demo Count | Notes |
|---|---|---|
| `home-appliances` | 9 | Refrigerators, ACs, washers, deep freezers, etc. |
| `tvs-and-audio` | 4 | Smart TVs and ANC headphones |
| `mobiles` | 2 | `nebula-x1-pro-5g`, `slatetab-pro-13` |
| `laptops` | 1 | `apexbook-pro-16` |
| `computers` | 0 | Intentionally renders empty state |
| `pc-components` | 0 | Intentionally renders empty state |
| `accessories` | 0 | Intentionally renders empty state |
| `refurbished` | 0 | Intentionally renders empty state |
| `offers` | 4 | Tag-filtered across `ALL_PRODUCTS` where `isOffer === true` |

Total unique products across `ALL_PRODUCTS`: **16** (`uniqueSlugs: 16`, **0 duplicates**).

## Service Layer API (`services/catalogueService.js`)

| Export | Purpose |
|---|---|
| `getCategories()` | Returns all 9 categories and nested subcategories |
| `getCategoryInfo(categorySlug)` | Looks up a single category record |
| `getSubcategoryInfo(categorySlug, subcategorySlug)` | Looks up a nested subcategory record |
| `filterAndSortProducts(opts)` | Filters by category/subcategory/offer tags, price range, brands, conditions, dynamic `specFilters`, search query; sorts by `relevance`, `price-asc`, `price-desc`, `newest` |
| `getProductCountsByCategory()` | Computes live item counts per category (plus `all` and `offers`) |
| `getFacetsForProducts(products)` | Extracts dynamic brands, conditions, spec attribute values, and min/max price range |
| `getTrendingProducts()` | Returns `TRENDING_PRODUCTS` |
| `getCatalogueProducts(params)` | Async wrapper over `filterAndSortProducts` |
| `getProductBySlug(slug)` | Resolves a product record by slug |
| `getRelatedProducts(product, limit)` | Resolves explicit `relatedSlugs` with fallback to other catalogue records |
| `searchAllProducts(query)` | Full catalogue search wrapper |
| `getSearchSuggestions(query, limit)` | Returns matching products + matching categories/subcategories for the live search dropdown |

## Image Asset Provenance

All assets are stored locally under `public/images/` (no external Stitch CDN hotlinks):

- **4 authentic extracted Stitch V3 JPEGs** (`public/images/stitch/`): `stitch-01-874d5d72d38f.jpg`, `stitch-02-dfaa9f5d85d0.jpg`, `stitch-03-24cc3a9dca55.jpg`, `stitch-04-d3e3d928c6ba.jpg`
- **9 locally generated replacement visuals** (`public/images/products/`): `air-conditioner.jpg`, `chest-freezer.jpg`, `gpu.jpg`, `headphones.jpg`, `keyboard-mouse.jpg` *(added in Phase 1B)*, `laptop.jpg`, `smart-tv.jpg`, `tablet.jpg`, `washing-machine.jpg`
- **Temporary reuse disclosed**: `modular-fabric-sofa-3-2` and `solid-oak-6-seater-dining-set` temporarily reuse `/images/products/smart-tv.jpg` (disclosed via `imageSource: "Temporary local living-room visual substitute"` and on the PDP UI) because image generation returned HTTP 503 capacity errors for the sofa asset.

## Future MySQL Integration Path

UI routes and client components interact strictly through `services/catalogueService.js`. When Phase 2/backend integration begins, each exported function body can be replaced with MySQL-backed API calls or Server Actions returning the same normalised shape without redesigning frontend pages or components.
