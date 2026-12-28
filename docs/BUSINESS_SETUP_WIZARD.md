# Neha Enterprises — Business Setup Wizard (Phase 3A)

Route: `/admin/setup` ([AdminSetupWizardView.js](file:///g:/Usama/Usama/Neha%20enterpises/components/admin/AdminSetupWizardView.js)) · Backend: [onboardingController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/onboardingController.js).

- **Access Control**: Super Admin only (`canManageRoles` sensitive flag enforced server-side; `sales` returns `403`).
- **10 Persistent Stages** (save progress & resume anytime inside `accounting_config`):
  1. Business Information (`displayName: "Neha Enterprises"`, legal name, address, email, mobile)
  2. Tax & GST Configuration (GST status, GSTIN format validation, state code, pricing mode)
  3. Financial Configuration (FY, CoA, valuation method, opening balances)
  4. Warehouse Configuration
  5. Commercial Policies
  6. Delivery & PIN Zones
  7. Payment Methods
  8. Document Prefixes & Footer
  9. Staff & Roles
  10. Final Readiness Review
- **Safety**: Zero invented legal names, GSTINs, addresses, tax rates, or opening balances.
- **Included Gates**: CA-approved Inventory Valuation Policy selector (`fifo` vs `weighted_average`, locked after first posted journal) and Read-Only Excel/CSV Worksheet Inspector.
