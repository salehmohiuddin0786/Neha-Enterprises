# Neha Enterprises — Financial Initialization & Valuation Policy (Phase 3D)

- **Initialization Steps** (all gated by owner/CA approval — zero unapproved defaults in `neha_enterprises_dev`):
  1. Create Financial Year & monthly accounting periods (`POST /admin/finance/financial-years`).
  2. Initialize structural 40-head Chart of Accounts (`POST /admin/finance/accounts/init` — zero opening balances).
  3. Approve inventory valuation policy (`POST /admin/onboarding/valuation-policy` — `fifo` or `weighted_average`). Requires `caApproved: true` and **locks (`409`) once any journal entry is posted** (`phase3.test.js` verified).
  4. Post audited opening balance vouchers using double-entry engine (`Total Debit === Total Credit`). Never invent balancing capital entries or duplicate inventory value between opening stock and opening journals.
