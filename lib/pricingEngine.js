/**
 * Pure integer-paise pricing, margin, markup & variant uniqueness engine.
 * Keeps gross MARGIN (%) strictly distinct from MARKUP (%).
 */

import { toPaise } from "./money.js";

export function calculatePricingMetrics({
  purchasePrice = 0,
  mrp = null,
  sellingPrice = 0,
  minApprovedPrice = null,
} = {}) {
  const costPaise = toPaise(purchasePrice);
  const sellPaise = toPaise(sellingPrice);
  const mrpPaise = mrp !== null && mrp !== undefined && mrp !== "" ? toPaise(mrp) : null;
  const minPaise =
    minApprovedPrice !== null && minApprovedPrice !== undefined && minApprovedPrice !== ""
      ? toPaise(minApprovedPrice)
      : null;

  const errors = [];
  if (costPaise < 0) errors.push("Purchase price cannot be negative.");
  if (sellPaise < 0) errors.push("Selling price cannot be negative.");
  if (mrpPaise !== null && mrpPaise < 0) errors.push("MRP cannot be negative.");
  if (mrpPaise !== null && sellPaise > mrpPaise) {
    errors.push("Selling price cannot exceed MRP.");
  }

  const grossProfitPaise = sellPaise - costPaise;
  const discountPercent =
    mrpPaise !== null && mrpPaise > 0 && sellPaise < mrpPaise
      ? Math.round(((mrpPaise - sellPaise) / mrpPaise) * 10000) / 100
      : 0;
  // Gross Margin % = Profit / Selling Price
  const grossMarginPercent =
    sellPaise > 0 ? Math.round((grossProfitPaise / sellPaise) * 10000) / 100 : 0;
  // Markup % = Profit / Cost Price
  const markupPercent =
    costPaise > 0 ? Math.round((grossProfitPaise / costPaise) * 10000) / 100 : 0;

  const isBelowCost = costPaise > 0 && sellPaise < costPaise;
  const isBelowMinApproved = minPaise !== null && sellPaise < minPaise;

  return {
    valid: errors.length === 0,
    errors,
    costPaise,
    sellPaise,
    mrpPaise,
    grossProfitPaise,
    discountPercent,
    grossMarginPercent,
    markupPercent,
    isBelowCost,
    isBelowMinApproved,
    requiresApproval: isBelowCost || isBelowMinApproved,
  };
}

export function buildVariantComboKey(attributes = {}) {
  return Object.entries(attributes || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k.toLowerCase()}=${String(v).trim().toLowerCase()}`)
    .join("|");
}

export function hasDuplicateVariantCombo(existingVariants = [], candidateAttrs = {}) {
  const target = buildVariantComboKey(candidateAttrs);
  if (!target) return false;
  return existingVariants.some((v) => buildVariantComboKey(v.attributes || v) === target);
}
