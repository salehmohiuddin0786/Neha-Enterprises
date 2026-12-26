# Neha Enterprises — Phase 1E Route Matrix

## New Routes Added in Phase 1E (**21**)

| Group | Route | Generation |
|---|---|---|
| Auth | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-account` | Static (`○`) |
| Account | `/account`, `/account/profile`, `/account/orders`, `/account/addresses`, `/account/wishlist`, `/account/pc-builds`, `/account/recently-viewed`, `/account/returns`, `/account/refunds`, `/account/notifications`, `/account/support`, `/account/security`, `/account/preferences`, `/account/business-enquiries`, `/account/documents` | Static (`○`) |
| Account Dynamic | `/account/orders/[reference]` | Dynamic (`ƒ`) |

## Cumulative Application Route Count

- Phase 1A–1D routes: **96**
- Phase 1E new routes: **21**
- **Total application routes**: **117** (+ `/_not-found` → `118 / 118` static/SSG + `2` dynamic routes emitted by `npm run build`)
