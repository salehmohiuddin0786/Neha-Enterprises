# Neha Enterprises — Category & Attribute Architecture (Phase 2B)

- **Unified Hierarchy**: Single self-referencing `categories` table (`parent_id` FK→`categories.id`) eliminates duplicate category/subcategory tables.
- **Anti-Cycle Validation**: `createsCategoryCycle()` traverses parent chain up to depth 25 on every update and rejects circular references with `400`.
- **Archive Protection**: Categories referenced by active or draft products cannot be archived (`409 Conflict`).
- **Taxonomy Reconciliation**: Approved frontend `data/categories.js` lists `9` root categories and `50` display subcategory entries; `refurbished-laptops` appears under both `laptops` and `refurbished`, so MySQL enforces global `UNIQUE(slug)` producing **`9` root + `49` unique subcategory rows (`58` total)**.
- **Brands**: Unique `name`/`slug`, safe URL validation (blocks `javascript:` / unsafe schemes), pagination, search, archive without deleting historical refs.
- **Electronics Attributes (`18` seeded)**: Supports mobiles, laptops, desktops, refrigerators, ACs, washing machines, TVs, and PC components without inventing missing specs.
