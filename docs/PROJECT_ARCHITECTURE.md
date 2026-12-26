# Neha Enterprises — Project Architecture (Phase 1A)

## Overview

Neha Enterprises (`Everything Tech. Anything Possible.`) is a Next.js App Router e-commerce frontend built exclusively in **JavaScript** (no TypeScript) using **Tailwind CSS v3.4**, **Framer Motion**, **GSAP**, and **Lucide React**.

The UI preserves the approved **Google Stitch V3 Digital Playground** design exported in `Neha_Stitch_V3.txt` (8,008,509 bytes, 9 HTML documents). The original source file is preserved untouched on disk, and all 9 individual HTML screens are archived in `reference/stitch-screens/`.

## Directory Structure

```text
├── app/
│   ├── globals.css              # Design token import, Tailwind directives, float keyframes, reduced-motion rules
│   ├── layout.js                # Root layout, next/font/google fonts, persistent header/footer/drawers
│   ├── page.js                  # Homepage (all 14 V3 Digital Playground sections)
│   ├── shop/page.js             # Shop All catalogue page (filtering, search, sort, grid/list toggle)
│   └── products/[slug]/page.js  # Product Detail Page (gallery, zoom, variants, PIN checker, tabs, related)
├── components/
│   ├── providers/
│   │   └── StoreProvider.js     # Client state: Cart, Wishlist, Compare Tray, Quick View, Toast
│   ├── layout/
│   │   ├── AnnouncementBar.js   # Rotating charcoal announcement bar
│   │   ├── SiteHeader.js        # Two-level sticky header, search suggestions, mega menu, mobile drawer
│   │   ├── SiteFooter.js        # Charcoal multi-column footer with oversized NEHA watermark
│   │   ├── MobileBottomNav.js   # Fixed 5-item bottom nav bar for mobile/tablet viewports
│   │   ├── CartDrawer.js        # Slide-over shopping cart with qty controls and sample subtotal
│   │   ├── WishlistDrawer.js    # Slide-over wishlist with move-to-cart action
│   │   ├── CompareTray.js       # Floating product comparison bar
│   │   └── Toast.js             # Accessible status toast notification
│   ├── home/
│   │   ├── HeroSection.js       # Asymmetrical Warm Cream + Soft Lavender hero (GSAP entrance + float)
│   │   ├── CategoryExplorer.js  # 8-card tech explorer (desktop 8-col, tablet 4-col, mobile swipe)
│   │   ├── EditorialBento.js    # 12-col asymmetric bento collection grid
│   │   ├── TrendingProducts.js  # 4-col product showcase with category tabs
│   │   ├── PcBuilderSection.js  # Charcoal Custom PC Lab with hotspots, modes, 8 component pills
│   │   ├── AppliancesSection.js # Smart Kitchen, AC, and AI Laundry lifestyle section
│   │   ├── GamingSection.js     # Dark gaming & performance collection cards
│   │   ├── RefurbishedSection.js# Fresh Lime + Warm Cream refurbished marketplace section
│   │   ├── OffersSection.js     # Electric Orange bundle & clearance offers banner
│   │   ├── BudgetSection.js     # 5-tier Shop by Budget row
│   │   ├── BrandsSection.js     # 12-brand showcase grid
│   │   ├── BusinessSolutionsSection.js # B2B & institutional supply banner
│   │   ├── BenefitsSection.js   # 6 service trust categories
│   │   └── NewsletterSection.js # Email subscription form with consent checkbox
│   ├── products/
│   │   ├── ProductCard.js       # Reusable card (home, shop grid, and list variants)
│   │   ├── QuickViewModal.js    # Modal preview with Add to Cart and Full Details navigation
│   │   ├── ShopCatalogueClient.js # Interactive Shop All filtering, sorting, view toggle, mobile filter sheet
│   │   └── ProductDetailClient.js # Interactive PDP gallery, zoom, variant selector, qty, PIN check, tabs
│   └── ui/
│       ├── BrandLogo.js         # Custom inline SVG NEHA ENTERPRISES wordmark
│       ├── ScrollReveal.js      # Reduced-motion-safe Framer Motion viewport reveal wrapper
│       └── Button.js            # Shared pill button primitive with tap feedback
├── data/
│   ├── categories.js            # Home categories, Shop categories, brand lists
│   ├── products.js              # Centralised sample product catalogue (Stitch V3 demo data)
│   ├── navigation.js            # Announcement items, nav links, mega menu, search suggestions, footer
│   └── homeContent.js           # PC builder modes/parts/hotspots, gaming, refurbished, budget, benefits
├── hooks/
│   ├── useStore.js              # Context accessor for StoreProvider
│   ├── useReducedMotion.js      # prefers-reduced-motion media query hook
│   └── useScrollHeader.js       # Sticky header scroll elevation hook
├── services/
│   └── catalogueService.js      # Async catalogue abstraction ready for future MySQL API integration
├── lib/
│   ├── format.js                # INR currency formatting, slugification, price parsing
│   ├── motion.js                # Shared Framer Motion curves and variants
│   └── tokens.js                # JavaScript mirror of approved V3 design tokens
├── public/images/
│   ├── stitch/                  # Authentic JPEG assets extracted directly from base64 in Neha_Stitch_V3.txt
│   └── products/                # Generated studio/lifestyle replacements for authenticated Stitch CDN URLs
├── reference/stitch-screens/    # All 9 individual original HTML screens split cleanly from Neha_Stitch_V3.txt
├── styles/tokens.css            # CSS custom properties for V3 design tokens
└── docs/                        # Phase 1A technical, design, catalogue, and audit documentation
```

## Split Stitch Screen Mapping

| # | Original Export Label | App Router Destination |
|---|---|---|
| 01 | NEHA ENTERPRISES V3 — Digital Playground (Desktop) | `/` (`lg:` and above) |
| 02 | NEHA ENTERPRISES V3 — Digital Playground (Tablet) | `/` (`sm:`–`lg:`) |
| 03 | NEHA ENTERPRISES V3 — Digital Playground (Mobile) | `/` (below `sm:`) |
| 04 | V3 Shop All Products (Desktop) | `/shop` (`lg:` and above) |
| 05 | V3 Shop All Products (Tablet) | `/shop` (`md:`–`lg:`) |
| 06 | V3 Shop All Products (Mobile) | `/shop` (below `md:`) |
| 07 | V3 Product Details (Tablet) | `/products/[slug]` (`md:`–`lg:`) |
| 08 | V3 Product Details (Mobile) | `/products/[slug]` (below `md:`) |
| 09 | V3 Product Details (Desktop) | `/products/[slug]` (`lg:` and above) |

All relative Stitch `.html` links (`../v3-desktop/NehaV3Desktop.html`, `../v3-shop-all-desktop/V3ShopAllDesktop.html`, `../v3-pdp-desktop/V3ProductDetailDesktop.html`, etc.) are mapped to real Next.js App Router routes (`/`, `/shop`, `/products/[slug]`).

## Future Backend Readiness (MySQL)

`services/catalogueService.js` isolates data retrieval behind async functions (`getTrendingProducts`, `getCatalogueProducts`, `getProductBySlug`, `getRelatedProducts`, `searchAllProducts`). In a future phase, these functions can switch from `@/data/products` to MySQL-backed API endpoints without changing UI components.
