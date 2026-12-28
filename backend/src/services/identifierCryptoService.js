const crypto = require("crypto");

/**
 * Authenticated encryption (AES-256-GCM) + deterministic HMAC-SHA256 fingerprint
 * for restricted device identifiers (Serial Numbers, IMEI 1, IMEI 2).
 *
 * Production MUST supply 32-byte base64/hex SERIAL_ENCRYPTION_KEY & SERIAL_HMAC_KEY via env.
 */
const KEY_VERSION = process.env.SERIAL_KEY_VERSION || "v1";

function deriveKey(envName, fallbackLabel) {
  const raw = process.env[envName];
  if (raw && raw.length >= 32) {
    return crypto.createHash("sha256").update(raw).digest();
  }
  // Ephemeral deterministic dev/test key derived from DB password (never hardcoded secret)
  const seed = `${fallbackLabel}:${process.env.DB_PASSWORD || "local-test-only"}`;
  return crypto.createHash("sha256").update(seed).digest();
}

const ENC_KEY = deriveKey("SERIAL_ENCRYPTION_KEY", "neha-serial-enc-v1");
const HMAC_KEY = deriveKey("SERIAL_HMAC_KEY", "neha-serial-hmac-v1");

function normalizeIdentifier(val) {
  return String(val || "").trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Validates standard 15-digit IMEI using the Luhn checksum algorithm.
 */
function isValidImei(raw) {
  const clean = normalizeIdentifier(raw);
  if (!/^\d{15}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    let d = Number(clean[i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function fingerprintIdentifier(raw) {
  const norm = normalizeIdentifier(raw);
  if (!norm) return null;
  return crypto.createHmac("sha256", HMAC_KEY).update(norm).digest("hex");
}

function maskIdentifier(raw) {
  const norm = normalizeIdentifier(raw);
  if (!norm) return null;
  if (norm.length <= 4) return "****";
  return `${"X".repeat(Math.min(8, norm.length - 4))}-${norm.slice(-4)}`;
}

function encryptIdentifier(raw) {
  const norm = normalizeIdentifier(raw);
  if (!norm) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(norm, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${KEY_VERSION}:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

function decryptIdentifier(payload) {
  if (!payload || typeof payload !== "string") return null;
  const [ver, ivB64, tagB64, dataB64] = payload.split(":");
  if (!ver || !ivB64 || !tagB64 || !dataB64) return null;
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, Buffer.from(ivB64, "base64url"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]);
  return decrypted.toString("utf8");
}

module.exports = {
  KEY_VERSION,
  normalizeIdentifier,
  isValidImei,
  fingerprintIdentifier,
  maskIdentifier,
  encryptIdentifier,
  decryptIdentifier,
};
