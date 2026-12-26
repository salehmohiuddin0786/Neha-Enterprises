# Neha Enterprises — Backend API Contract (Phase 2 Blueprint)

**Status**: Proposed REST API contract for Phase 2 backend implementation. No live backend endpoints exist yet in Phase 1G.  
**Stack Target**: Next.js Route Handlers (or Node/Express service) backed by MySQL 8+ with HTTP-only session cookies and integer-paise money arithmetic.  
**Frontend Alignment**: Every endpoint maps directly to existing frontend services in `services/` and calculation engines in `lib/`.

---

## 1. Cross-Cutting Conventions

- **Base URL**: `/api/v1` (storefront + customer) and `/api/v1/admin` (ERP portal — strictly separated session cookie & RBAC middleware).
- **Money Format**: Integer **paise** (`*_paise`) in JSON requests/responses. `null` denotes *pending confirmation* — never coerced to `0`.
- **Idempotency**: State-mutating endpoints (`POST /orders`, `POST /admin/goods-receipts/:id/post`, `POST /admin/sales`, `POST /admin/refunds/:id/approve`) require an `Idempotency-Key` header (UUIDv4, stored 24h in DB).
- **Pagination**: `?page=1&limit=24&sort=...` → `{ data: [], meta: { page, limit, total, totalPages } }`.
- **Error Envelope**:
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {}, "requestId": "uuid" } }
  ```
- **Standard Error Codes**: `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (duplicate SKU/slug/idempotency/insufficient stock), `422 UNPROCESSABLE_ENTITY` (unbalanced journal, incompatible PC build), `429 RATE_LIMITED`.
- **Authentication**:
  - Customer cookie: `neha_cust_sid` (`HttpOnly; Secure; SameSite=Lax; Path=/`).
  - Admin cookie: `neha_adm_sid` (`HttpOnly; Secure; SameSite=Strict; Path=/api/v1/admin`).
  - CSRF protection: `SameSite` + `Origin` verification + anti-CSRF token on mutations.
- **Audit Logging**: Every `/api/v1/admin` mutation writes an immutable row to `audit_logs` (`actor_id`, `role`, `action`, `entity_type`, `entity_id`, `before_json`, `after_json`, `reason`, `ip`, `user_agent`, `created_at`).

---

## 2. Public Catalogue & Storefront Endpoints

| Method | Path | Frontend Service | Auth | Response / Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/categories` | `data/categories.js` | Public | 9 categories + 50 nested subcategories ordered by `display_order`. |
| `GET` | `/api/v1/brands` | `data/categories.js` | Public | Visible brands only. |
| `GET` | `/api/v1/products` | `services/catalogueService.js` | Public | Filters: `category`, `subcategory`, `brand`, `condition`, `minPrice`, `maxPrice`, `q`, `sort`, `page`, `limit`. Returns `status='active'` only. Strips cost/purchase/IMEI/serials. |
| `GET` | `/api/v1/products/:slug` | `app/products/[slug]/page.js` | Public | Active product with variants, specs, media, related products. `404` for archived/draft unless valid admin preview token. |
| `GET` | `/api/v1/search/suggest?q=` | `SiteHeader.js` | Public | Top 6 matching products, categories, brands. Parameterized full-text query. |
| `GET` | `/api/v1/delivery/methods` | `services/deliveryService.js` | Public | Enabled methods only. Returns `charge_paise: null` when unconfigured. |
| `POST` | `/api/v1/delivery/check-pincode` | `ProductDetailClient.js` | Public | Validates `^\d{6}$`. Returns serviceability from `delivery_zones`. |
| `GET` | `/api/v1/cms/home` | `data/homeContent.js` | Public | Active homepage banners, announcements, editorial slots. |
| `POST` | `/api/v1/business-enquiries` | `BusinessEnquiryClient.js` | Public (rate-limited) | Creates B2B enquiry (`B2B-...`). Captures company, contact, category, qty, budget, notes. |
| `POST` | `/api/v1/promotions/validate` | `lib/promotionEngine.js` | Public/Cust | Server-recomputes coupon eligibility & discount in paise. Prevents negative totals & expired/duplicate codes. |

---

## 3. Customer Auth & Account Portal Endpoints

| Method | Path | Frontend Contract | Auth | Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | `services/accountAuthService.js` | Public | Argon2id password hash, uniqueness check on email/mobile, promotional consent default `false`. Triggers OTP verification job. |
| `POST` | `/api/v1/auth/login` | `services/accountAuthService.js` | Public | Email or mobile + password. Sets `neha_cust_sid`. Rate-limited (5 fails / 15 min). |
| `POST` | `/api/v1/auth/otp/request` | `RecoveryFlowClient.js` | Public | Generates CSPRNG 6-digit OTP stored hashed w/ TTL & max attempts. |
| `POST` | `/api/v1/auth/otp/verify` | `RecoveryFlowClient.js` | Public | Verifies OTP hash, marks mobile/email verified, issues session or reset token. |
| `POST` | `/api/v1/auth/forgot-password` | `RecoveryFlowClient.js` | Public | Generic `200` response (no email enumeration). |
| `POST` | `/api/v1/auth/reset-password` | `RecoveryFlowClient.js` | Public | Single-use hashed token, invalidates old sessions. |
| `POST` | `/api/v1/auth/logout` | `AccountShell.js` | Customer | Deletes session row + clears cookie. |
| `GET` | `/api/v1/account/me` | `AccountDashboardClient.js` | Customer | Profile + verified flags + dashboard counts scoped by `session.customer_id`. |
| `PATCH` | `/api/v1/account/me` | `ProfileClient.js` | Customer | Editable name, language. Changing email/mobile resets verification flag. |
| `GET/POST/PATCH/DELETE` | `/api/v1/account/addresses[/:id]` | `AccountAddressesClient.js` | Customer | Ownership check `WHERE customer_id = ?`. Supports default delivery/billing flags. |
| `GET/POST/DELETE` | `/api/v1/account/wishlist[/:productId]` | `StoreProvider.js` | Customer | Unique `(customer_id, product_id)`. |
| `GET/POST/PATCH/DELETE` | `/api/v1/account/pc-builds[/:id]` | `lib/pcBuildStorage.js` | Customer | Persists slot selections + server-revalidated compatibility snapshot. |
| `GET/POST/DELETE` | `/api/v1/account/recently-viewed` | `StoreProvider.js` | Customer | Deduplicated, capped list. |
| `GET` | `/api/v1/account/orders` | `AccountOrdersClient.js` | Customer | Own orders only (`WHERE customer_id = ?`). |
| `GET` | `/api/v1/account/orders/:ref` | `AccountOrderDetailClient.js` | Customer | Strict ownership check — returns `404` on cross-account access. |
| `POST` | `/api/v1/account/orders/:ref/cancel` | `lib/orderWorkflow.js` | Customer | Validates allowed transition state machine. |
| `GET/POST` | `/api/v1/account/returns` | `AccountReturnsClient.js` | Customer | Creates return/replacement request against owned order line. |
| `GET` | `/api/v1/account/refunds` | `AccountRefundsClient.js` | Customer | Read-only refund statuses tied to customer's orders. |
| `GET/PATCH/DELETE` | `/api/v1/account/notifications` | `AccountNotificationsClient.js` | Customer | Read/unread toggle, mark all read. |
| `GET/PATCH` | `/api/v1/account/preferences` | `AccountPreferencesClient.js` | Customer | Promo opt-in default `false`. |
| `GET/POST` | `/api/v1/account/support` | `AccountSupportClient.js` | Customer | Support tickets owned by customer. |
| `GET` | `/api/v1/account/business-enquiries` | `AccountBusinessEnquiriesClient.js` | Customer | Own B2B enquiries. |
| `GET` | `/api/v1/account/documents/:ref` | `AccountDocumentsClient.js` | Customer | Authorized printable summary / invoice once backend-issued. |

---

## 4. Cart, PC Builder, Checkout & Orders

| Method | Path | Engine | Auth | Transaction / Integrity |
| --- | --- | --- | --- | --- |
| `GET/PUT` | `/api/v1/cart` | `lib/cartMath.js` | Guest/Cust | Server stores items keyed by `variant_id` or `build_hash`. Recomputes live catalogue prices. |
| `POST` | `/api/v1/pc-builder/validate` | `lib/pcCompatibilityEngine.js` | Public | Re-runs all 16 compatibility rules + power estimate server-side. Rejects test fixtures. |
| `POST` | `/api/v1/pc-builder/quote` | `PcBuilderClient.js` | Guest/Cust | Creates quotation (`QT-...`) awaiting admin review. |
| `POST` | `/api/v1/checkout/calculate` | `lib/orderCalculationEngine.js` | Guest/Cust | Single authoritative calculation: subtotal, variant price, builds, discounts, tax mode, delivery (`null` if unconfigured), install. |
| `POST` | `/api/v1/orders` | `lib/orderWorkflow.js` | Guest/Cust | **DB Transaction + `Idempotency-Key`**: revalidate active products & prices, revalidate PC compatibility, reserve stock (`reserve` ledger rows with `SELECT ... FOR UPDATE`), snapshot prices, create order + order_items + payment_intent (no raw card/UPI creds stored). |
| `POST` | `/api/v1/orders/track` | `TrackOrderClient.js` | Public | Requires `reference` + matching mobile/email verification in production (never reference alone!). |
| `POST` | `/api/v1/payments/webhook/:provider` | `services/paymentService.js` | HMAC sig | Verify webhook signature, idempotent by `provider_event_id`, update `payments` + post journal entry inside transaction. |

---

## 5. Admin ERP Endpoints (`/api/v1/admin/*`)

All endpoints enforce `neha_adm_sid` + module/action permission from `ROLE_PERMISSIONS` (`view`, `create`, `edit`, `approve`, `archive`, `export`, `print`, `manageSettings`) and field-level masking for `SENSITIVE_ACCESS` (`canViewCostAndMargins`, `canViewFinancialReports`, `canApproveRefunds`, `canViewFullCustomerPII`, `canManageRoles`).

| Domain | Endpoints | Permission Module | Key Transaction / Rule |
| --- | --- | --- | --- |
| **Auth** | `POST /login`, `POST /logout`, `GET /me`, `POST /forgot-password` | Public / Auth | Separate session table `admin_sessions`, Argon2id, mandatory MFA recommended for `super-admin`/`accountant`. |
| **Products** | `GET/POST /products`, `GET/PATCH /products/:id`, `POST /products/:id/archive`, `POST /products/import`, `GET /products/export` | `products` | Unique `sku`, `slug`, `barcode`. Referenced products **archived**, never hard-deleted. Bulk import runs inside a single transaction (all-or-nothing rollback on error). CSV export neutralizes CWE-1236 formulas. |
| **Categories & Brands** | `CRUD /categories`, `CRUD /subcategories`, `CRUD /brands`, `CRUD /attributes`, `CRUD /specifications` | `products` | Prevent cycles & duplicate slugs. |
| **Pricing** | `GET /pricing`, `PATCH /pricing/:variantId`, `POST /pricing/:variantId/approve` | `pricing` | Strips `purchase_price_paise` & margin fields unless `canViewCostAndMargins`. Below-cost requires `approve`. |
| **Inventory** | `GET /inventory/stock`, `GET /inventory/movements`, `POST /inventory/adjustments`, `POST /inventory/transfers`, `CRUD /inventory/serials`, `POST /inventory/stock-counts` | `inventory` | **Append-only** `stock_movements`. Derived stock checked with `FOR UPDATE` lock to prevent negative available stock. Balanced transfer (`transfer_out` + `transfer_in`). |
| **Locations & Suppliers** | `CRUD /locations`, `CRUD /warehouses`, `CRUD /suppliers` | `inventory` / `purchases` | Soft archive only if referenced. |
| **Purchases** | `CRUD /purchase-orders`, `POST /goods-receipts/:id/approve`, `POST /purchase-returns` | `purchases` | Only **approved GRN** posts `purchase_receipt` movement + Debit `1200 Inventory` / Credit `2100 AP` (idempotent via `grn_id`). |
| **Sales & POS** | `GET/POST /sales`, `GET /sales/:id`, `POST /sales/:id/void` | `sales` | Single stock ledger (shared with online orders). Atomic: sale movement + revenue/GST/COGS/Inventory journals + payment allocations. |
| **Orders & Fulfilment** | `GET /orders`, `GET /orders/:ref`, `POST /orders/:ref/status`, `POST /orders/:ref/cancel` | `orders` | Strict transition matrix (`lib/orderWorkflow.js`). Rejects invalid jumps. |
| **Returns & Refunds** | `GET/POST /returns`, `POST /returns/:id/approve`, `POST /refunds/:id/approve` | `returns` + `canApproveRefunds` | Double-refund guard (`UNIQUE(order_line_id, refund_type)` + sum check). Reversal journals posted atomically. |
| **Customers & B2B** | `GET /customers`, `GET /customers/:id`, `GET/PATCH /b2b-enquiries`, `CRUD /quotations` | `customers` / `b2b` | PII masked unless `canViewFullCustomerPII`. |
| **PC Builder Admin** | `GET/PATCH /pc-builder/slots`, `CRUD /pc-builder/presets`, `GET /pc-builder/quotations` | `pcBuilder` | Test fixtures strictly excluded from commercial queries. |
| **Website CMS & Growth** | `CRUD /website/banners`, `PATCH /website/navigation`, `CRUD /offers`, `CRUD /coupons`, `CRUD /campaigns`, `CRUD /media` | `website` | Signed upload URLs (S3/R2), MIME/size validation, no executable SVG uploads allowed raw. |
| **Finance & Tax** | `GET /finance/accounts`, `GET/POST /finance/journals`, `POST /finance/journals/:id/reverse`, `GET /finance/trial-balance`, `GET /finance/profit-loss`, `GET /finance/balance-sheet`, `GET /finance/cash-flow`, `CRUD /expenses`, `CRUD /hsn-codes` | `finance` + `canViewFinancialReports` | Enforce `sum(debits) === sum(credits)` in DB + API. Posted journals are immutable — corrections only via `reverse`. |
| **Reports & Docs** | `GET /reports/:type`, `GET /documents/:type/:ref` | `reports` | Export CSV/XLSX sanitized against formula injection. PDF rendered server-side or via `@media print`. |
| **Support & Settings** | `CRUD /support/tickets`, `CRUD /staff`, `GET/PATCH /roles`, `GET/PATCH /settings`, `GET /audit-logs` | `support` / `staff` / `settings` / `audit` | Only `super-admin` (`canManageRoles`) can alter role permissions. `audit_logs` is append-only (no DELETE/UPDATE API). |
