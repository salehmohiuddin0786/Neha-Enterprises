/**
 * Exact backend mirror of verified frontend `lib/pricingEngine.js` (integer paise).
 * Keeps gross MARGIN (%) strictly distinct from MARKUP (%).
 */
function calculatePricingFromPaise({
  purchaseCostPaise = null,
  mrpPaise = null,
  sellingPricePaise = 0,
  promoPricePaise = null,
  minApprovedPricePaise = null,
} = {}) {
  const sell = Math.round(Number(sellingPricePaise));
  const cost = purchaseCostPaise !== null && purchaseCostPaise !== undefined ? Math.round(Number(purchaseCostPaise)) : null;
  const mrp = mrpPaise !== null && mrpPaise !== undefined ? Math.round(Number(mrpPaise)) : null;
  const promo = promoPricePaise !== null && promoPricePaise !== undefined ? Math.round(Number(promoPricePaise)) : null;
  const minApp = minApprovedPricePaise !== null && minApprovedPricePaise !== undefined ? Math.round(Number(minApprovedPricePaise)) : null;

  const errors = [];
  if (!Number.isSafeInteger(sell) || sell < 0) errors.push("Selling price must be a non-negative integer in paise.");
  if (cost !== null && (!Number.isSafeInteger(cost) || cost < 0)) errors.push("Purchase cost cannot be negative.");
  if (mrp !== null && (!Number.isSafeInteger(mrp) || mrp < 0)) errors.push("MRP cannot be negative.");
  if (mrp !== null && sell > mrp) errors.push("Selling price cannot exceed MRP.");
  if (promo !== null && (!Number.isSafeInteger(promo) || promo < 0 || promo > sell)) {
    errors.push("Promotional price must be non-negative and cannot exceed selling price.");
  }

  const effectiveSell = promo !== null ? promo : sell;
  const discountAmountPaise = mrp !== null && mrp > effectiveSell ? mrp - effectiveSell : 0;
  const discountPercent =
    mrp !== null && mrp > 0 && effectiveSell < mrp
      ? Math.round(((mrp - effectiveSell) / mrp) * 10000) / 100
      : 0;

  const grossProfitPaise = cost !== null ? effectiveSell - cost : null;
  const grossMarginPercent =
    cost !== null && effectiveSell > 0
      ? Math.round(((effectiveSell - cost) / effectiveSell) * 10000) / 100
      : null;
  const markupPercent =
    cost !== null && cost > 0
      ? Math.round(((effectiveSell - cost) / cost) * 10000) / 100
      : null;

  const isBelowCost = cost !== null && cost > 0 && effectiveSell < cost;
  const isBelowMinApproved = minApp !== null && effectiveSell < minApp;

  return {
    valid: errors.length === 0,
    errors,
    discountAmountPaise,
    discountPercent,
    grossProfitPaise,
    grossMarginPercent,
    markupPercent,
    isBelowCost,
    isBelowMinApproved,
    requiresApproval: isBelowCost || isBelowMinApproved,
  };
}

function buildVariantComboKey(attributes = {}) {
  return Object.entries(attributes || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k.toLowerCase()}=${String(v).trim().toLowerCase()}`)
    .join("|");
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function neutralizeCsvCell(val) {
  let s = String(val ?? "");
  // CWE-1236 spreadsheet formula injection defense
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toSafeCsv(headers = [], rows = []) {
  return [
    headers.map(neutralizeCsvCell).join(","),
    ...rows.map((r) => headers.map((h) => neutralizeCsvCell(r[h])).join(",")),
  ].join("\n");
}

function isSafeUrl(url) {
  if (!url) return true;
  const s = String(url).trim();
  if (s.startsWith("/")) return !s.startsWith("//");
  try {
    const parsed = new URL(s);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

module.exports = {
  calculatePricingFromPaise,
  buildVariantComboKey,
  slugify,
  neutralizeCsvCell,
  toSafeCsv,
  isSafeUrl,
};
