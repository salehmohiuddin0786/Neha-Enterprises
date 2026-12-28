# Neha Enterprises — Cart & Checkout Architecture (Phase 2D)

Implemented in [commerceController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/commerceController.js) and [orderEngineService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/orderEngineService.js), wrapped on the frontend by [backendCommerceService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/backendCommerceService.js).

## Server-Authoritative Pricing Guarantee
- `cart_items` stores **only** `product_id`, `variant_id`, `pc_build_id`, and `quantity` — never unit prices, discounts, tax rates, or totals.
- On every `GET /api/v1/cart` and `POST /api/v1/checkout`, prices are resolved exclusively from `product_prices` in MySQL using integer paise.
- Verified in `backend/tests/phase2d.test.js`: client-supplied tampered prices are completely ignored.

## Endpoints
- `GET /api/v1/cart` (optional customer auth) — Computes server-authoritative subtotal, coupon discount, GST, and delivery quote.
- `POST /api/v1/cart/items` — Adds/increments product lines. Does **not** reserve stock permanently.
- `POST /api/v1/cart/coupon` — Validates active, date-windowed, usage-limited, min-purchase coupon rules via `evaluateCoupon`.
- `POST /api/v1/cart/merge` (`requireCustomerAuth`) — Safely merges guest cart into authenticated customer cart.
- `POST /api/v1/checkout` — Idempotent checkout: re-validates pricing, coupon, PIN-code zone, reserves stock atomically via Phase 2C `postStockMovement`, creates immutable `order_items` snapshots, creates a `pending` payment record, emits `accounting_event_outbox` entry, and queues notification.

## Deferred to Phase 2E / Owner Configuration
- Live payment gateway redirect/capture (remains disabled; webhook HMAC contract ready).
- Automated reservation expiry background worker (`cron` / queue) — manual release on cancellation is live.
