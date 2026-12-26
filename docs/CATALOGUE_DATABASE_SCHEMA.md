# Neha Enterprises — Catalogue Database Schema (Phase 2B)

**Additive Migrations**:
- `20261226000200-create-catalogue-tables.js` (`19` tables)
- `20261226000300-create-cms-ads-offers-tables.js` (`8` tables)
- Foundation migration `20261226000100-create-foundation-tables.js` (`12` tables) **unmodified**.

**Total Tables in `neha_enterprises_dev` & `neha_enterprises_test`**: **`40`** (`12` foundation + `19` catalogue + `8` CMS/ads/offers/import + `SequelizeMeta`).

## 1. Catalogue, Pricing & Media Tables (`19`)
`media_assets`, `categories` (self-referencing `parent_id`), `brands`, `products` (FULLTEXT `ft_products_search`), `product_variants` (`UNIQUE(product_id, combo_key)` — zero conflicting stock counter!), `product_attributes`, `attribute_values`, `category_attributes`, `product_attribute_values`, `variant_attribute_values`, `product_specifications`, `product_prices` (integer paise `BIGINT`), `product_price_history` (append-only), `product_media`, `variant_media`, `product_tags`, `product_tag_mappings`, `product_relationships`, `product_slug_history`.

## 2. CMS, Banners, Ads, Offers & Import Jobs (`8`)
`cms_pages`, `cms_sections`, `cms_revisions`, `cms_navigation_items`, `cms_banners` (desktop/tablet/mobile media FKs), `advertisements` (internal only; checkout placement blocked), `offers_coupons` (reuses Phase 1D promotion math), `import_jobs`.

## 3. Initial Idempotent Seed (`20261226000200-seed-taxonomy-attributes.js`)
- `9` root categories + `49` unique-slug nested subcategories (`refurbished-laptops` is shared across `laptops` and `refurbished` in frontend `data/categories.js` → canonicalized cleanly to `1` unique row in MySQL!).
- `18` configurable electronics specification attributes (`RAM`, `Storage`, `Colour`, `Processor`, `CPU Socket`, `Chipset`, `RAM Generation`, `Form Factor`, etc.).
- `1` draft homepage `cms_pages` shell (`is_approved: false`).
- **`0` fictional commercial products** inserted.
