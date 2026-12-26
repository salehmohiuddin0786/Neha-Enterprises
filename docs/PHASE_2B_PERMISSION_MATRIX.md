# Neha Enterprises — Phase 2B Permission Matrix

Reuses the existing **9 roles**, **152 granular permissions**, and **6 sensitive flags** (`backend/src/permissions/rbacConstants.js`).

| Action Group | Module / Permission | Sensitive Flag / Extra Guard |
| --- | --- | --- |
| View/Create/Edit/Archive Categories & Brands | `products:view\|create\|edit\|archive` | Anti-cycle & active-product archive guard |
| Create/Edit/Duplicate Products & Variants | `products:create\|edit` | Starts as `draft`; unique SKU/barcode/slug/combo |
| Publish / Archive Products | `products:approve` / `products:archive` | Publish checks price/category/slug |
| Update Prices & Costs | `pricing:edit` | Requires `canViewCostAndMargins` (`super-admin`, `admin`, `accountant`) |
| View Price History | `pricing:view` | `purchase_cost` rows hidden w/o `canViewCostAndMargins` |
| Bulk Import / Export | `products:create` / `products:export` | Export strips `purchase_cost_rupees` w/o `canViewCostAndMargins` |
| Upload / Archive Media | `products:create` / `products:archive` | Reference-protected archive (`409`) |
| CMS Pages / Revisions / Banners / Ads / Offers | `website:view\|create\|edit` | Checkout ads blocked; safe URL validation |
