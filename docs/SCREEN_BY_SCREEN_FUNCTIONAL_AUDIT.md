# Neha Enterprises — Screen-by-Screen Functional Audit (Phase 1G)

## 1. Storefront & Discovery
- **Homepage (`/`)**: Announcement bar, sticky header, live search dropdown with `<mark>` highlighting, mega menu, hero, bento, category explorer, trending, offers, appliances, gaming, PC Builder promo, refurbished, budget, brands, business, benefits, newsletter, footer, mobile bottom nav. **Status**: PASS (Class A/B).
- **Catalogue (`/shop`, `/search`, `/categories/[category]`, `/categories/[category]/[subcategory]`)**: Breadcrumbs, subcategory nav, product count, brand/price/condition/spec filters, sort, grid/list toggle, active chips, mobile filter sheet, URL sync, honest empty states. **Status**: PASS (Class A/B).
- **Product Detail (`/products/[slug]`)**: Gallery + zoom, variant & quantity controls, sample price/MRP & discount calculation, condition, specs, warranty note (null when unverified), PIN checker (demo), Add to Cart, Buy Now, Wishlist, Compare, Share, related & recently viewed, sticky mobile actions. Runtime admin products & `"Product Archived"` state verified in Journey A. **Status**: PASS (Class B).
- **Furniture Placeholders**: `modular-fabric-sofa-3-2` and `solid-oak-6-seater-dining-set` render `image-unavailable.svg` (no substitute photo). Note: Playwright Journey B saw `smart-tv.jpg` **only** inside the below-the-fold Related Products card (`aiwa-55-4k-google-tv`), never on the furniture product itself. **Status**: PASS.

## 2. Advanced Shopping & Customer Portal
- **Custom PC Builder (`/build-pc`)**: 10 modes, 6 presets, 15 slots, 16 rules, power estimator, budget tracker, localStorage saved builds, print, share, cart guard. **Status**: PASS (Class B).
- **Compare (`/compare`)**: Up to 4 products, difference highlighting, mobile horizontal scroll inside table container, tray sync. **Status**: PASS (Class A/B).
- **Wishlist (`/wishlist`, `/account/wishlist`)**: Deduplicated, move-to-cart, clear, shared store sync. **Status**: PASS (Class A/B).
- **Cart (`/cart` + Drawer)**: Selection/deselect, partial checkout, qty +/-, undo remove, save for later, grouped PC builds. **Status**: PASS (Class A/B).
- **Checkout (`/checkout`, `/order-success/[reference]`, `/track-order`)**: 5-step checkout, Buy Now isolation, no card/UPI credential collection, `DEMO-NEHA-*` idempotent reference, 12-status tracking timeline, A4 print layout. **Status**: PASS (Class B).
- **Business Enquiry (`/business`) & 9 Draft Info/Policy Pages**: Client validation, honest draft/placeholder notices. **Status**: PASS (Class B/C).
- **Auth (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-account`) & 16 `/account/*` Routes**: Separate synthetic customer session, account-scoped isolation (Aarav vs Meera verified in Phase 1E), promo opt-in OFF by default. **Status**: PASS (Class B/C).

## 3. Admin ERP Portal (138 Routes)
- **85 Specialized Views**: Dashboard (live derived KPIs), Products CRUD + draft/archived + bulk CSV import/export (CWE-1236 sanitized), Pricing & margins (margin vs markup distinct), Inventory perpetual ledger + movements + transfers + locations, Retail POS & Sales, Orders workflow, Finance (Trial Balance, P&L, Balance Sheet, Journals, Expenses, Tax/HSN), Reports, Print Documents (A4/A5/58mm/80mm DEMO watermark), Staff/Roles/Permissions, Audit Logs, Media Library (14 local assets), PC Builder Admin, Support & B2B Sync, Settings. **Status**: PASS (Class B).
- **53 `AdminGenericSectionView` Routes**: Honest backend-dependent interface previews awaiting Phase 2 REST endpoints (e.g., suppliers, POs, GRNs, campaigns, CMS sub-pages, CRM segments, delivery zones). **Status**: Rendered HTTP 200 with zero errors — classified honestly as **Class C**.
- **Direct URL RBAC Verified (Journey C)**: `sales` role directly navigating to `/admin/finance` and `/admin/pricing` receives `Restricted View (Role Preview)`.
