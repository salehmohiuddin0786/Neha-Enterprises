# Neha Enterprises — Cart, Checkout & Order Final Audit (Phase 1G)

**Routes**: `/cart`, `/checkout`, `/order-success/[reference]`, `/track-order`  
**Shared Engines**: `lib/cartMath.js`, `lib/money.js`, `lib/orderCalculationEngine.js`, `lib/promotionEngine.js`, `lib/checkoutValidation.js`, `lib/orderWorkflow.js`, `services/deliveryService.js`, `services/paymentService.js`

---

## 1. Verified Capabilities
- **Cart & Drawer Synchronisation**: Single `StoreProvider` state — item selection, select all/deselect, partial checkout (unselected items remain in cart), quantity +/-, variant isolation, remove + undo removal, move to wishlist, save for later & restore.
- **Custom PC Build Grouping**: Builds enter cart as grouped bundle lines with config snapshot, estimated price, compatibility badge, and block on incomplete or confirmed incompatible builds. Test fixtures are strictly barred from entering the commercial cart.
- **Buy Now Isolation**: `/checkout?mode=buy-now` preserves variant & quantity for that item only without touching existing cart contents.
- **Multi-Step Checkout (5 Steps + Demo Confirmation)**:
  1. Customer information (Indian mobile + email validation, guest & demo account support)
  2. Delivery address + billing same/separate toggle (in-memory only by default — real PII not persisted to `localStorage`)
  3. Delivery method & optional installation selection (`null` charges shown as *Pending confirmation*, never silent `₹0`)
  4. Payment method preview (`UPI`, `Credit Card`, `Debit Card`, `Net Banking`, `COD`, `EMI`, `Store Payment`) — **zero card numbers, CVV, UPI PIN, OTP, or bank credentials collected**
  5. Final order review + terms acknowledgement + double-click idempotency guard creating `DEMO-NEHA-*` reference
- **Order Tracking & Returns Preview**: `/track-order` supports all 12 workflow statuses with strict transition guards; no orders auto-advance to shipped/delivered; cancellation/return/replacement forms remain honest frontend previews.

## 2. Calculation Guarantees (Verified via `tests/phase1d.test.mjs`)
- Integer-paise precision (`toPaise`, `fromPaise`, `percentOfPaise`).
- Coupon engine rejects expired, ineligible, duplicate, and negative-total scenarios using isolated `data/promotionFixtures.js`.
- Tax mode supports `inclusive`, `exclusive`, or `unconfigured` (no arbitrary GST % hardcoded).

## 3. Classification & Backend Dependencies
- **Classification**: **B** (Complete demonstration purchase journey using local state & synthetic demo references).
- **Phase 2 Required**: Server-side order creation with stock reservation, real payment gateway + HMAC webhooks, CA-approved tax rates, real delivery zones, and authenticated order-tracking lookup (`reference + OTP/email/mobile`).
