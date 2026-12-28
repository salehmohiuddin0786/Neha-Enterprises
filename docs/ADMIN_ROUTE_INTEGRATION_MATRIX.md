# Neha Enterprises — Admin Route Integration Matrix (All 53 Generic Routes — Phase 2E)

Exact partition computed directly from `app/admin/**/page.js` and `LIVE_ADMIN_ROUTE_MAP` in [AdminGenericModuleView.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminGenericModuleView.js).

- **Total `AdminGenericSectionView` routes**: **53**
- **Live-wired operational views (Phase 2B–2E MySQL REST APIs)**: **30** (`+13` newly connected in Phase 2E!)
- **Remaining create/detail sub-forms or owner/external config**: **23**

## Live-Wired Routes (30)

| # | Route | Live Backend Endpoint |
| ---: | --- | --- |
| 1 | `/admin/advertisements` | `GET /admin/advertisements` |
| 2 | `/admin/attributes` | `GET /admin/attributes` |
| 3 | `/admin/campaigns` | `GET /admin/advertisements` |
| 4 | `/admin/coupons` | `GET /admin/offers` |
| 5 | `/admin/customers` | `GET /admin/customers` |
| 6 | `/admin/delivery` | `GET /admin/delivery-zones` *(2E)* |
| 7 | `/admin/delivery-zones` | `GET /admin/delivery-zones` *(2E)* |
| 8 | `/admin/goods-receipts` | `GET /admin/goods-receipts` *(2E)* |
| 9 | `/admin/installations` | `GET /admin/service-tickets` *(2E)* |
| 10 | `/admin/inventory/serial-numbers` | `GET /admin/inventory/serials` |
| 11 | `/admin/inventory/stock-count` | `GET /admin/inventory/balances` |
| 12 | `/admin/notifications` | `GET /admin/notifications` *(2E)* |
| 13 | `/admin/offers` | `GET /admin/offers` |
| 14 | `/admin/pc-builder/presets` | `GET /admin/pc-builds` *(2E)* |
| 15 | `/admin/pc-builder/quotations` | `GET /admin/quotations` *(2E)* |
| 16 | `/admin/purchase-orders` | `GET /admin/purchase-orders` |
| 17 | `/admin/purchase-returns` | `GET /admin/purchase-returns` *(2E)* |
| 18 | `/admin/purchases` | `GET /admin/purchase-orders` |
| 19 | `/admin/refunds` | `GET /admin/refunds` *(2E)* |
| 20 | `/admin/replacements` | `GET /admin/warranty-claims` *(2E)* |
| 21 | `/admin/returns` | `GET /admin/returns` *(2E)* |
| 22 | `/admin/subcategories` | `GET /admin/categories` |
| 23 | `/admin/suppliers` | `GET /admin/suppliers` |
| 24 | `/admin/support/categories` | `GET /admin/service-tickets` *(2E)* |
| 25 | `/admin/warranty-claims` | `GET /admin/warranty-claims` *(2E)* |
| 26 | `/admin/website` | `GET /admin/cms/pages` |
| 27 | `/admin/website/banners` | `GET /admin/banners` |
| 28 | `/admin/website/footer` | `GET /admin/cms/navigation` |
| 29 | `/admin/website/navigation` | `GET /admin/cms/navigation` |
| 30 | `/admin/website/pages` | `GET /admin/cms/pages` |

## Remaining Deferred Generic Routes (23)

1. `/admin/advertisements/[id]` — detail/edit sub-form
2. `/admin/advertisements/new` — create sub-form
3. `/admin/customer-groups` — deferred module
4. `/admin/customers/[id]` — detail/edit sub-form
5. `/admin/notification-settings` — external provider config (owner)
6. `/admin/notification-templates` — template editor
7. `/admin/pc-builder/compatibility` — compatibility matrix editor
8. `/admin/pc-builder/components` — component mapping editor
9. `/admin/purchases/[id]` — PO detail sub-form
10. `/admin/purchases/new` — PO create sub-form
11. `/admin/quotations/[id]` — quotation detail sub-form
12. `/admin/quotations/new` — quotation create sub-form
13. `/admin/sales/[id]` — sale detail sub-form
14. `/admin/shipping-methods` — carrier/shipping config (owner)
15. `/admin/specifications` — spec template editor
16. `/admin/staff/[id]` — staff detail/edit sub-form
17. `/admin/staff/new` — staff invite/create sub-form
18. `/admin/suppliers/[id]` — supplier detail sub-form
19. `/admin/suppliers/new` — supplier create sub-form
20. `/admin/support/[id]` — ticket detail sub-form
21. `/admin/support/templates` — reply template editor
22. `/admin/website/homepage` — visual CMS section editor
23. `/admin/website/sections` — visual CMS section editor
