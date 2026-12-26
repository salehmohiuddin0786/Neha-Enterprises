# Neha Enterprises — Complete Application Route Matrix (Phase 1G)

**Reconciliation Summary**:
- **182** `app/**/page.js` route pattern files (`138` `/admin/*` + `44` non-admin).
- **Next.js Build Output**: `168` Static (`○`, includes `/_not-found` and `/icon.svg`), `3` SSG (`●`: 9 categories + 50 subcategories + 16 PDPs = `75` pre-rendered paths), `13` Dynamic (`ƒ`) → **255 concrete application routes** (`245/245` static HTML pages generated).
- **Playwright Desktop Audit**: **46/46** non-admin routes + **138/138** admin routes = **184/184 PASS** (`0` console errors, `0` failed requests, `0` horizontal overflow).

## A. Non-Admin Routes (Storefront, Auth, Customer Account, Info/Policy)

| # | Tested Route | HTTP | Overflow | Errs | Broken Img | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | 200 | 0px | 0 | 0 | PASS |
| 2 | `/about` | 200 | 0px | 0 | 0 | PASS |
| 3 | `/account` | 200 | 0px | 0 | 0 | PASS |
| 4 | `/account/addresses` | 200 | 0px | 0 | 0 | PASS |
| 5 | `/account/business-enquiries` | 200 | 0px | 0 | 0 | PASS |
| 6 | `/account/documents` | 200 | 0px | 0 | 0 | PASS |
| 7 | `/account/notifications` | 200 | 0px | 0 | 0 | PASS |
| 8 | `/account/orders` | 200 | 0px | 0 | 0 | PASS |
| 9 | `/account/orders/DEMO-NEHA-TEST` | 200 | 0px | 0 | 0 | PASS |
| 10 | `/account/pc-builds` | 200 | 0px | 0 | 0 | PASS |
| 11 | `/account/preferences` | 200 | 0px | 0 | 0 | PASS |
| 12 | `/account/profile` | 200 | 0px | 0 | 0 | PASS |
| 13 | `/account/recently-viewed` | 200 | 0px | 0 | 0 | PASS |
| 14 | `/account/refunds` | 200 | 0px | 0 | 0 | PASS |
| 15 | `/account/returns` | 200 | 0px | 0 | 0 | PASS |
| 16 | `/account/security` | 200 | 0px | 0 | 0 | PASS |
| 17 | `/account/support` | 200 | 0px | 0 | 0 | PASS |
| 18 | `/account/wishlist` | 200 | 0px | 0 | 0 | PASS |
| 19 | `/build-pc` | 200 | 0px | 0 | 0 | PASS |
| 20 | `/business` | 200 | 0px | 0 | 0 | PASS |
| 21 | `/cart` | 200 | 0px | 0 | 0 | PASS |
| 22 | `/categories/laptops` | 200 | 0px | 0 | 0 | PASS |
| 23 | `/categories/laptops/gaming-laptops` | 200 | 0px | 0 | 0 | PASS |
| 24 | `/checkout` | 200 | 0px | 0 | 0 | PASS |
| 25 | `/compare` | 200 | 0px | 0 | 0 | PASS |
| 26 | `/contact` | 200 | 0px | 0 | 0 | PASS |
| 27 | `/faq` | 200 | 0px | 0 | 0 | PASS |
| 28 | `/forgot-password` | 200 | 0px | 0 | 0 | PASS |
| 29 | `/login` | 200 | 0px | 0 | 0 | PASS |
| 30 | `/order-success/DEMO-NEHA-TEST` | 200 | 0px | 0 | 0 | PASS |
| 31 | `/privacy-policy` | 200 | 0px | 0 | 0 | PASS |
| 32 | `/products/nebula-x1-pro-5g` | 200 | 0px | 0 | 0 | PASS |
| 33 | `/products/modular-fabric-sofa-3-2` | 200 | 0px | 0 | 0 | PASS |
| 34 | `/products/solid-oak-6-seater-dining-set` | 200 | 0px | 0 | 0 | PASS |
| 35 | `/register` | 200 | 0px | 0 | 0 | PASS |
| 36 | `/reset-password` | 200 | 0px | 0 | 0 | PASS |
| 37 | `/return-policy` | 200 | 0px | 0 | 0 | PASS |
| 38 | `/search?q=godrej` | 200 | 0px | 0 | 0 | PASS |
| 39 | `/shipping-policy` | 200 | 0px | 0 | 0 | PASS |
| 40 | `/shop` | 200 | 0px | 0 | 0 | PASS |
| 41 | `/support` | 200 | 0px | 0 | 0 | PASS |
| 42 | `/terms` | 200 | 0px | 0 | 0 | PASS |
| 43 | `/track-order` | 200 | 0px | 0 | 0 | PASS |
| 44 | `/verify-account` | 200 | 0px | 0 | 0 | PASS |
| 45 | `/warranty` | 200 | 0px | 0 | 0 | PASS |
| 46 | `/wishlist` | 200 | 0px | 0 | 0 | PASS |

## B. Admin ERP Routes (138 total)
Every `/admin/*` route is individually audited in [ADMIN_COMPLETE_ROUTE_AUDIT.md](./ADMIN_COMPLETE_ROUTE_AUDIT.md) — **138/138 PASS**.

## C. SSG Parameter Expansion (75 concrete paths)
- `/categories/[category]` — **9** categories (`mobiles`, `laptops`, `computers`, `pc-components`, `home-appliances`, `tvs-and-audio`, `accessories`, `refurbished`, `offers`).
- `/categories/[category]/[subcategory]` — **50** nested subcategories.
- `/products/[slug]` — **16** pre-rendered seed demo PDPs (`dynamicParams = true` additionally serves runtime-created Admin ERP demo products without rebuild).
