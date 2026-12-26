const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const isTest = process.env.NODE_ENV === "test";

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  isTest,
  port: Number(process.env.PORT || 5050),
  host: process.env.HOST || "127.0.0.1",
  trustProxy: Number(process.env.TRUST_PROXY || 0),
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    name: isTest
      ? process.env.TEST_DB_NAME || "neha_enterprises_test"
      : process.env.DB_NAME || "neha_enterprises_dev",
    user: isTest
      ? process.env.TEST_DB_USER || process.env.DB_USER || "neha_test_app"
      : process.env.DB_USER || "neha_dev_app",
    password: isTest
      ? process.env.TEST_DB_PASSWORD || process.env.DB_PASSWORD || ""
      : process.env.DB_PASSWORD || "",
    poolMax: Number(process.env.DB_POOL_MAX || 10),
    poolMin: Number(process.env.DB_POOL_MIN || 0),
    connectTimeoutMs: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
  },
  cors: {
    allowedOrigins: String(process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:3001")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  },
  cookies: {
    secure: process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    domain: process.env.COOKIE_DOMAIN || undefined,
    customerSession: "neha_cust_sid",
    customerCsrf: "neha_cust_csrf",
    adminSession: "neha_adm_sid",
    adminCsrf: "neha_adm_csrf",
  },
  auth: {
    bcryptRounds: Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12)),
    customerSessionTtlMs: Number(process.env.CUSTOMER_SESSION_TTL_HOURS || 24) * 60 * 60 * 1000,
    adminSessionTtlMs: Number(process.env.ADMIN_SESSION_TTL_HOURS || 8) * 60 * 60 * 1000,
    resetTokenTtlMs: Number(process.env.RESET_TOKEN_TTL_MINUTES || 30) * 60 * 1000,
    otpTtlMs: Number(process.env.OTP_TTL_MINUTES || 10) * 60 * 1000,
    otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 3),
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    max: Number(process.env.RATE_LIMIT_MAX || 300),
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  },
  docs: {
    enableSwagger:
      process.env.ENABLE_SWAGGER_DOCS === "true" && process.env.NODE_ENV !== "production",
  },
  logging: {
    level: process.env.LOG_LEVEL || (isTest ? "silent" : "info"),
  },
  app: {
    timezone: process.env.APP_TIMEZONE || "Asia/Kolkata",
    currency: process.env.DEFAULT_CURRENCY || "INR",
  },
  providers: {
    sms: process.env.ENABLE_SMS_PROVIDER === "true",
    email: process.env.ENABLE_EMAIL_PROVIDER === "true",
    googleOauth: process.env.ENABLE_GOOGLE_OAUTH === "true",
    whatsapp: process.env.ENABLE_WHATSAPP_PROVIDER === "true",
  },
};

module.exports = env;
