# Neha Enterprises — Pricing & Price History (Phase 2B)

- **Engine**: `backend/src/services/pricingCalcService.js` mirrors verified frontend `lib/pricingEngine.js` using integer **paise** (`BIGINT`).
- **Formulas Preserved**:
  - `Discount Amount = MRP - Effective Sell` (clamped `>= 0`)
  - `Discount % = ((MRP - Effective Sell) / MRP) × 100`
  - `Gross Margin % = ((Effective Sell - Cost) / Effective Sell) × 100`
  - `Markup % = ((Effective Sell - Cost) / Cost) × 100` *(strictly distinct from Margin!)*
- **Validation**: Non-negative paise, `sellingPrice <= MRP`, `promoPrice <= sellingPrice`, below-cost or below-minimum flags `approvalStatus: 'pending_approval'`.
- **Append-Only History**: Every selling-price or cost-price mutation inserts into `product_price_history` and writes an `audit_logs` record inside the same DB transaction.
- **RBAC Masking**: `purchaseCostPaise`, `minApprovedPricePaise`, `grossProfitPaise`, `grossMarginPercent`, `markupPercent`, and `purchase_cost` history rows are stripped from API responses & exports unless actor holds `canViewCostAndMargins`.
