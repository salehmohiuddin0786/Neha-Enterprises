# Neha Enterprises — Backend Integration Roadmap (Phase 2)

**Status**: Proposed implementation sequence after Phase 1G sign-off. No backend work has been started.

---

## Recommended Cutover Order

### Phase 2A — Infrastructure, Schema & Auth Foundations
1. Provision MySQL 8+ (dev/staging/prod), automated backups, TLS, and secret management (`.env` / vault — never committed).
2. Run migrations for `PROPOSED_MYSQL_SCHEMA.md` (strict SQL mode, InnoDB, UTC, paise columns).
3. Implement separate **Admin Auth** (`neha_adm_sid`, Argon2id, mandatory MFA for Owner/Accountant) and **Customer Auth** (`neha_cust_sid`).
4. Replace `services/adminAuthService.js` & `services/accountAuthService.js` demo adapters with real API calls; remove synthetic demo login buttons from production builds.
5. Wire append-only `audit_logs` middleware on every admin mutation.

### Phase 2B — Master Catalogue, Pricing & Media Pipeline
1. Migrate verified real inventory (owner-approved SKU list — NOT demo fixtures or unapproved Excel files).
2. Implement signed object storage (S3/R2) for product/banner images with MIME & size validation; replace `image-unavailable.svg` placeholders once real photography is approved.
3. Wire `services/catalogueService.js` to `/api/v1/products`, `/api/v1/categories`, `/api/v1/brands`, `/api/v1/search/suggest`.
4. Implement transactional bulk CSV/XLSX import (server-side validation + dry-run preview) and formula-safe export.
5. Enforce `canViewCostAndMargins` at API serialization level so purchase cost/margin never leaves the server for unauthorized roles.

### Phase 2C — Perpetual Inventory, Suppliers & Purchases
1. Implement atomic `stock_movements` service with row-level locks (`FOR UPDATE`) preventing negative available stock.
2. Connect `/admin/inventory/*`, `/admin/locations`, `/admin/warehouses`, `/admin/stock-transfers`.
3. Wire PO → Approved GRN → `stock_movements` + balanced AP journal (idempotent per GRN).
4. Encrypt IMEI/serial numbers at rest and keep strictly excluded from storefront responses.

### Phase 2D — Cart, PC Builder, Checkout, Orders & Payments
1. Move cart, wishlist, recently viewed, and saved PC builds from `localStorage` to MySQL tables with guest-to-customer merge on login.
2. Run `lib/pcCompatibilityEngine.js` server-side on order placement and quotation submission.
3. Integrate verified payment gateway (e.g., Razorpay/Stripe) with signed webhooks & idempotency keys — never handle raw card/UPI credentials.
4. Wire transactional order placement, stock reservation, tax calculation (after CA-approved HSN/GST rates), and printable server-backed PDFs.
5. Connect order tracking with secondary verification (reference + OTP/email/mobile).

### Phase 2E — Double-Entry Accounting, POS, Returns & B2B
1. Connect `lib/accountingEngine.js` to `journal_entries`/`journal_lines` with immutable posted rows and reversal-only corrections.
2. Integrate POS billing with the single shared inventory ledger.
3. Connect returns/replacements/refunds with double-refund DB guards and `canApproveRefunds` RBAC.
4. Enable SMS/email/WhatsApp provider (transactional only by default; promo opt-in respected) + CRM/B2B quotation workflows.

### Phase 2F — Security Hardening, Load Testing & Launch Gate
1. Upgrade Next.js past `15.5.31` (or adopt patched PostCSS override) after compatibility regression testing to clear `npm audit` findings.
2. Run SAST/DAST, OWASP ASVS checks, RBAC penetration tests (direct URL + API privilege escalation), load tests on `/api/v1/orders` stock concurrency, and backup restore drill.
3. Complete all items in `OWNER_CONFIGURATION_CHECKLIST.md` before DNS cutover.
