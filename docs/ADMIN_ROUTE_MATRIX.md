# Neha Enterprises — Admin Route Matrix (Phase 1F)

Total new `/admin/*` route files generated: **138** (across `app/admin/**/page.js`).

| Domain | Routes Included |
|---|---|
| **Auth & Profile (5)** | `/admin`, `/admin/login`, `/admin/forgot-password`, `/admin/profile`, `/admin/security` |
| **Products & Catalogue (12)** | `/admin/products`, `/new`, `/[id]`, `/[id]/edit`, `/drafts`, `/archived`, `/import-export`, `/categories`, `/subcategories`, `/brands`, `/attributes`, `/specifications` |
| **Pricing & Media (2)** | `/admin/pricing`, `/admin/media` |
| **Inventory & Locations (11)** | `/admin/inventory`, `/stock`, `/movements`, `/adjustments`, `/transfers`, `/low-stock`, `/serial-numbers`, `/stock-count`, `/locations`, `/warehouses`, `/stock-transfers` |
| **Suppliers & Purchases (9)** | `/admin/suppliers`, `/new`, `/[id]`, `/purchases`, `/new`, `/[id]`, `/purchase-orders`, `/goods-receipts`, `/purchase-returns` |
| **Sales & POS (4)** | `/admin/sales`, `/new`, `/[id]`, `/pos` |
| **Orders, Delivery & Returns (15)** | `/admin/orders`, `/[reference]`, `/pending`, `/processing`, `/shipped`, `/completed`, `/cancelled`, `/delivery`, `/delivery-zones`, `/shipping-methods`, `/installations`, `/returns`, `/replacements`, `/refunds`, `/warranty-claims` |
| **Customers & PC Lab & B2B (12)** | `/admin/customers`, `/[id]`, `/customer-groups`, `/pc-builder`, `/components`, `/compatibility`, `/presets`, `/quotations`, `/business-enquiries`, `/quotations`, `/new`, `/[id]` |
| **CMS, Ads, Offers & Support (20)** | `/admin/website/*` (7), `/advertisements/*` (3), `/offers`, `/coupons`, `/campaigns`, `/support/*` (4), `/notifications/*` (3) |
| **Finance, Expenses & GST (17)** | `/admin/finance/*` (11), `/expenses/*` (3), `/tax-settings`, `/hsn-codes`, `/invoice-settings` |
| **Reports, Docs, Staff, Settings & Audit (31)** | `/admin/reports/*` (13), `/documents`, `/staff/*` (3), `/roles`, `/permissions`, `/settings/*` (11), `/audit-logs` |

## Cumulative Application Total
- Phase 1A–1E routes: **117**
- Phase 1F `/admin/*` routes: **138**
- **Total application routes**: **255** (+ `/_not-found` → **`245 / 245` static/SSG + `12` dynamic routes emitted by `npm run build`**)
