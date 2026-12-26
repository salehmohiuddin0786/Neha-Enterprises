# Neha Enterprises — Promotion Engine (Phase 1D)

Implemented in [lib/promotionEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/promotionEngine.js) using integer paise math.

## Supported Rule Types

- `percentage` discount (with optional `maxDiscount` cap)
- `fixed` amount discount
- `free_delivery` promotion flag
- `minPurchase` eligible subtotal threshold
- `categorySlugs` and `productIds` scoping
- `startsAt` / `expiresAt` validity window checks
- `maxUses` usage limit enforcement
- Duplicate coupon prevention (`appliedCodes`)
- Negative-total clamping (`discountPaise ≤ eligibleSubtotalPaise`)

## Important Policy

No fictional active coupons are advertised on the storefront. Verification uses isolated test fixtures in [data/promotionFixtures.js](file:///g:/Usama/Usama/Neha%20enterpises/data/promotionFixtures.js) (`isTestFixture: true`).
