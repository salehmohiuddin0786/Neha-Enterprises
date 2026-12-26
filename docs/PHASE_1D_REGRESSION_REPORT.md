# Neha Enterprises — Phase 1D Regression Report

## Automated Unit Tests

- `tests/phase1c.test.mjs`: **12 / 12 PASS** (PC compatibility, power, budget, compare, saved builds, storage)
- `tests/phase1d.test.mjs`: **7 / 7 PASS** (integer paise math, cart selection, fixture block, promotions, tax-inclusive/exclusive, checkout validators, order workflow, status transitions, corruption recovery)
- **Total unit tests**: **19 / 19 PASS** (`0` failed, `136ms`)

## Browser Regression Checks

- `/`, `/products/nebula-x1-pro-5g`, `/build-pc`, `/compare`, `/wishlist` all passed **7/7 breakpoints** with incremental lazy-image scroll and **0** console/page/HTTP errors.
- Header `Order Tracking` link & footer `Track Demo Order` route cleanly to `/track-order`.
- Existing PDP Buy Now now opens isolated `/checkout?mode=buy-now` without modifying unrelated cart items.
- Existing PC Builder fixture toggle continues blocking commercial cart additions.
