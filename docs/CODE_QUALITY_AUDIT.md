# Neha Enterprises — Code Quality Audit (Phase 1G)

## 1. Stack & Language Compliance
- **JavaScript Only**: Zero `.ts` / `.tsx` source files across `app/`, `components/`, `lib/`, `services/`, `data/`, `hooks/`.
- **Framework**: Next.js `15.5.31` (App Router), React `19.0.0`, Tailwind CSS `3.4.17` (`@tailwindcss/forms`), Framer Motion `12.6.0`, GSAP `3.12.7`, Lucide React `0.487.0`.
- **Dependencies**: Minimal and focused — zero unused bloat libraries added during Phase 1G.

## 2. Static Hygiene Checks
- **Unsafe DOM / Code Execution Grep** (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, `new Function`, `javascript:`, `document.write`, `localStorage.setItem.*pass`, `console.log(`): **0 hits** across all source files.
- **Duplicate Logic Check**: Single source of truth enforced across:
  - `StoreProvider.js` (storefront/cart/wishlist/compare/account/PC builds)
  - `AdminProvider.js` (isolated ERP demo state)
  - `lib/money.js` + `lib/orderCalculationEngine.js` (pricing & totals)
  - `lib/inventoryLedger.js` (single perpetual stock ledger for online + POS)
  - `lib/accountingEngine.js` (double-entry journals)
  - `lib/pcCompatibilityEngine.js` (16-rule pure compatibility engine)
  - `data/categories.js` (9 categories, 50 subcategories shared by storefront & admin)
- **Automated Test Suite**: `tests/phase1{c,d,e,f,g}.test.mjs` — **36 / 36 passing** (`185ms`, `0` failures) via built-in `node --test`.

## 3. Verified Defects Found & Resolved in Phase 1G
1. **CSV Formula Injection (CWE-1236)** — `services/adminStoreService.js`: Added leading `' ` neutralization for `=`, `+`, `-`, `@`, `\t`, `\r` in `toCsvString()`.
2. **Misleading Product Image Reuse** — `data/products.js` & `AdminGenericModuleView.js`: Replaced `smart-tv.jpg` on sofa/dining items with honest `public/images/products/image-unavailable.svg` and registered it in Media Library.
3. **Runtime Admin Product Slug Resolution** — `app/products/[slug]/page.js` + new `components/products/DynamicProductPageClient.js`: Enabled `dynamicParams = true` so runtime-created admin demo products render at `/products/<slug>` and archived products display `"Product Archived"` without rebuilding.
4. **Dashboard Select Caret Overlap** — `components/admin/AdminDashboardView.js`: Adjusted range `<select>` padding from `px-3.5` to `pl-3.5 pr-8`.

## 4. Minor Non-Blocking Notes
- Running inline Node ESM imports prints `MODULE_TYPELESS_PACKAGE_JSON` warning because `package.json` omits `"type": "module"` (intentional for Next.js CommonJS tooling compatibility — leave unchanged).
- Git repository is not initialized in the workspace (`fatal: not a git repository`). Recommend initializing Git before Phase 2 backend work.
- `53` of `138` `/admin/*` routes use `AdminGenericSectionView` as honest backend-dependent interface previews awaiting Phase 2 REST endpoints.
