const express = require("express");
const env = require("../config/env");
const { checkReadiness } = require("../config/database");
const { getProviderStatus } = require("../services/providerAdapters");
const { sendOk, sendError } = require("../utils/response");
const { Errors } = require("../errors/AppError");
const { createAuthLimiter, validate } = require("../middleware/security");
const {
  requireCustomerAuth,
  requireAdminAuth,
  requirePermission,
  requireSensitiveFlag,
} = require("../middleware/auth");
const schemas = require("../validators/schemas");
const auth = require("../controllers/authController");
const admin = require("../controllers/adminController");

const router = express.Router();
const authLimiter = createAuthLimiter(env.isTest ? 25 : env.rateLimit.authMax);

// ---- Health & Readiness ----
router.get("/health", (_req, res) => {
  return sendOk(res, {
    status: "ok",
    service: "neha-enterprises-backend",
    phase: "2A",
    timezone: env.app.timezone,
    providers: getProviderStatus(),
    timestampUtc: new Date().toISOString(),
  });
});

router.get("/ready", async (_req, res) => {
  const db = await checkReadiness();
  if (!db.ok) {
    return sendError(res, Errors.unavailable("Database connectivity unavailable."));
  }
  return sendOk(res, { status: "ready", database: db.database });
});

// ---- Public Settings (non-sensitive only) ----
router.get("/settings/public", admin.listPublicSettings);

// ---- Customer Auth & Self-Service ----
router.post("/auth/register", authLimiter, validate(schemas.registerSchema), auth.registerCustomer);
router.post("/auth/login", authLimiter, validate(schemas.loginSchema), auth.loginCustomer);
router.post("/auth/forgot-password", authLimiter, validate(schemas.forgotPasswordSchema), auth.forgotPassword);
router.post("/auth/reset-password", authLimiter, validate(schemas.resetPasswordSchema), auth.resetPassword);
router.post("/auth/logout", requireCustomerAuth, auth.logout);
router.get("/auth/me", requireCustomerAuth, auth.getCurrentUser);
router.post("/auth/change-password", requireCustomerAuth, validate(schemas.changePasswordSchema), auth.changePassword);
router.get("/auth/sessions", requireCustomerAuth, auth.listMySessions);
router.delete("/auth/sessions/:id", requireCustomerAuth, validate(schemas.uuidParamSchema, "params"), auth.revokeMySession);

router.get("/account/profile", requireCustomerAuth, admin.getCustomerProfile);
router.patch("/account/profile", requireCustomerAuth, validate(schemas.updateCustomerProfileSchema), admin.updateCustomerProfile);

// ---- Admin Auth (strictly isolated cookie & context) ----
router.post("/admin/auth/login", authLimiter, validate(schemas.loginSchema), auth.loginAdmin);
router.post("/admin/auth/logout", requireAdminAuth, auth.logout);
router.get("/admin/auth/me", requireAdminAuth, auth.getCurrentUser);
router.post("/admin/auth/change-password", requireAdminAuth, validate(schemas.changePasswordSchema), auth.changePassword);
router.get("/admin/auth/sessions", requireAdminAuth, auth.listMySessions);
router.delete("/admin/auth/sessions/:id", requireAdminAuth, validate(schemas.uuidParamSchema, "params"), auth.revokeMySession);

// ---- Admin Profile & Staff ----
router.get("/admin/profile", requireAdminAuth, admin.getMyStaffProfile);
router.patch("/admin/profile", requireAdminAuth, validate(schemas.updateStaffProfileSchema), admin.updateMyStaffProfile);
router.get("/admin/staff", requireAdminAuth, requirePermission("staff", "view"), admin.listStaff);

// ---- Roles & Permissions (server-enforced RBAC) ----
router.get("/admin/roles", requireAdminAuth, requirePermission("roles", "view"), admin.listRoles);
router.get("/admin/permissions", requireAdminAuth, requirePermission("roles", "view"), admin.listPermissions);
router.post(
  "/admin/roles/assign",
  requireAdminAuth,
  requireSensitiveFlag("canManageRoles"),
  validate(schemas.assignRoleSchema),
  admin.assignRole
);
router.post(
  "/admin/roles/revoke",
  requireAdminAuth,
  requireSensitiveFlag("canManageRoles"),
  validate(schemas.assignRoleSchema),
  admin.revokeRole
);

// ---- Business Settings ----
router.get("/admin/settings", requireAdminAuth, requirePermission("settings", "view"), admin.listAdminSettings);
router.patch(
  "/admin/settings/:key",
  requireAdminAuth,
  requirePermission("settings", "edit"),
  validate(schemas.updateSettingSchema),
  admin.updateSetting
);

// ---- Append-only Audit Logs (no PUT/PATCH/DELETE exposed) ----
router.get(
  "/admin/audit-logs",
  requireAdminAuth,
  requirePermission("audit", "view"),
  validate(schemas.paginationQuerySchema, "query"),
  admin.listAuditLogs
);

// ---- Phase 2A RBAC Field/Module Guard Checks ----
router.get("/admin/access/pricing", requireAdminAuth, requirePermission("pricing", "view"), admin.getPricingAccessCheck);
router.get("/admin/access/finance", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), admin.getFinanceAccessCheck);

module.exports = router;
