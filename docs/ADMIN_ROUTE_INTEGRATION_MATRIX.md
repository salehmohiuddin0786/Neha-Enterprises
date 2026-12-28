# Neha Enterprises — Admin Route Integration Matrix (All 53 Generic Routes — Phase 2F)

Computed directly from [AdminGenericModuleView.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminGenericModuleView.js) and [AdminLiveCreateForms.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminLiveCreateForms.js).

- **Total `AdminGenericSectionView` routes**: **`53`**
- **Live-connected to real MySQL REST APIs**: **`47`** (`30` exact list/ops routes + `5` Phase 2F list routes + `8` dynamic `[id]` detail prefix bindings + **`4` real `POST` create forms**!)
- **Honest Owner / External-Provider Configuration Required**: **`6`**
- **Unexplained preview-only operational screens**: **`0`**

## 4 Real Backend `POST` Create Forms (Phase 2F)
1. `/admin/suppliers/new` → `POST /api/v1/admin/suppliers`
2. `/admin/advertisements/new` → `POST /api/v1/admin/advertisements`
3. `/admin/purchases/new` → `POST /api/v1/admin/purchase-orders` (loads live suppliers, warehouses, products)
4. `/admin/quotations/new` → `POST /api/v1/admin/quotations` (loads live products)

## 5 Newly Connected List Views (Phase 2F)
- `/admin/specifications` (`GET /admin/attributes`)
- `/admin/pc-builder/components` (`GET /admin/products`)
- `/admin/pc-builder/compatibility` (`GET /admin/pc-builds`)
- `/admin/website/homepage` (`GET /admin/cms/pages`)
- `/admin/website/sections` (`GET /admin/banners`)

## 8 Dynamic Detail Views (`LIVE_DETAIL_PREFIXES`, Phase 2F)
- `/admin/suppliers/[id]`, `/admin/purchases/[id]`, `/admin/quotations/[id]`, `/admin/customers/[id]`, `/admin/advertisements/[id]`, `/admin/sales/[id]`, `/admin/staff/[id]`, `/admin/support/[id]`

## 6 Genuine Owner / External-Provider Config-Required Routes
1. `/admin/staff/new` — Owner security & SMTP invite policy required.
2. `/admin/customer-groups` — Owner wholesale pricing tier & credit policy approval required.
3. `/admin/notification-settings` — External SMS/Email/WhatsApp provider credentials required.
4. `/admin/notification-templates` — Owner/legal-approved notification message copy required.
5. `/admin/shipping-methods` — Owner-approved carrier, rate matrix & store pickup addresses required.
6. `/admin/support/templates` — Owner-approved support response templates required.
