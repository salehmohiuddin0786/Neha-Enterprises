# Neha Enterprises — Admin Route Integration Matrix (All 53 Generic Routes)

Exact partition computed directly from `app/admin/**/page.js` and `LIVE_ADMIN_ROUTE_MAP` in [AdminGenericModuleView.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminGenericModuleView.js).

- **Total `AdminGenericSectionView` routes**: **53**
- **Live-wired read views (Phase 2B/2C/2D MySQL APIs)**: **17**
- **Honestly deferred (Phase 2E / interactive forms / owner workflow)**: **36**

## Live-Wired Routes (17)

| Route | Live Endpoint | Auth Gate | Status in Backend Mode |
| --- | --- | --- | --- |
| `/admin/advertisements` | `GET /admin/advertisements` | `website:view` | Live MySQL table view (loading/empty/401/403/error) |
| `/admin/attributes` | `GET /admin/attributes` | `products:view` | Live MySQL table view |
| `/admin/campaigns` | `GET /admin/advertisements` | `website:view` | Live MySQL table view |
| `/admin/coupons` | `GET /admin/offers` | `website:view` | Live MySQL table view |
| `/admin/customers` | `GET /admin/customers` | `customers:view` | Live MySQL table view |
| `/admin/inventory/serial-numbers` | `GET /admin/inventory/serials` | `inventory:view` | Live MySQL table view (masked serial/IMEI) |
| `/admin/inventory/stock-count` | `GET /admin/inventory/balances` | `inventory:view` | Live MySQL table view |
| `/admin/offers` | `GET /admin/offers` | `website:view` | Live MySQL table view |
| `/admin/purchase-orders` | `GET /admin/purchase-orders` | `purchases:view` | Live MySQL table view |
| `/admin/purchases` | `GET /admin/purchase-orders` | `purchases:view` | Live MySQL table view |
| `/admin/subcategories` | `GET /admin/categories` | `products:view` | Live MySQL table view |
| `/admin/suppliers` | `GET /admin/suppliers` | `purchases:view` | Live MySQL table view |
| `/admin/website` | `GET /admin/cms/pages` | `website:view` | Live MySQL table view |
| `/admin/website/banners` | `GET /admin/banners` | `website:view` | Live MySQL table view |
| `/admin/website/footer` | `GET /admin/cms/navigation` | `website:view` | Live MySQL table view |
| `/admin/website/navigation` | `GET /admin/cms/navigation` | `website:view` | Live MySQL table view |
| `/admin/website/pages` | `GET /admin/cms/pages` | `website:view` | Live MySQL table view |

## Honestly Deferred Generic Routes (36)

| # | Route | Reason / Dependency |
| ---: | --- | --- |
| 1 | `/admin/advertisements/[id]` | Deferred detail/edit form (Phase 2E) |
| 2 | `/admin/advertisements/new` | Deferred create form (Phase 2E) |
| 3 | `/admin/customer-groups` | Deferred module (Phase 2E) |
| 4 | `/admin/customers/[id]` | Deferred detail/edit view (Phase 2E) |
| 5 | `/admin/delivery` | Deferred UI over Phase 2D delivery APIs (Phase 2E) |
| 6 | `/admin/delivery-zones` | Deferred UI over Phase 2D `/admin/delivery/zones` (Phase 2E) |
| 7 | `/admin/goods-receipts` | Deferred GRN listing endpoint & UI (Phase 2E) |
| 8 | `/admin/installations` | Deferred installation scheduling module (Phase 2E) |
| 9 | `/admin/notification-settings` | Deferred external notification settings (Phase 2E) |
| 10 | `/admin/notification-templates` | Deferred template editor (Phase 2E) |
| 11 | `/admin/notifications` | Deferred live notification feed UI (Phase 2E) |
| 12 | `/admin/pc-builder/compatibility` | Deferred admin compatibility editor (Phase 2E) |
| 13 | `/admin/pc-builder/components` | Deferred admin component catalog UI (Phase 2E) |
| 14 | `/admin/pc-builder/presets` | Deferred preset builder UI (Phase 2E) |
| 15 | `/admin/pc-builder/quotations` | Deferred PC quote queue UI (Phase 2E) |
| 16 | `/admin/purchase-returns` | Deferred list endpoint & UI (Phase 2E) |
| 17 | `/admin/purchases/[id]` | Deferred PO detail view (Phase 2E) |
| 18 | `/admin/purchases/new` | Deferred PO creation form (Phase 2E) |
| 19 | `/admin/quotations/[id]` | Deferred quotation detail view (Phase 2E) |
| 20 | `/admin/quotations/new` | Deferred quotation creation form (Phase 2E) |
| 21 | `/admin/refunds` | Deferred refund approval queue UI (Phase 2E) |
| 22 | `/admin/replacements` | Deferred replacement workflow module (Phase 2E) |
| 23 | `/admin/returns` | Deferred return inspection queue UI (Phase 2E) |
| 24 | `/admin/sales/[id]` | Deferred sale detail view (Phase 2E) |
| 25 | `/admin/shipping-methods` | Deferred carrier/shipping config (Phase 2E / Owner) |
| 26 | `/admin/specifications` | Deferred spec template editor (Phase 2E) |
| 27 | `/admin/staff/[id]` | Deferred staff edit form (Phase 2E) |
| 28 | `/admin/staff/new` | Deferred staff invite/create form (Phase 2E) |
| 29 | `/admin/suppliers/[id]` | Deferred supplier detail view (Phase 2E) |
| 30 | `/admin/suppliers/new` | Deferred supplier create form (Phase 2E) |
| 31 | `/admin/support/[id]` | Deferred support ticket detail (Phase 2E) |
| 32 | `/admin/support/categories` | Deferred support category config (Phase 2E) |
| 33 | `/admin/support/templates` | Deferred reply template config (Phase 2E) |
| 34 | `/admin/warranty-claims` | Deferred warranty RMA workflow (Phase 2E) |
| 35 | `/admin/website/homepage` | Deferred visual CMS section editor (Phase 2E) |
| 36 | `/admin/website/sections` | Deferred visual CMS section editor (Phase 2E) |
