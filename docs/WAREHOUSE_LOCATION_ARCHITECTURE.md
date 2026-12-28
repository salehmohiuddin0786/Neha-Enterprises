# Neha Enterprises — Warehouse & Location Architecture (Phase 2C)

- **`locations`**: Supports `showroom`, `retail_store`, `warehouse`, `service_centre`, `pickup`. Unique `code`, optional `address_json`, `manager_user_id`, `operating_hours`, `inventory_eligible`.
- **`warehouses`**: Linked to `location_id` FK (`RESTRICT`). Optional `capacity_units` and `tracks_positions` (so small retail stores don't need rack/bin overhead).
- **`warehouse_zones`**: Optional `zone_code`, `rack_code`, `bin_code` hierarchy for multi-warehouse expansion.
- **Zero Fictional Locations**: `neha_enterprises_dev` contains `0` invented locations/warehouses.
