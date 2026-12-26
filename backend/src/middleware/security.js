const crypto = require("crypto");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const env = require("../config/env");
const logger = require("../config/logger");
const { Errors } = require("../errors/AppError");
const { sendError } = require("../utils/response");

function requestIdMiddleware(req, res, next) {
  const incoming = req.headers["x-request-id"];
  const id = typeof incoming === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)
    ? incoming
    : crypto.randomUUID();
  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
}

function createHelmet() {
  return helmet({
    contentSecurityPolicy: env.isProd ? undefined : false,
    crossOriginResourcePolicy: { policy: "same-site" },
    referrerPolicy: { policy: "no-referrer" },
    hidePoweredBy: true,
  });
}

function createCors() {
  return cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl/server-to-server/supertest
      if (env.cors.allowedOrigins.includes(origin)) return callback(null, true);
      return callback(Errors.forbidden("Origin not allowed by CORS policy."));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "X-Request-Id", "Idempotency-Key"],
  });
}

function createGeneralLimiter() {
  return rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.isTest ? 5000 : env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, Errors.rateLimited()),
  });
}

function createAuthLimiter(maxOverride = null) {
  return rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: maxOverride || env.rateLimit.authMax,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    handler: (_req, res) => sendError(res, Errors.rateLimited("Too many authentication attempts. Please try again later.")),
  });
}

function validate(schema, source = "body") {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const fields = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || source;
        fields[key] = issue.message;
      }
      return next(Errors.validation("Request validation failed.", fields));
    }
    req[source] = parsed.data;
    return next();
  };
}

function notFoundHandler(_req, _res, next) {
  next(Errors.notFound("API endpoint not found."));
}

function errorHandler(err, req, res, _next) {
  if (err?.type === "entity.parse.failed") {
    return sendError(res, Errors.validation("Malformed JSON request body."));
  }
  if (err?.name === "SequelizeUniqueConstraintError") {
    return sendError(res, Errors.conflict("A record with this unique value already exists."));
  }
  if (err?.name === "SequelizeValidationError") {
    return sendError(res, Errors.validation("Invalid database field value."));
  }
  if (err?.statusCode) {
    if (err.statusCode >= 500) {
      logger.error({ requestId: res.locals.requestId, code: err.code }, err.message);
    }
    return sendError(res, err);
  }
  logger.error(
    { requestId: res.locals.requestId, errName: err?.name, code: err?.original?.code },
    "Unhandled backend error"
  );
  return sendError(res, { statusCode: 500, code: "INTERNAL_ERROR", message: "An unexpected server error occurred." });
}

module.exports = {
  requestIdMiddleware,
  createHelmet,
  createCors,
  createGeneralLimiter,
  createAuthLimiter,
  validate,
  notFoundHandler,
  errorHandler,
};
