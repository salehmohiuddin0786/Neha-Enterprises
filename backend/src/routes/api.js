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
const multer = require("multer");
const taxonomy = require("../controllers/taxonomyController");
const products = require("../controllers/productController");
const mediaCms = require("../controllers/mediaCmsController");
const pubCat = require("../controllers/publicCatalogueController");
const io = require("../controllers/importExportController");
const { MAX_UPLOAD_BYTES } = require("../services/mediaStorageService");

const uploadImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES } });
const uploadSheet = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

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

// ============================================================
// PHASE 2B — PUBLIC CATALOGUE, MEDIA & CMS ROUTES (Allowlisted)
// ============================================================
router.get("/categories", pubCat.listPublicCategories);
router.get("/brands", pubCat.listPublicBrands);
router.get("/products", pubCat.listPublicProducts);
router.get("/products/:slug", pubCat.getPublicProductBySlug);
router.get("/search/suggest", pubCat.searchSuggestions);
router.get("/cms/home", pubCat.getPublicCmsHome);
router.get("/media/:id/file", mediaCms.serveMediaFile);

// ============================================================
// PHASE 2B — ADMIN CATALOGUE, PRICING, MEDIA, IMPORT/EXPORT
// ============================================================
router.get("/admin/categories", requireAdminAuth, requirePermission("products", "view"), taxonomy.listCategories);
router.post("/admin/categories", requireAdminAuth, requirePermission("products", "create"), taxonomy.createCategory);
router.patch("/admin/categories/:id", requireAdminAuth, requirePermission("products", "edit"), taxonomy.updateCategory);
router.post("/admin/categories/:id/archive", requireAdminAuth, requirePermission("products", "archive"), taxonomy.archiveCategory);

router.get("/admin/brands", requireAdminAuth, requirePermission("products", "view"), taxonomy.listBrands);
router.post("/admin/brands", requireAdminAuth, requirePermission("products", "create"), taxonomy.createBrand);
router.patch("/admin/brands/:id", requireAdminAuth, requirePermission("products", "edit"), taxonomy.updateBrand);

router.get("/admin/attributes", requireAdminAuth, requirePermission("products", "view"), taxonomy.listAttributes);
router.post("/admin/attributes", requireAdminAuth, requirePermission("products", "create"), taxonomy.createAttribute);

router.get("/admin/products/import-template", requireAdminAuth, requirePermission("products", "export"), io.downloadTemplate);
router.post("/admin/products/import", requireAdminAuth, requirePermission("products", "create"), uploadSheet.single("file"), io.importProducts);
router.get("/admin/products/export", requireAdminAuth, requirePermission("products", "export"), io.exportProducts);

router.get("/admin/products", requireAdminAuth, requirePermission("products", "view"), products.listAdminProducts);
router.post("/admin/products", requireAdminAuth, requirePermission("products", "create"), products.createProduct);
router.get("/admin/products/:id", requireAdminAuth, requirePermission("products", "view"), products.getAdminProduct);
router.patch("/admin/products/:id", requireAdminAuth, requirePermission("products", "edit"), products.updateProduct);
router.post("/admin/products/:id/publish", requireAdminAuth, requirePermission("products", "approve"), products.publishProduct);
router.post("/admin/products/:id/archive", requireAdminAuth, requirePermission("products", "archive"), products.archiveProduct);
router.post("/admin/products/:id/restore", requireAdminAuth, requirePermission("products", "edit"), products.restoreProduct);
router.post("/admin/products/:id/duplicate", requireAdminAuth, requirePermission("products", "create"), products.duplicateProduct);
router.post("/admin/products/:id/variants", requireAdminAuth, requirePermission("products", "edit"), products.addVariant);
router.put("/admin/products/:id/pricing", requireAdminAuth, requirePermission("pricing", "edit"), products.updatePricing);
router.get("/admin/products/:id/price-history", requireAdminAuth, requirePermission("pricing", "view"), products.listPriceHistory);
router.post("/admin/products/:id/media", requireAdminAuth, requirePermission("products", "edit"), products.attachProductMedia);

// Media Library
router.get("/admin/media", requireAdminAuth, requirePermission("products", "view"), mediaCms.listMedia);
router.post("/admin/media/upload", requireAdminAuth, requirePermission("products", "create"), uploadImage.single("file"), mediaCms.uploadMedia);
router.post("/admin/media/:id/archive", requireAdminAuth, requirePermission("products", "archive"), mediaCms.archiveMedia);

// CMS, Banners, Ads, Offers, Navigation
router.get("/admin/cms/pages", requireAdminAuth, requirePermission("website", "view"), mediaCms.listCmsPages);
router.post("/admin/cms/pages", requireAdminAuth, requirePermission("website", "edit"), mediaCms.saveCmsPage);
router.get("/admin/cms/revisions/:entityType/:entityId", requireAdminAuth, requirePermission("website", "view"), mediaCms.listCmsRevisions);
router.post("/admin/cms/revisions/:revisionId/restore", requireAdminAuth, requirePermission("website", "edit"), mediaCms.restoreCmsRevision);

router.get("/admin/cms/navigation", requireAdminAuth, requirePermission("website", "view"), mediaCms.listNavigation);
router.post("/admin/cms/navigation", requireAdminAuth, requirePermission("website", "edit"), mediaCms.createNavigationItem);

router.get("/admin/banners", requireAdminAuth, requirePermission("website", "view"), mediaCms.listBanners);
router.post("/admin/banners", requireAdminAuth, requirePermission("website", "create"), mediaCms.createBanner);
router.patch("/admin/banners/:id", requireAdminAuth, requirePermission("website", "edit"), mediaCms.updateBanner);

router.get("/admin/advertisements", requireAdminAuth, requirePermission("website", "view"), mediaCms.listAds);
router.post("/admin/advertisements", requireAdminAuth, requirePermission("website", "create"), mediaCms.createAd);
router.patch("/admin/advertisements/:id", requireAdminAuth, requirePermission("website", "edit"), mediaCms.updateAd);

router.get("/admin/offers", requireAdminAuth, requirePermission("website", "view"), mediaCms.listOffers);
router.post("/admin/offers", requireAdminAuth, requirePermission("website", "create"), mediaCms.createOffer);

module.exports = router;
