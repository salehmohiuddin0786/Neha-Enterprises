# Neha Enterprises — Feature Completion Matrix (Phase 1G)

**Classification Key**:
- **A** — Fully functional frontend (zero backend needed).
- **B** — Functional demonstration using synthetic data & pure JS engines.
- **C** — Backend-dependent with complete frontend interface & documented API contract.
- **D** — Incomplete frontend functionality (**0 remaining**).
- **E** — Broken functionality (**0 remaining**).

| Feature / Module | Class | Verified Evidence |
| --- | --- | --- |
| V3 Digital Playground Storefront & Responsive Layout | A | `home_1440.png`, 98/98 responsive cells |
| Category / Subcategory Navigation & URL-Synced Filters | A | 9 cats, 50 subcats, `CatalogueBrowser.js` |
| Live Search Suggestions, Highlighting & Keyboard Nav | A | `SiteHeader.js`, `/search?q=godrej` |
| Product Detail Page + Runtime Admin Product Slugs | B | Journey A (`live-runtime-gadget` live + archived) |
| Honest Image Placeholder (`image-unavailable.svg`) | A | Sofa & dining PDPs + Media Library |
| Cart, Selection, Partial Checkout, Undo & Save-for-Later | A | `StoreProvider.js`, `tests/phase1d.test.mjs` |
| Wishlist & Product Comparison (up to 4 items) | A | Synchronized tray + dedicated pages |
| Custom PC Builder (10 modes, 15 slots, 16 rules) | B | `tests/phase1c.test.mjs`, `build_pc_390.png` |
| Promotion, Tax Mode & Order Calculation Engines | B | `lib/money.js`, `tests/phase1d.test.mjs` |
| 5-Step Checkout Preview & Buy Now Isolation | B | Zero credential collection, `DEMO-NEHA-*` |
| Order Tracking (12 states) & Returns/Cancel Preview | B | `lib/orderWorkflow.js` |
| Business Enquiry & Draft Info/Policy Pages (9) | C | Form preview; owner approval pending |
| Customer Auth Preview & 16 Account Portal Routes | B/C | Separate session, cross-account isolation |
| Admin ERP — 85 Specialized Operational Screens | B | CRUD, pricing, ledger, POS, double-entry finance |
| Admin ERP — 53 Secondary Preview Routes | C | `AdminGenericSectionView` awaiting Phase 2 APIs |
| Print Templates (A4 / A5 / 58mm / 80mm DEMO) | B | 2 real A4 PDF exports verified in Chrome |
| CSV Export Formula Sanitization (CWE-1236) | A | `services/adminStoreService.js` + `tests/phase1g.test.mjs` |
| Admin RBAC Preview (9 Roles, Direct URL Check) | C | Journey C verified; must enforce server-side in Phase 2 |
| Live MySQL Persistence / Auth / Payments / Notifications | C | Blueprinted in `BACKEND_API_CONTRACT.md` & `PROPOSED_MYSQL_SCHEMA.md` |

**Totals**: **D = 0**, **E = 0**. All items ready for Phase 2 backend handoff.
