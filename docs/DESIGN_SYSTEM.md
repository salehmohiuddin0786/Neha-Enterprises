# Neha Enterprises — V3 Digital Playground Design System

## Source of Truth

All tokens are extracted verbatim from the Tailwind configuration inside `Neha_Stitch_V3.txt` and implemented in both [tailwind.config.js](file:///g:/Usama/Usama/Neha%20enterpises/tailwind.config.js) and [styles/tokens.css](file:///g:/Usama/Usama/Neha%20enterpises/styles/tokens.css).

## Color Palette

| Token | Value | Role |
|---|---|---|
| `electric-orange` / `primary` | `#FF5722` | Primary CTAs, wordmark accent, offers section |
| `on-electric-orange` / `on-primary` | `#181818` | High-contrast text on Electric Orange |
| `soft-lavender` / `secondary` | `#DCD3FF` | Hero playground, B2B banner, mega menu, mobile card accent |
| `on-soft-lavender` / `on-secondary` | `#181818` | High-contrast text on Soft Lavender |
| `warm-cream` / `surface-container-low` | `#FFF4E5` | Hero copy panel, refurbished section, newsletter banner |
| `on-warm-cream` | `#181818` | High-contrast text on Warm Cream |
| `deep-charcoal` / `dark-surface` | `#181818` | Announcement bar, PC builder, gaming section, footer, primary dark pills |
| `on-deep-charcoal` | `#FFFFFF` | Text on Deep Charcoal |
| `fresh-lime` / `tertiary` | `#D4F478` | Build a PC badge, laptop category/bento, discount pills, lime highlights |
| `on-fresh-lime` / `on-tertiary` | `#181818` | High-contrast text on Fresh Lime |
| `soft-blue` | `#DBEAFE` | AC & cooling category/bento/budget accents |
| `pure-white` / `surface` | `#FFFFFF` | Primary light background |
| `surface-container` | `#F9FAFB` | Inputs, search bar, filter sidebar, cart line items |
| `surface-container-high` | `#F3F4F6` | Tabs container, brand pills, hover states |
| `muted-text` / `on-surface-variant` | `#6B7280` | Secondary metadata and helper text |
| `light-border` / `outline-variant` | `#E5E7EB` | Hairline borders and card dividers |
| `dark-surface-container` | `#242428` | Cards inside dark charcoal sections |
| `dark-outline-variant` | `#36363C` | Borders inside dark charcoal sections |
| `success` | `#10B981` | Semantic success indicator |
| `error` | `#DC2626` | Semantic error indicator |

## Typography

Loaded via `next/font/google` in [app/layout.js](file:///g:/Usama/Usama/Neha%20enterpises/app/layout.js) with zero external CDN render-blocking:

- **Display (`font-display`)**: `Space Grotesk` (700) — hero headlines, section titles, brand wordmark
- **Headline (`font-headline`)**: `Plus Jakarta Sans` (600, 700) — card titles, feature headers, brand grid
- **Body & Label (`font-body`, `font-label`)**: `Inter` (400, 600) — copy, navigation, badges, controls
- **Mono (`font-mono`)**: `JetBrains Mono` (500) — INR pricing with `tabular-nums`, model codes

## Border Radii

- `sm`: `8px`
- `DEFAULT`: `16px`
- `md`: `20px`
- `lg`: `24px`
- `xl`: `28px`
- `full`: `9999px`

## Motion & Accessibility

- CSS keyframes `animate-float` (5.5s) and `animate-float-alt` (4.5s) preserve the exact Stitch hero floating labels/device motion.
- GSAP powers staggered above-the-fold hero entrance animation (`clearProps: "transform,opacity"`).
- Framer Motion powers `ScrollReveal` section entrances, slide-over drawers, modals, mobile nav drawer, mega menu, compare tray, and button tap feedback.
- All animations respect `prefers-reduced-motion: reduce` via both CSS media queries and the `useReducedMotion` hook.

## Icons

Per Phase 1A requirements, all Google Material Symbols icons from the static Stitch HTML are implemented with crisp matching **Lucide React** icons (`Search`, `User`, `Heart`, `ArrowLeftRight`, `ShoppingBag`, `Cpu`, `Menu`, `X`, `ArrowRight`, `ArrowDown`, `Eye`, `ZoomIn`, `Ruler`, `Minus`, `Plus`, `SlidersHorizontal`, `LayoutGrid`, `List`, `BadgeCheck`, `Lock`, `Truck`, `Headphones`, `Shield`, `RefreshCw`, `Home`, `Trash2`).
