# Neha Enterprises — Business Configuration Readiness (Phase 5)

| Configuration Domain | Software Status | Owner/CA Approval Status |
| --- | --- | --- |
| Business Identity & Address | `PASS` (`/admin/setup` Stage 1) | `BLOCKED` (owner input pending) |
| GSTIN, PAN, HSN/SAC & Pricing Mode | `PASS` (Stage 2 + `gstTaxService.js`) | `BLOCKED` (CA input pending) |
| Financial Year, Periods & 40-Head CoA | `PASS` (Stage 3 + `accountingService.js`) | `BLOCKED` (CA opening balances pending) |
| Invoice & Document Numbering | `PASS` (Stage 8) | `BLOCKED` (owner prefix confirmation pending) |
| Warehouses & Store Locations | `PASS` (Phase 2C APIs + Stage 4) | `BLOCKED` (real store details pending) |
| Delivery Zones & Charges | `PASS` (Phase 2D APIs + Stage 6) | `BLOCKED` (real PIN matrix pending) |
| Inventory Valuation Policy | `PASS` (`fifo`/`weighted_average` gate) | `BLOCKED` (CA selection pending) |
| Payment Methods | `PASS` (Stage 7; external disabled) | `BLOCKED` (live gateway credentials pending) |
| Legal Policies | `PASS` (CMS-backed pages) | `BLOCKED` (owner/legal sign-off pending) |
