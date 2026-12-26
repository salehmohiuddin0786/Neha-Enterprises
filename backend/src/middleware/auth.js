const { User, CustomerProfile, StaffProfile } = require("../models");
const { Errors } = require("../errors/AppError");
const { cookieNamesForContext, resolveSession, verifyCsrfToken, clearSessionCookies } = require("../services/sessionService");
const { getUserAccessContext, hasPermission } = require("../services/rbacService");

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function buildAuthMiddleware(context) {
  return async function authenticate(req, res, next) {
    try {
      const { sessionCookie } = cookieNamesForContext(context);
      const rawToken = req.cookies?.[sessionCookie];
      if (!rawToken) return next(Errors.unauthorized());

      const session = await resolveSession(rawToken, context);
      if (!session) {
        clearSessionCookies(res, context);
        return next(Errors.unauthorized("Session expired or revoked."));
      }

      if (MUTATING_METHODS.has(req.method)) {
        const csrfHeader = req.headers["x-csrf-token"];
        if (!verifyCsrfToken(session, csrfHeader)) {
          return next(Errors.forbidden("Invalid or missing CSRF token."));
        }
      }

      const user = await User.findByPk(session.userId, {
        include: [
          { model: CustomerProfile, as: "customerProfile" },
          { model: StaffProfile, as: "staffProfile" },
        ],
      });
      if (!user || user.status !== "active") {
        clearSessionCookies(res, context);
        return next(Errors.unauthorized("Account is inactive or unavailable."));
      }

      if (context === "admin" && !["staff", "both"].includes(user.userType)) {
        return next(Errors.forbidden("Customer sessions cannot access administrative endpoints."));
      }

      const access = await getUserAccessContext(user.id);
      if (context === "admin" && access.roles.length === 0) {
        return next(Errors.forbidden("No active administrative role assigned."));
      }

      req.auth = {
        context,
        session,
        user,
        access,
      };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

const requireCustomerAuth = buildAuthMiddleware("customer");
const requireAdminAuth = buildAuthMiddleware("admin");

function requirePermission(moduleKey, actionKey = "view") {
  return (req, _res, next) => {
    if (!req.auth || req.auth.context !== "admin") {
      return next(Errors.forbidden("Administrative authentication required."));
    }
    if (!hasPermission(req.auth.access, moduleKey, actionKey)) {
      return next(Errors.forbidden(`Missing required permission: ${moduleKey}:${actionKey}`));
    }
    return next();
  };
}

function requireSensitiveFlag(flagName) {
  return (req, _res, next) => {
    if (!req.auth || req.auth.context !== "admin") {
      return next(Errors.forbidden("Administrative authentication required."));
    }
    if (!req.auth.access.sensitiveFlags?.[flagName]) {
      return next(Errors.forbidden(`Restricted resource (${flagName}).`));
    }
    return next();
  };
}

module.exports = {
  requireCustomerAuth,
  requireAdminAuth,
  requirePermission,
  requireSensitiveFlag,
};
