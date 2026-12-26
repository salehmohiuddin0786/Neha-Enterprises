# Neha Enterprises — Product Management Architecture

- **CRUD**: `/admin/products`, `/new`, `/[id]`, `/[id]/edit`, `/drafts`, `/archived`, `/import-export`.
- **Duplicate Guards**: [services/adminStoreService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/adminStoreService.js) rejects duplicate SKUs, barcodes, and URL slugs, and prevents duplicate variant attribute combinations via [lib/pricingEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/pricingEngine.js).
- **Safe Archival**: Referenced products are archived rather than permanently deleted (`canPermanentlyDeleteProduct`).
- **Pricing**: Gross Margin % (`profit/selling`) and Markup % (`profit/cost`) are computed separately in integer paise; selling below cost or minimum approved price flags `requiresApproval: true`.
- **Bulk Import/Export**: Blank CSV template download & synthetic row validator ensure invalid imports never partially corrupt existing catalogue records.
