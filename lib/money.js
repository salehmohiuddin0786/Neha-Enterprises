/**
 * Integer paise money utilities to avoid floating-point rounding drift
 * across cart, promotions, taxes and order totals.
 */

export function toPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num) / 100;
}

export function percentOfPaise(paise, percent) {
  const base = Math.max(0, Math.round(Number(paise) || 0));
  const pct = Number(percent);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.round((base * pct) / 100);
}

export function formatPaiseINR(paise, { sample = true } = {}) {
  if (paise === null || paise === undefined) return "Pending confirmation";
  const rupees = fromPaise(paise);
  const hasDecimals = paise % 100 !== 0;
  const formatted = `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
  return sample ? `${formatted}*` : formatted;
}
