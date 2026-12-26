/**
 * Single shared cart calculation & mutation engine used across StoreProvider,
 * CartDrawer, /cart, /checkout and /order-success/[reference].
 */

import { parseINRPrice } from "./format.js";
import { calculateOrderBreakdown } from "./orderCalculationEngine.js";

export function buildCartItemKey(productId, variantLabel = null) {
  const base = String(productId || "").trim();
  const variant = variantLabel ? String(variantLabel).trim() : "";
  return variant ? `${base}::${variant.toLowerCase()}` : base;
}

export function calculateLineSubtotal(item) {
  const price = parseINRPrice(item?.price);
  const qty = Math.max(0, Number(item?.quantity) || 0);
  return price * qty;
}

export function getSelectedCartItems(items = []) {
  return (Array.isArray(items) ? items : []).filter((it) => it.selected !== false);
}

export function rejectFixtureItems(items = []) {
  return (Array.isArray(items) ? items : []).filter(
    (it) => !it?.isTestFixture && !it?.buildMeta?.fixtureMode
  );
}

export function calculateCartSummary(items = [], opts = {}) {
  const breakdown = calculateOrderBreakdown({ items, ...opts });
  return {
    ...breakdown,
    taxAmount: breakdown.taxPaise !== null ? breakdown.taxPaise / 100 : null,
    shippingAmount:
      breakdown.deliveryChargePaise !== null ? breakdown.deliveryChargePaise / 100 : null,
    discountAmount:
      breakdown.couponDiscountPaise > 0 ? breakdown.couponDiscountPaise / 100 : null,
  };
}

export function upsertCartItem(items = [], incoming = {}, qty = 1) {
  // Never allow technical test fixtures into the commercial cart
  if (incoming?.isTestFixture || incoming?.buildMeta?.fixtureMode) {
    return items;
  }

  const safeQty = Math.max(1, Number(qty) || 1);
  const productId =
    incoming.productId || incoming.id || incoming.slug || incoming.name || incoming.title;
  const variantLabel = incoming.variantLabel || null;
  const key = incoming.cartKey || buildCartItemKey(productId, variantLabel);
  const priceNum = parseINRPrice(incoming.price ?? incoming.priceLabel);
  const name = incoming.name || incoming.title || "Demo Product";

  const existing = items.find((p) => (p.cartKey || p.id) === key);
  if (existing) {
    // Prevent accidental duplicate addition of identical custom PC builds
    if (incoming.isBuildBundle) {
      return items;
    }
    return items.map((p) =>
      (p.cartKey || p.id) === key
        ? { ...p, quantity: (Number(p.quantity) || 0) + safeQty }
        : p
    );
  }

  return [
    ...items,
    {
      id: key,
      cartKey: key,
      productId,
      slug: incoming.slug || productId,
      name,
      variantLabel,
      condition: incoming.condition || null,
      categorySlug: incoming.categorySlug || null,
      subcategorySlug: incoming.subcategorySlug || null,
      price: priceNum,
      mrp: incoming.mrp ?? null,
      priceLabel: incoming.priceLabel || `₹${priceNum.toLocaleString("en-IN")}*`,
      quantity: safeQty,
      selected: incoming.selected !== false,
      image: incoming.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
      isBuildBundle: Boolean(incoming.isBuildBundle),
      buildMeta: incoming.buildMeta || null,
    },
  ];
}
