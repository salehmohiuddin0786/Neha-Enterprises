# Neha Enterprises — Phase 1D Route Matrix

## New Routes Added in Phase 1D (**2**)

| Route | Purpose | Generation |
|---|---|---|
| `/order-success/[reference]` | Demo order confirmation & printable summary (safe unknown ref handling) | Dynamic (`ƒ`) |
| `/track-order` | Demo order lookup, 12-status timeline, returns/cancellation preview & 4-doc A4 print preview | Static (`○`) |

## Upgraded Existing Routes

- `/cart` — Individual checkboxes, Select All/Deselect, Undo Removal, Save for Later/Restore, PC build grouping
- `/checkout` — Full 5-step validated checkout supporting Cart & isolated Buy Now (`?mode=buy-now`)
- `/products/[slug]` — True Buy Now session isolation
- `/build-pc` — Commercial cart guard blocking technical test fixtures

## Cumulative Application Route Count

- Phase 1A/1B/1C routes: **94**
- Phase 1D new routes: **2**
- **Total application routes**: **96** (+ `/_not-found` → `98 / 98` static/SSG pages + `1` dynamic route emitted by `npm run build`)
