# Neha Enterprises — Outstanding Implementation Backlog

Carried forward transparently from Phase 1G through Phase 2D — no item silently removed.

| # | Item | Target Phase | Notes |
| --- | --- | --- | --- |
| 1 | 36 remaining secondary `/admin/*` screens (`AdminGenericSectionView`) | Phase 2E | Reduced from 53 → 36 in Phase 2D (17 routes now live-wired to real MySQL REST APIs with loading/empty/401/403/error states). |
| 2 | Full interactive write-form cutover for cart/checkout/POS/orders/quotes/returns UI | Phase 2E | Backend APIs, transactions, GST engine, HMAC webhooks, and `services/backendCommerceService.js` adapter are live & tested (`phase2d.test.js`). |
| 3 | Automated accounting outbox consumer & double-entry journal posting worker | Phase 2E | `accounting_event_outbox` records are emitted idempotently across Phase 2D transactions. |
| 4 | Automated stock reservation expiry background job | Phase 2E | Cancellation release works live; scheduled expiry sweep pending. |
| 5 | Full `182 × 7` responsive sweep (beyond 98-cell Phase 1G + 49-cell Phase 2C + 56-cell Phase 2D matrices) | Phase 2F | Staging QA pass. |
| 6 | Firefox & WebKit/Safari browser engine tests | Phase 2F | Binaries not installed locally. |
| 7 | Manual screen-reader testing (NVDA, JAWS, VoiceOver, TalkBack) | Phase 2F | Not executed automatically. |
| 8 | Physical A4 / A5 / 58mm / 80mm thermal printer & hardware barcode scanner calibration | Phase 2F | Headless Chrome A4 PDFs verified only. |
| 9 | Next.js `15.5.31` bundled `postcss <=8.5.22` advisories (4 GHSAs: `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`) | Phase 2F | Build-time CSS tool under `next`; fix requires breaking `next@16.5.3` upgrade — separate tested migration plan required. |
| 10 | Official business info (address, phone, email, GSTIN, legal policies, store pickup locations, delivery charges, GST rates) | Owner Pre-Launch | Left unset/placeholder in `business_settings`, `delivery_zones`, and `commercial_documents`. |
| 11 | Real product photography (including sofa & dining placeholders) | Owner / Content | Currently using honest `image-unavailable.svg` + demo JPEGs. |
| 12 | Live SMS OTP, Email, WhatsApp, Google OAuth, Courier & Payment Gateway integrations | Phase 2E / Launch | Disabled provider interfaces + HMAC webhook contract ready. |
