const crypto = require("crypto");

function newId() {
  return crypto.randomUUID();
}

function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken || "")).digest("hex");
}

function timingSafeEqualHex(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function redactSecrets(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactSecrets);
  const forbidden = /password|token|secret|hash|otp|cvv|pin|cookie|authorization/i;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (forbidden.test(k)) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object") {
      out[k] = redactSecrets(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

module.exports = {
  newId,
  generateOpaqueToken,
  hashToken,
  timingSafeEqualHex,
  redactSecrets,
};
