# Neha Enterprises — Order Calculation Rules

Implemented in integer **paise** precision inside [lib/money.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/money.js) and [lib/orderCalculationEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/orderCalculationEngine.js).

## Supported Line & Summary Components

- `productSubtotalPaise` — Sum of non-build line items (`toPaise(price) × quantity`)
- `buildTotalPaise` — Sum of custom PC build bundles (`isBuildBundle: true`)
- `productDiscountPaise` — Calculated only when `mrp > price`
- `couponDiscountPaise` — Clamped to `[0, merchandiseSubtotalPaise]` (never negative totals)
- `deliveryChargePaise` — `null` renders **"Pending confirmation"** (never silent `₹0`)
- `installationChargePaise` — `null` renders **"Pending confirmation"**
- `taxConfig` — Supports **configurable** `mode: "inclusive"` (extracts embedded tax without double taxing) or `mode: "exclusive"` (adds tax once). When `null`, `taxPaise` stays `null` and **no arbitrary GST percentage is applied**.
- `grandTotalPaise` — `netMerchandisePaise + addedTaxPaise + knownDeliveryPaise + knownInstallPaise`
