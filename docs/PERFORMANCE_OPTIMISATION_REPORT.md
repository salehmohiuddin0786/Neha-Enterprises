# Neha Enterprises — Performance Optimisation Report (Phase 1G)

## 1. Production Build Metrics (`npm run build`, Next.js `15.5.31`)
- **Build Duration**: `34s` (compile `12.8s`, static generation `245/245` pages).
- **Shared First Load JS**: **`103 kB`** (`chunks/1255-*.js` 46.3 kB + `chunks/4bd1b696-*.js` 54.2 kB + shared 2.01 kB).
- **Notable Route Budgets (First Load JS)**:
  - `/` (Homepage): `204 kB` (`36.8 kB` route chunk — full rich V3 showcase + Framer Motion/GSAP)
  - `/shop`, `/search`, `/categories/*`: `177 kB` (shared `CatalogueBrowser`)
  - `/products/[slug]`: `171 kB` (dynamic gallery, variants, specs, PIN checker, related items)
  - `/build-pc`: `140 kB` (15-slot builder + 16-rule engine)
  - `/admin`: `144 kB` (dashboard + charts + tables)
  - `/checkout`: `132 kB` (5-step checkout)
  - `/cart`: `128 kB`
  - `/account`: `129 kB`
  - Static info/policy pages (`/about`, `/faq`, `/terms`, etc.): **`106 kB`** (`194 B` route JS each!)

## 2. Structural Optimisations Already Present
- **Static Pre-Rendering**: `168` static (`○`) + `3` SSG (`●`, expanding to `75` HTML pages) = `245` generated pages served instantly as static HTML.
- **Zero Duplicate Calculation Passes**: Pure functions + React `useMemo` across filters, cart math, trial balance, and stock derivation.
- **Server-First Pages**: Static info/policy pages ship under `200 B` of route-specific JS; interactive islands isolated via `"use client"`.
- **Animation Performance**: CSS transform/opacity animations only; respects `prefers-reduced-motion`; minimal decorative animation inside operational `/admin/*` screens.
- **SVG Placeholder**: `image-unavailable.svg` is `1,151 B` (tiny, instant load, zero CLS).

## 3. Phase 2 Optimisation Opportunities (Not Yet Applied)
- Switch large product JPEGs (`394–725 kB` each in `public/images/products/` and `public/images/stitch/`) to Next.js `<Image>` / AVIF / WebP CDN optimization once real photography is uploaded in Phase 2B.
- Add server-side pagination/indexing once catalogue exceeds a few hundred SKUs in MySQL.
- Measure real Core Web Vitals (LCP, INP, CLS) in Lighthouse / field RUM on staging hardware after asset CDN setup.
