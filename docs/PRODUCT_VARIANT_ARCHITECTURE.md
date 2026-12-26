# Neha Enterprises — Product Variant Architecture (Phase 2B)

- **Table**: `product_variants` (`id`, `product_id` FK, `sku` UNIQUE, `barcode` UNIQUE NULL, `name`, `combo_key`, `attributes_json`, `condition_type`, `status`, `archived_at`).
- **Duplicate Prevention**: `buildVariantComboKey(attributes)` normalizes, lowercases, and sorts attribute pairs (e.g. `{ Colour: "black", ram: "8gb" }` === `{ RAM: "8GB", Colour: "Black" }`) enforced by DB constraint `UNIQUE(product_id, combo_key)` → `409 Conflict`.
- **Variant-Level Pricing**: Stored inside `product_prices` keyed by `(product_id, variant_id)` in integer paise.
- **Single Inventory Source**: Deliberately contains **zero** `stock_qty` column — variant-level inventory lives exclusively in Phase 2C's perpetual `stock_movements` ledger.
