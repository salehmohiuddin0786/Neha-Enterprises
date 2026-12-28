# Neha Enterprises — Phase 2E Outstanding Implementation Backlog

| # | Item | Target Phase | Notes |
| --- | --- | --- | --- |
| 1 | 23 remaining `AdminGenericSectionView` routes (mostly create/detail sub-forms & owner/external config) | Phase 2F | Reduced from `53 → 36 → 23` across Phases 2D–2E (`30/53` live-wired!). |
| 2 | Full interactive page-by-page write-form cutover for storefront `/cart`, `/checkout`, `/admin/pos`, and procurement detail forms over existing backend adapters | Phase 2F | All REST APIs + adapters (`backendCatalogueService`, `backendCommerceService`, `backendFinanceService`) are live & tested. |
| 3 | Official owner/CA configuration: business address, GSTIN, approved HSN/SAC rates, FY/periods, `accounting_config` valuation method (`fifo` vs `weighted_average`), pickup/delivery zones | Owner Pre-Launch | Safely unset/unconfigured. |
| 4 | Live payment gateway, SMS OTP, Email, WhatsApp, OAuth, courier & bank statement feed integrations | Owner / Launch | Disabled providers honestly preserved. |
| 5 | Full `182 × 7` responsive sweep, Firefox/WebKit, manual screen readers, physical thermal printers & barcode scanners | Phase 2F | Not available in local headless environment. |
| 6 | Dependency advisory remediation (`FE: 2`, `BE: 10` — incl. `next@15.5.31` / `postcss`) | Phase 2F | Requires owner-approved upgrade testing plan (no blind breaking upgrades). |
