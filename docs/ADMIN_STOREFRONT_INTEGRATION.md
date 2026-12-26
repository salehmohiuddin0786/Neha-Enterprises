# Neha Enterprises — Admin ↔ Storefront Integration

- **Shared Product Source**: `mergeEffectiveCatalogue(ALL_PRODUCTS, productOverrides)` reflects local admin creates, price edits, and archival directly inside the shared frontend service model without creating contradictory datasets.
- **Orders Sync**: `/admin/orders/*` reads `StoreProvider.demoOrders` directly from storefront checkout.
- **Support & B2B Sync**: `/admin/support` reads `accountSupportTickets`; `/admin/business-enquiries` reads `accountBusinessEnquiries`.
- **Categories & Brands**: `/admin/categories` and `/admin/brands` reuse `data/categories.js` (`9` categories, `50` subcategories).
- **Session Isolation**: Admin (`neha_v3_admin_session`) and Customer (`neha_v3_demo_session`) remain strictly separated. Verified via Playwright (`admin_customer_sessions_separate: true`).
