# Neha Enterprises — Phase 1D Functional Audit

- **Unit Tests**: `node --test tests/phase1c.test.mjs tests/phase1d.test.mjs` → **19 / 19 PASS** (`136ms`, `0` failures)
- **Playwright E2E Journeys**: `verify_phase1d.py` (headless Chrome on `localhost:3014`) → **19 / 19 PASS**
- **Console / Page / Failed HTTP Errors**: **0 / 0 / 0**

## All 19 Playwright Journey Results

| Journey Check | Result |
|---|---|
| `cart_has_initial_items` | **PASS** |
| `cart_saved_for_later` | **PASS** |
| `cart_restored_from_later` | **PASS** |
| `cart_undo_banner_visible` | **PASS** |
| `cart_undo_restored` | **PASS** |
| `cart_partial_checkout_label` | **PASS** |
| `chk_step1_blocks_empty` | **PASS** |
| `chk_payment_no_card_inputs` | **PASS** |
| `chk_requires_terms` | **PASS** |
| `demo_order_created` (`DEMO-NEHA-...`) | **PASS** |
| `order_success_disclaimer` | **PASS** |
| `unselected_cart_item_preserved` | **PASS** |
| `track_order_found` | **PASS** |
| `track_return_eligible_on_delivered` | **PASS** |
| `cancel_return_request_recorded` | **PASS** |
| `buy_now_mode_active` | **PASS** |
| `buy_now_did_not_alter_cart` | **PASS** |
| `invalid_order_ref_handled` | **PASS** |
| `pc_fixture_add_blocked` | **PASS** |

## Not Directly Tested

- Physical A4 printer spooler output (CSS `@media print` configured; verified visually on screen only).
- Manual NVDA / VoiceOver screen-reader testing.
- Built-in AUIT webview (timed out earlier; local headless Chrome via Playwright was used).
