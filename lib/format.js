export function formatINR(amount, { sample = true } = {}) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "—";
  const formatted = `₹${num.toLocaleString("en-IN")}`;
  return sample ? `${formatted}*` : formatted;
}

export function calculateDiscountPercent(price, mrp) {
  const p = Number(price);
  const m = Number(mrp);
  if (!Number.isFinite(p) || !Number.isFinite(m) || m <= 0 || p >= m) return null;
  return Math.round(((m - p) / m) * 100);
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseINRPrice(priceInput) {
  if (typeof priceInput === "number") return priceInput;
  const cleaned = String(priceInput || "").replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}
