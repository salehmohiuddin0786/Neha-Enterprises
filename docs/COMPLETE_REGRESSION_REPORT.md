# Neha Enterprises — Complete Regression Report (Phase 1G)

## 1. Automated Unit Suite (`node --test`)
Executed across all historical phase test files plus new Phase 1G coverage:
- `tests/phase1c.test.mjs` — PC Builder 16 rules, budget, power, saved builds, comparison
- `tests/phase1d.test.mjs` — Integer-paise money, promotions, order math, workflow transitions
- `tests/phase1e.test.mjs` — Auth validation, open-redirect defense, cross-account isolation
- `tests/phase1f.test.mjs` — Pricing margin/markup, ledger invariants, double-entry finance, RBAC
- `tests/phase1g.test.mjs` — CSV CWE-1236 neutralization, catalogue integrity, full perpetual inventory lifecycle, expanded credit-purchase/sales-return journal + reversal, all 9 roles RBAC, pricing boundaries, archive lifecycle
- **Result**: **`36 / 36 PASS` (`185ms`, `0` failed)**.

## 2. Live Production Server Regression (`npx next start -p 3017`, System Chrome)
- **All 138 `/admin/*` routes**: **`138 / 138 PASS`** (`0` console errors, `0` page errors, `0` failed requests, `0` overflow).
- **All 46 non-admin routes checked** (44 patterns + sofa/dining/search): **`46 / 46 PASS`**.
- **98 Responsive cells** (14 routes × 7 breakpoints `320–1920px`): **`98 / 98 PASS`**.
- **Journey A (Admin Create → Live Runtime PDP → Archive)**: **PASS**.
- **Journey B (Honest Furniture Placeholder SVG)**: Confirmed directly in `data/products.js` & `sofa_placeholder_1440.png` — `image-unavailable.svg` renders cleanly; `smart-tv.jpg` appears only in the unrelated below-the-fold Related Products shelf (`aiwa-55-4k-google-tv`).
- **Journey C (Direct URL RBAC as `sales`)**: **PASS** (`/admin/finance` & `/admin/pricing` show Restricted View).
- **Journey D (Real A4 Print-to-PDF)**: **PASS** (`69,596 B` & `35,780 B`).
- **Media Library Check**: Confirmed `image-unavailable.svg` listed among `14` static local assets.

## 3. Regressions Introduced by Phase 1G Fixes
**None.** All 4 targeted fixes passed build, unit, and live browser checks cleanly.
