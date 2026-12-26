# Neha Enterprises — Checkout Architecture (Phase 1D)

## Dual Mode, Single Engine

Both **Cart Checkout** (`/checkout`) and **Buy Now Checkout** (`/checkout?mode=buy-now`) reuse [CheckoutPreviewClient.js](file:///g:/Usama/Usama/Neha%20enterpises/components/checkout/CheckoutPreviewClient.js), [lib/orderCalculationEngine.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/orderCalculationEngine.js), and [lib/checkoutValidation.js](file:///g:/Usama/Usama/Neha%20enterpises/lib/checkoutValidation.js):

- **Cart Checkout**: Checks out `selectedCartItems` only (`item.selected !== false`). Unselected cart items remain untouched in `cartItems`.
- **Buy Now**: Creates an isolated `buyNowSession` preserving variant and quantity without altering unrelated cart items.

## 5-Step Validated Flow + Confirmation

1. **Customer Information** — Guest checkout (Indian 10-digit mobile `^[6-9]\d{9}$`, email, optional alternate mobile). Architecture ready for Phase 1E authenticated customer profile prefill.
2. **Delivery & Billing Address** — Full Indian address schema, Add/Edit/Delete/Select address, Home/Office/Other, same-as-delivery or separate billing address. **Kept in session memory only** (never persisted to `localStorage` by default).
3. **Delivery Method & Installation** — Configurable enabled methods (`standard`, `express`, `store-pickup`, `scheduled`, `large-appliance`) with category restrictions and optional installation choice (`required`, `not-required`, `pending`). Zero invented charges, dates, PINs, or store locations.
4. **Payment Method Preview** — 7 preview-only payment cards (`upi`, `credit-card`, `debit-card`, `net-banking`, `cod`, `emi`, `store-payment`). Zero sensitive inputs collected.
5. **Final Review** — Complete editable summary, terms acknowledgement, PC compatibility re-gate, missing-price block, and idempotent `DEMO-NEHA-` order creation.
6. **Confirmation** — Redirects to `/order-success/[reference]` with prominent demonstration notice and printable A4 summary.
