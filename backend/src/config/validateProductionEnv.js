/**
 * Fail-Closed Production Environment Validator (Phase 4A).
 * Rejects incomplete, insecure, or dev/test-misconfigured production environments.
 */
function validateProductionEnv(rawEnv = process.env) {
  const errors = [];
  const isProd = rawEnv.NODE_ENV === "production";
  if (!isProd) return { ok: true, isProd: false, errors: [] };

  const required = [
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD",
    "ALLOWED_ORIGINS",
    "SERIAL_ENC_KEY",
    "SERIAL_HMAC_KEY",
    "PAYMENT_WEBHOOK_SECRET",
  ];
  for (const key of required) {
    const val = String(rawEnv[key] || "").trim();
    if (!val || /CHANGE_ME|REPLACE_WITH|PLACEHOLDER/i.test(val)) {
      errors.push(`Missing or placeholder required production variable: ${key}`);
    }
  }

  const dbName = String(rawEnv.DB_NAME || "").toLowerCase();
  if (dbName && (dbName.includes("_dev") || dbName.includes("_test") || dbName.includes("recovery"))) {
    errors.push(`Production DB_NAME ('${rawEnv.DB_NAME}') must NOT point to a dev, test, or recovery database.`);
  }

  if (String(rawEnv.DB_USER || "").toLowerCase() === "root") {
    errors.push("Production DB_USER must NOT be 'root'. Use a least-privilege application account.");
  }

  if (String(rawEnv.COOKIE_SECURE || "") !== "true") {
    errors.push("Production requires COOKIE_SECURE=true behind HTTPS.");
  }

  const origins = String(rawEnv.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (origins.includes("*") || origins.some((o) => !o.startsWith("https://"))) {
    errors.push("Production ALLOWED_ORIGINS must use explicit https:// origins (no wildcards or plain http://).");
  }

  for (const k of ["SERIAL_ENC_KEY", "SERIAL_HMAC_KEY", "PAYMENT_WEBHOOK_SECRET"]) {
    const v = String(rawEnv[k] || "");
    if (v && v.length < 32) errors.push(`${k} must be at least 32 characters in production.`);
  }

  if (String(rawEnv.ENABLE_SWAGGER || "false") === "true") {
    errors.push("Disable Swagger UI in production (ENABLE_SWAGGER=false) unless gated behind VPN.");
  }

  return { ok: errors.length === 0, isProd: true, errors };
}

if (require.main === module) {
  const res = validateProductionEnv(process.env);
  if (!res.ok) {
    console.error("PRODUCTION ENV VALIDATION FAILED:");
    for (const e of res.errors) console.error(` - ${e}`);
    process.exit(1);
  }
  console.log("Production environment validation passed.");
}

module.exports = { validateProductionEnv };
