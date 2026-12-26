/**
 * Reusable promotion & coupon calculation engine (integer paise arithmetic).
 *
 * Strictly does NOT advertise fictional active coupons.
 * Prevents negative totals, expired coupons, unmet minimums, category/product
 * mismatches, usage exhaustion and duplicate discount application.
 */

import { toPaise, percentOfPaise } from "./money.js";

export function evaluateCoupon({
  coupon = null,
  items = [],
  appliedCodes = [],
  now = new Date(),
  usageCountByCode = {},
} = {}) {
  if (!coupon || typeof coupon !== "object") {
    return { valid: false, reason: "No coupon configuration found.", discountPaise: 0, freeDelivery: false };
  }

  const code = String(coupon.code || "").trim().toUpperCase();
  if (!code) {
    return { valid: false, reason: "Coupon code is empty.", discountPaise: 0, freeDelivery: false };
  }

  if (appliedCodes.map((c) => String(c).toUpperCase()).includes(code)) {
    return { valid: false, reason: `Coupon ${code} is already applied.`, discountPaise: 0, freeDelivery: false };
  }

  // Validity window check
  const currentMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (coupon.startsAt && currentMs < new Date(coupon.startsAt).getTime()) {
    return { valid: false, reason: `Coupon ${code} is not active yet.`, discountPaise: 0, freeDelivery: false };
  }
  if (coupon.expiresAt && currentMs > new Date(coupon.expiresAt).getTime()) {
    return { valid: false, reason: `Coupon ${code} has expired.`, discountPaise: 0, freeDelivery: false };
  }

  // Usage limit check
  if (Number.isFinite(coupon.maxUses)) {
    const used = Number(usageCountByCode[code] || 0);
    if (used >= coupon.maxUses) {
      return { valid: false, reason: `Coupon ${code} usage limit reached.`, discountPaise: 0, freeDelivery: false };
    }
  }

  // Determine eligible items based on scope
  const eligibleItems = items.filter((item) => {
    if (Array.isArray(coupon.productIds) && coupon.productIds.length > 0) {
      const pid = item.productId || item.slug || item.id;
      if (!coupon.productIds.includes(pid)) return false;
    }
    if (Array.isArray(coupon.categorySlugs) && coupon.categorySlugs.length > 0) {
      if (!coupon.categorySlugs.includes(item.categorySlug)) return false;
    }
    return true;
  });

  if (eligibleItems.length === 0) {
    return {
      valid: false,
      reason: `Coupon ${code} does not apply to the selected items.`,
      discountPaise: 0,
      freeDelivery: false,
    };
  }

  const eligibleSubtotalPaise = eligibleItems.reduce(
    (sum, item) => sum + Math.max(0, toPaise(item.price)) * Math.max(0, Number(item.quantity) || 0),
    0
  );

  const minPurchasePaise = toPaise(coupon.minPurchase || 0);
  if (minPurchasePaise > 0 && eligibleSubtotalPaise < minPurchasePaise) {
    return {
      valid: false,
      reason: `Minimum eligible purchase of ₹${Number(coupon.minPurchase).toLocaleString("en-IN")} required.`,
      discountPaise: 0,
      freeDelivery: false,
    };
  }

  if (coupon.type === "free_delivery") {
    return {
      valid: true,
      code,
      label: coupon.label || `${code} (Free Delivery Flag)`,
      discountPaise: 0,
      freeDelivery: true,
      reason: null,
    };
  }

  let discountPaise = 0;
  if (coupon.type === "percentage") {
    discountPaise = percentOfPaise(eligibleSubtotalPaise, coupon.value);
    if (Number.isFinite(coupon.maxDiscount) && coupon.maxDiscount > 0) {
      discountPaise = Math.min(discountPaise, toPaise(coupon.maxDiscount));
    }
  } else if (coupon.type === "fixed") {
    discountPaise = toPaise(coupon.value);
  } else {
    return { valid: false, reason: "Unsupported coupon type.", discountPaise: 0, freeDelivery: false };
  }

  // Never allow discount to exceed eligible subtotal (prevents negative totals)
  discountPaise = Math.max(0, Math.min(discountPaise, eligibleSubtotalPaise));

  return {
    valid: true,
    code,
    label: coupon.label || code,
    discountPaise,
    freeDelivery: Boolean(coupon.freeDelivery),
    reason: null,
  };
}
