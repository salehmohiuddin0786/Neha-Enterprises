/**
 * Single Shared Order Calculation Engine (integer paise precision).
 *
 * Supports:
 * - Product subtotal, variant pricing, quantity, custom PC build total
 * - Product discount & coupon discount (preventing negative totals)
 * - Delivery & installation charges (`null` = pending confirmation, never silent ₹0)
 * - Configurable tax-inclusive vs tax-exclusive mode (NO arbitrary GST % hardcoded)
 * - Prevents double taxation
 */

import { toPaise, fromPaise, percentOfPaise } from "./money.js";

export function calculateOrderBreakdown({
  items = [],
  couponDiscountPaise = 0,
  deliveryChargePaise = null, // null = pending confirmation
  installationChargePaise = null, // null = pending confirmation
  taxConfig = null, // { mode: 'inclusive' | 'exclusive', ratePercent: number } | null
} = {}) {
  const list = Array.isArray(items) ? items : [];

  let itemCount = 0;
  let productSubtotalPaise = 0;
  let buildTotalPaise = 0;
  let productDiscountPaise = 0;
  let hasMissingPrice = false;

  for (const item of list) {
    const qty = Math.max(0, Number(item?.quantity) || 0);
    const unitPriceNum = Number(item?.price);
    if (!Number.isFinite(unitPriceNum) || unitPriceNum < 0) {
      hasMissingPrice = true;
      continue;
    }
    const unitPaise = toPaise(unitPriceNum);
    const linePaise = unitPaise * qty;
    itemCount += qty;

    if (item.isBuildBundle) {
      buildTotalPaise += linePaise;
    } else {
      productSubtotalPaise += linePaise;
    }

    if (Number.isFinite(Number(item?.mrp)) && Number(item.mrp) > unitPriceNum) {
      productDiscountPaise += (toPaise(item.mrp) - unitPaise) * qty;
    }
  }

  const merchandiseSubtotalPaise = productSubtotalPaise + buildTotalPaise;
  const safeCouponPaise = Math.max(
    0,
    Math.min(Math.round(Number(couponDiscountPaise) || 0), merchandiseSubtotalPaise)
  );
  const netMerchandisePaise = Math.max(0, merchandiseSubtotalPaise - safeCouponPaise);

  // Tax calculation (NEVER applies arbitrary GST when taxConfig is null)
  let taxMode = "unconfigured";
  let taxPaise = null;
  let taxableBasePaise = netMerchandisePaise;
  let addedTaxPaise = 0;

  if (
    taxConfig &&
    Number.isFinite(Number(taxConfig.ratePercent)) &&
    Number(taxConfig.ratePercent) > 0
  ) {
    const rate = Number(taxConfig.ratePercent);
    if (taxConfig.mode === "inclusive") {
      taxMode = "inclusive";
      // Extract tax already inside price — NEVER add tax a second time
      taxableBasePaise = Math.round(netMerchandisePaise / (1 + rate / 100));
      taxPaise = netMerchandisePaise - taxableBasePaise;
      addedTaxPaise = 0;
    } else if (taxConfig.mode === "exclusive") {
      taxMode = "exclusive";
      taxableBasePaise = netMerchandisePaise;
      taxPaise = percentOfPaise(netMerchandisePaise, rate);
      addedTaxPaise = taxPaise;
    }
  }

  const pendingCharges = [];
  if (deliveryChargePaise === null) pendingCharges.push("Delivery charges");
  if (installationChargePaise === null) pendingCharges.push("Installation charges");
  if (taxPaise === null) pendingCharges.push("Applicable taxes");

  const knownDeliveryPaise =
    deliveryChargePaise !== null ? Math.max(0, Math.round(Number(deliveryChargePaise) || 0)) : 0;
  const knownInstallPaise =
    installationChargePaise !== null
      ? Math.max(0, Math.round(Number(installationChargePaise) || 0))
      : 0;

  const grandTotalPaise =
    netMerchandisePaise + addedTaxPaise + knownDeliveryPaise + knownInstallPaise;

  return {
    itemCount,
    lineCount: list.length,
    hasMissingPrice,
    productSubtotalPaise,
    buildTotalPaise,
    merchandiseSubtotalPaise,
    productDiscountPaise,
    couponDiscountPaise: safeCouponPaise,
    netMerchandisePaise,
    deliveryChargePaise,
    installationChargePaise,
    taxMode,
    taxableBasePaise,
    taxPaise,
    grandTotalPaise,
    pendingCharges,
    hasPendingCharges: pendingCharges.length > 0,
    // Rupee conveniences for backwards-compatible UI consumers
    subtotal: fromPaise(merchandiseSubtotalPaise),
    estimatedTotal: fromPaise(grandTotalPaise),
    chargesStatus:
      pendingCharges.length > 0
        ? `${pendingCharges.join(", ")} pending confirmation.`
        : "All configured charges included.",
  };
}
