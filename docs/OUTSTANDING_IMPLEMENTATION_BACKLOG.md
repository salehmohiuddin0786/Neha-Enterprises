# Neha Enterprises — Outstanding Implementation Backlog

Carried forward transparently from Phase 1G and Phase 2A — no item silently removed.

| # | Item | Target Phase | Notes |
| --- | --- | --- | --- |
| 1 | 53 secondary `/admin/*` screens (`AdminGenericSectionView`) | Phases 2D–2E | Backend APIs for catalogue/brands/categories/CMS/ads/offers/media/import-export (Phase 2B) and inventory/warehouses/serials/suppliers/POs/GRNs/transfers/adjustments/counts (Phase 2C) are live; interactive form cutover continues incrementally. |
| 2 | Full `182 × 7` responsive sweep (beyond 98-cell matrix + 184 desktop checks) | Phase 2F | Staging QA pass. |
| 3 | Firefox & WebKit/Safari browser engine tests | Phase 2F | Binaries not installed locally. |
| 4 | Manual screen-reader testing (NVDA, JAWS, VoiceOver, TalkBack) | Phase 2F | Not executed automatically. |
| 5 | Physical A4 / A5 / 58mm / 80mm thermal printer calibration | Phase 2F | Headless Chrome A4 PDFs verified only. |
| 6 | Next.js `15.5.31` bundled `postcss <=8.5.22` advisories (4 GHSAs: `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`) | Phase 2F | Build-time CSS tool under `next`; fix requires breaking `next@16.5.3` upgrade — separate tested migration plan required. |
| 7 | Official business info (address, phone, email, GSTIN, operating hours) | Owner Pre-Launch | Left unset/placeholder in `business_settings`. |
| 8 | Real product photography (including sofa & dining placeholders) | Phase 2B | Currently using honest `image-unavailable.svg` + demo JPEGs. |
| 9 | Owner/legal-approved policies & condition grade definitions | Owner Pre-Launch | Marked draft across storefront policy pages. |
| 10 | Live SMS OTP, Email, WhatsApp, Google OAuth & Payment Gateway integrations | Phases 2D–2E | Disabled service interfaces in place. |
| 11 | Full frontend `StoreProvider` / `AdminProvider` cutover to backend REST endpoints | Phases 2B–2E | `lib/apiClient.js` + `NEXT_PUBLIC_AUTH_MODE` ready; demo mode remains default until business modules migrate. |
