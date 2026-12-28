# Phase 5.1 — Centralized Loading Screen & Loading States

## 1. Purpose
Provide one centralized, accessible, V3-branded loading system shared across the **Neha Enterprises** customer storefront and admin ERP portal, with zero duplicated loader components, zero artificial delays, zero fake numerical percentages, and full `prefers-reduced-motion` and print support.

## 2. Centralized Module
- File: `components/ui/LoadingSystem.js`
- Keyframes & accessibility rules: `app/globals.css` (`nehaLogoReveal`, `nehaRingSpin`, `nehaIndeterminate`, `nehaSkeletonShimmer`, `@media (prefers-reduced-motion: reduce)`, `@media print` `.neha-no-print`)

### Brand Identity (Approved V3 Tokens)
| Token | Value | Usage |
| :--- | :--- | :--- |
| Charcoal background | `#181818` | `BrandedLoadingScreen` backdrop |
| Electric Orange | `#FF5722` | Primary spinner ring & logo background |
| Soft Lavender | `#DCD3FF` | Tagline text, ambient glow, progress gradient |
| Lime Accent | `#D4FF00` | Secondary orbital arc & progress gradient |
| Official Logo | `app/icon.svg` geometry | Inline `BrandedLogoMark` (instant zero-fetch render) |
| Wordmark | `NEHA ENTERPRISES` | `Space Grotesk` display font |
| Tagline | `Everything Tech. Anything Possible.` | Shown directly beneath wordmark |

## 3. Exported Primitives
| Component | Purpose |
| :--- | :--- |
| `BrandedLogoMark` | Inline SVG reusing exact `app/icon.svg` geometry |
| `BrandedLoadingScreen` | Charcoal `#181818` branded loader with smooth reveal, circular arc, indeterminate progress bar (no fake `%`), and smooth fade-out |
| `InitialBrandSplash` | One-time storefront initialization splash per browser session (`sessionStorage`); skips `/admin/*`; dismisses on next `requestAnimationFrame` (zero artificial delay); disabled when `prefers-reduced-motion: reduce` |
| `TopNavigationProgressBar` | Lightweight 3px gradient top bar triggered on internal link clicks; clears on `usePathname`/`useSearchParams` update with a 6s safety cap |
| `InlineSpinner` | Compact circular spinner for buttons, file inspection, and inline actions |
| `LoadingButton` | Shared button enforcing `disabled={disabled || loading}`, `aria-busy`, spinner, and duplicate-submit protection |
| `LoadErrorState` | Accessible error banner (`role="alert"`) with clear message and optional `Retry` button |
| `SkeletonBlock`, `MetricCardSkeleton`, `TableSkeleton`, `ChartSkeleton`, `ReportSkeleton`, `DashboardSkeleton`, `FormSkeleton`, `ProductGridSkeleton`, `StorefrontPageSkeleton` | Reusable `aria-busy` shimmer skeletons preventing layout shifts |

## 4. Next.js `loading.js` Boundaries
- `app/loading.js` → `StorefrontPageSkeleton`
- `app/shop/loading.js` → `ProductGridSkeleton`
- `app/search/loading.js` → `ProductGridSkeleton`
- `app/categories/[category]/loading.js` → `ProductGridSkeleton`
- `app/admin/loading.js` → `DashboardSkeleton`

## 5. Wired Flows
- **Root Layout (`app/layout.js`)**: mounts `TopNavigationProgressBar` and `InitialBrandSplash`.
- **Admin Auth Initialization (`AdminProvider.js`, `AdminShell.js`)**: `adminAuthLoading` starts `true` strictly in backend mode while `GET /api/v1/admin/auth/me` runs (with an 8s safety timeout so a hanging backend cannot freeze the UI). Displays `<BrandedLoadingScreen message="Preparing your workspace..." />` instead of flashing the Sign In guard.
- **Admin Dashboard (`AdminDashboardView.js`)**: `DashboardSkeleton` + `LoadErrorState` with Retry.
- **Admin Finance & Accounting (`AdminFinanceView.js`)**: `ReportSkeleton` + `LoadErrorState` with Retry + `LoadingButton` guards on `Initialize Standard CoA`, `Run Outbox Worker`, and `Refresh`.
- **Admin Generic Modules (`AdminGenericModuleView.js`)**: `TableSkeleton` + `LoadErrorState` with Retry.
- **Admin Readiness (`AdminReadinessView.js`)**: `DashboardSkeleton` + `LoadErrorState` with Retry.
- **Admin Setup Wizard (`AdminSetupWizardView.js`)**: `FormSkeleton` + `LoadErrorState` with Retry + `LoadingButton` on `Save Stage Progress` / `Record Approved Policy` + `InlineSpinner` during Excel/CSV read-only inspection.
- **Admin Live Create Forms (`AdminLiveCreateForms.js`)**: `LoadingButton` on Supplier, Advertisement, Purchase Order, and Quotation submissions.
- **Admin Login (`AdminAuthViews.js`)**: `submitting` state + `LoadingButton` preventing double submits.
- **Customer Login & Register (`LoginClient.js`, `RegisterClient.js`, `app/login/page.js`)**: `LoadingButton` preventing double submits + `FormSkeleton` Suspense fallback.
- **Checkout (`CheckoutPreviewClient.js`)**: `LoadingButton` on `Place Demo Order`.

## 6. Performance & Honesty Guarantees
- **Zero artificial delays**: no `setTimeout` sleep padding before hiding loaders.
- **No fake percentages**: progress bars are strictly indeterminate until measurable progress exists.
- **No infinite loaders**: `.finally()` clears every request loader, `AdminProvider` has an 8s safety timeout, and `TopNavigationProgressBar` has a 6s safety cap.
- **Print-safe**: `.neha-no-print` hides all loaders and progress bars in `@media print`.
- **Reduced motion**: animations halt cleanly under `prefers-reduced-motion: reduce`.
- **No database, schema, or accounting changes**: frontend-only presentation layer preserving demo and backend modes.
