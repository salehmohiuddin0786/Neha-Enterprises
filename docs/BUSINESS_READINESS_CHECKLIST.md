# Neha Enterprises — Business Readiness Checklist (Phase 3A)

Live route: `/admin/readiness` ([AdminReadinessView.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminReadinessView.js)) · API: `GET /api/v1/admin/onboarding/readiness`.

Derives **18 real MySQL gates** with **zero arbitrary completion percentages**:
`business_info`, `gst_config`, `financial_year`, `chart_of_accounts`, `opening_balances`, `valuation_method`, `warehouses`, `suppliers`, `products`, `product_images`, `opening_inventory`, `payment_methods`, `delivery_zones`, `legal_policies`, `staff_permissions`, `invoice_config`, `security_readiness`, `backup_readiness`.

Lists exact blocked actions per missing domain (e.g., Tax Invoices, Procurement, Storefront Launch, Automated COGS). On an unconfigured database, `liveReady` is honestly **`false`**.
