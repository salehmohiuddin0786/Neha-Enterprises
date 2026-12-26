/**
 * Integer-paise monetary helpers mirroring frontend `lib/money.js`.
 * Safe for MySQL BIGINT columns via JS BigInt conversions when exceeding Number.MAX_SAFE_INTEGER.
 */
function toPaise(rupees) {
  const n = Number(rupees);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

function fromPaise(paise) {
  if (typeof paise === "bigint") {
    return Number(paise) / 100;
  }
  const n = Number(paise);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n) / 100;
}

function isSafePaiseInteger(val) {
  return typeof val === "number" && Number.isSafeInteger(val) && val >= 0;
}

module.exports = { toPaise, fromPaise, isSafePaiseInteger };
