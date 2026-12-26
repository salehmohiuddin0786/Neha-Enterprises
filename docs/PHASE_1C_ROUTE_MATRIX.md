# Neha Enterprises — Phase 1C Route Matrix

## New Routes Added in Phase 1C (**15 routes**)

| Route | Purpose | Generation |
|---|---|---|
| `/build-pc` | Interactive Custom PC Builder (10 modes, 15 slots, 16 compatibility rules, power meter, saved builds) | Static (`○`) |
| `/compare` | Dedicated product comparison (max 4, category-grouped, diff toggles) | Static (`○`) |
| `/wishlist` | Dedicated wishlist synced with drawer | Static (`○`) |
| `/cart` | Dedicated shopping cart powered by shared `cartMath.js` | Static (`○`) |
| `/checkout` | Frontend checkout preview with local validation (no payments) | Static (`○`) |
| `/business` | B2B & bulk purchase enquiry preview with local validation | Static (`○`) |
| `/about` | About draft page | Static (`○`) |
| `/contact` | Contact placeholders page | Static (`○`) |
| `/support` | Customer support hub draft | Static (`○`) |
| `/faq` | FAQ draft page | Static (`○`) |
| `/shipping-policy` | Shipping policy draft | Static (`○`) |
| `/return-policy` | Return policy draft | Static (`○`) |
| `/warranty` | Warranty info draft | Static (`○`) |
| `/privacy-policy` | Privacy policy draft | Static (`○`) |
| `/terms` | Terms of service draft | Static (`○`) |

## Cumulative Application Route Count

- Phase 1A/1B routes preserved: **79** (`/` home, `/shop`, `/search`, `9` categories, `50` subcategories, `16` PDPs, `/icon.svg`)
- Phase 1C new routes: **15**
- **Total application routes**: **94** (+ `/_not-found` → **97 / 97 static pages generated** by `npm run build`)
