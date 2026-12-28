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
const inv = require("../controllers/inventoryController");
const proc = require("../controllers/procurementController");
const comm = require("../controllers/commerceController");
const pos = require("../controllers/posReturnsB2bController");
const fin = require("../controllers/financeController");
const rwo = require("../controllers/reportsWarrantyOpsController");
const onb = require("../controllers/onboardingController");
const sysHealth = require("../controllers/systemHealthController");
const { cookieNamesForContext, resolveSession } = require("../services/sessionService");
const { User } = require("../models");

// Optional customer session resolver for guest+customer shared routes (cart, checkout, PC build)
async function optionalCustomerAuth(req, _res, next) {
  try {
    const { sessionCookie } = cookieNamesForContext("customer");
    const raw = req.cookies?.[sessionCookie];
    if (raw) {
      const session = await resolveSession(raw, "customer");
      if (session) {
        const user = await User.findByPk(session.userId);
        if (user && user.status === "active") req.auth = { context: "customer", session, user };
      }
    }
  } catch {
    // Treat as guest cleanly
  }
  return next();
}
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

// ============================================================
// PHASE 2C — PUBLIC AVAILABILITY & ADMIN INVENTORY/PROCUREMENT
// ============================================================
router.get("/products/:slug/availability", inv.getPublicAvailability);

router.get("/admin/locations", requireAdminAuth, requirePermission("inventory", "view"), inv.listLocations);
router.post("/admin/locations", requireAdminAuth, requirePermission("inventory", "create"), inv.createLocation);
router.get("/admin/warehouses", requireAdminAuth, requirePermission("inventory", "view"), inv.listWarehouses);
router.post("/admin/warehouses", requireAdminAuth, requirePermission("inventory", "create"), inv.createWarehouse);

router.get("/admin/inventory/balances", requireAdminAuth, requirePermission("inventory", "view"), inv.listBalances);
router.get("/admin/inventory/movements", requireAdminAuth, requirePermission("inventory", "view"), inv.listMovements);
router.get("/admin/inventory/low-stock", requireAdminAuth, requirePermission("inventory", "view"), inv.listLowStock);
router.get("/admin/inventory/valuation", requireAdminAuth, requirePermission("inventory", "view"), inv.valuationPreview);
router.post("/admin/inventory/opening-stock", requireAdminAuth, requirePermission("inventory", "approve"), inv.postOpeningStock);
router.post("/admin/inventory/reservations", requireAdminAuth, requirePermission("inventory", "create"), inv.createReservation);
router.post("/admin/inventory/reservations/:id/release", requireAdminAuth, requirePermission("inventory", "edit"), inv.releaseReservation);
router.post("/admin/inventory/transfers", requireAdminAuth, requirePermission("inventory", "create"), inv.createTransfer);
router.post("/admin/inventory/transfers/:id/dispatch", requireAdminAuth, requirePermission("inventory", "approve"), inv.dispatchTransfer);
router.post("/admin/inventory/transfers/:id/receive", requireAdminAuth, requirePermission("inventory", "approve"), inv.receiveTransfer);
router.post("/admin/inventory/adjustments", requireAdminAuth, requirePermission("inventory", "approve"), inv.postAdjustment);
router.post("/admin/inventory/stock-counts", requireAdminAuth, requirePermission("inventory", "create"), inv.createStockCount);

router.get("/admin/inventory/serials", requireAdminAuth, requirePermission("inventory", "view"), inv.listSerials);
router.post("/admin/inventory/serials", requireAdminAuth, requirePermission("inventory", "create"), inv.registerSerial);
router.post("/admin/inventory/serials/:id/inspect", requireAdminAuth, requirePermission("inventory", "approve"), inv.inspectSerial);

router.get("/admin/suppliers", requireAdminAuth, requirePermission("purchases", "view"), proc.listSuppliers);
router.post("/admin/suppliers", requireAdminAuth, requirePermission("purchases", "create"), proc.createSupplier);
router.get("/admin/purchase-orders", requireAdminAuth, requirePermission("purchases", "view"), proc.listPurchaseOrders);
router.post("/admin/purchase-orders", requireAdminAuth, requirePermission("purchases", "create"), proc.createPurchaseOrder);
router.post("/admin/purchase-orders/:id/approve", requireAdminAuth, requirePermission("purchases", "approve"), proc.approvePurchaseOrder);
router.post("/admin/goods-receipts", requireAdminAuth, requirePermission("purchases", "approve"), proc.postGoodsReceipt);
router.post("/admin/purchase-returns", requireAdminAuth, requirePermission("purchases", "approve"), proc.postPurchaseReturn);

// ============================================================
// PHASE 2D — COMMERCE, CART, CHECKOUT, ORDERS, POS, RETURNS, B2B, PC BUILDER
// ============================================================
router.get("/delivery/check/:pincode", pos.checkPincodePublic);
router.get("/cart", optionalCustomerAuth, comm.getCart);
router.post("/cart/items", optionalCustomerAuth, comm.addCartItem);
router.post("/cart/coupon", optionalCustomerAuth, comm.applyCartCoupon);
router.post("/cart/merge", requireCustomerAuth, comm.mergeGuestCart);
router.post("/checkout", optionalCustomerAuth, comm.checkoutOrder);
router.post("/webhooks/payments", comm.handlePaymentWebhook);
router.post("/pc-builds", optionalCustomerAuth, pos.savePcBuild);

// Authenticated customer routes
router.get("/account/addresses", requireCustomerAuth, comm.listMyAddresses);
router.post("/account/addresses", requireCustomerAuth, comm.addMyAddress);
router.get("/account/orders", requireCustomerAuth, comm.listMyOrders);
router.get("/account/orders/:reference", requireCustomerAuth, comm.getMyOrder);
router.post("/account/returns", requireCustomerAuth, pos.createReturn);

// Admin Customers, Orders, POS, Fulfillment, Delivery, Returns, Refunds, B2B, Reports
router.get("/admin/customers", requireAdminAuth, requirePermission("customers", "view"), comm.listCustomers);
router.post("/admin/customers", requireAdminAuth, requirePermission("customers", "create"), comm.createCustomer);
router.get("/admin/orders", requireAdminAuth, requirePermission("orders", "view"), comm.listAdminOrders);
router.post("/admin/orders/:id/status", requireAdminAuth, requirePermission("orders", "edit"), comm.transitionOrderStatus);
router.post("/admin/orders/:id/fulfill", requireAdminAuth, requirePermission("orders", "approve"), pos.fulfillOrder);

router.post("/admin/pos/sessions", requireAdminAuth, requirePermission("sales", "create"), pos.openPosSession);
router.post("/admin/pos/sessions/:id/close", requireAdminAuth, requirePermission("sales", "create"), pos.closePosSession);
router.post("/admin/pos/sales", requireAdminAuth, requirePermission("sales", "create"), pos.completePosSale);

router.post("/admin/delivery/zones", requireAdminAuth, requirePermission("orders", "edit"), pos.upsertDeliveryZone);
router.post("/admin/returns", requireAdminAuth, requirePermission("returns", "approve"), pos.createReturn);
router.post("/admin/refunds", requireAdminAuth, requireSensitiveFlag("canApproveRefunds"), pos.createRefund);

router.post("/admin/quotations", requireAdminAuth, requirePermission("b2b", "create"), pos.createQuotation);
router.post("/admin/quotations/:id/convert", requireAdminAuth, requirePermission("b2b", "approve"), pos.convertQuotationToOrder);

router.get("/admin/reports/sales-summary", requireAdminAuth, requirePermission("reports", "view"), pos.getSalesSummary);
router.get("/admin/documents", requireAdminAuth, requirePermission("sales", "view"), pos.listCommercialDocuments);

// ============================================================
// PHASE 2E — ACCOUNTING, FINANCE, GST, AR/AP, RECON, WORKERS, WARRANTY & OPS
// ============================================================
// Chart of Accounts
router.get("/admin/finance/accounts", requireAdminAuth, requirePermission("finance", "view"), fin.listChartOfAccounts);
router.post("/admin/finance/accounts/init", requireAdminAuth, requirePermission("finance", "approve"), fin.initStandardCoa);
router.post("/admin/finance/accounts", requireAdminAuth, requirePermission("finance", "create"), fin.createCoaAccount);

// Financial Years & Periods
router.get("/admin/finance/periods", requireAdminAuth, requirePermission("finance", "view"), fin.listPeriods);
router.post("/admin/finance/financial-years", requireAdminAuth, requirePermission("finance", "approve"), fin.createFinancialYear);
router.patch("/admin/finance/periods/:id/status", requireAdminAuth, requirePermission("finance", "approve"), fin.setPeriodStatus);

// Journals & Reversals
router.get("/admin/finance/journals", requireAdminAuth, requirePermission("finance", "view"), fin.listJournals);
router.post("/admin/finance/journals", requireAdminAuth, requirePermission("finance", "create"), fin.createJournal);
router.post("/admin/finance/journals/:id/reverse", requireAdminAuth, requirePermission("finance", "approve"), fin.reverseJournal);

// Accounting Outbox Worker Admin
router.get("/admin/finance/outbox", requireAdminAuth, requirePermission("finance", "view"), fin.listOutboxEvents);
router.post("/admin/finance/outbox/run", requireAdminAuth, requirePermission("finance", "approve"), fin.triggerOutboxWorker);
router.post("/admin/finance/outbox/:id/retry", requireAdminAuth, requirePermission("finance", "approve"), fin.retryOutboxEvent);

// Cash & Bank Management
router.get("/admin/finance/cash-bank", requireAdminAuth, requirePermission("finance", "view"), fin.listCashBankAccounts);
router.post("/admin/finance/cash-bank", requireAdminAuth, requirePermission("finance", "create"), fin.createCashBankAccount);
router.post("/admin/finance/cash-bank/transfer", requireAdminAuth, requirePermission("finance", "create"), fin.transferCashBank);

// Expenses
router.get("/admin/finance/expenses", requireAdminAuth, requirePermission("finance", "view"), fin.listExpenses);
router.post("/admin/finance/expense-categories", requireAdminAuth, requirePermission("finance", "create"), fin.createExpenseCategory);
router.post("/admin/finance/expenses", requireAdminAuth, requirePermission("finance", "create"), fin.recordExpense);
router.post("/admin/finance/expenses/:id/reverse", requireAdminAuth, requirePermission("finance", "approve"), fin.reverseExpense);

// AR / AP Party Ledger & Allocations
router.get("/admin/finance/party-ledger", requireAdminAuth, requirePermission("finance", "view"), fin.listPartyLedger);
router.post("/admin/finance/party-ledger/allocate", requireAdminAuth, requirePermission("finance", "create"), fin.allocatePartyPayment);

// Bank Reconciliation
router.post("/admin/finance/bank-recon", requireAdminAuth, requirePermission("finance", "approve"), fin.createBankReconPeriod);
router.post("/admin/finance/bank-recon/lines/:id/match", requireAdminAuth, requirePermission("finance", "approve"), fin.matchBankLine);

// Financial Statements, GST Working Summary, Reconciliation & Dashboard KPIs
router.get("/admin/finance/trial-balance", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getTrialBalance);
router.get("/admin/finance/profit-loss", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getProfitAndLoss);
router.get("/admin/finance/balance-sheet", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getBalanceSheet);
router.get("/admin/finance/cash-flow", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getCashFlow);
router.get("/admin/finance/gst-summary", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getGstWorkingSummary);
router.post("/admin/finance/hsn-codes", requireAdminAuth, requirePermission("finance", "create"), rwo.upsertHsnCode);
router.get("/admin/finance/reconciliation", requireAdminAuth, requireSensitiveFlag("canViewFinancialReports"), rwo.getReconciliationReport);
router.get("/admin/dashboard/summary", requireAdminAuth, requirePermission("dashboard", "view"), rwo.getDashboardSummary);

// Warranty & Service Management
router.post("/admin/warranties", requireAdminAuth, requirePermission("orders", "edit"), rwo.registerWarranty);
router.get("/admin/warranty-claims", requireAdminAuth, requirePermission("returns", "view"), rwo.listWarrantyClaims);
router.post("/admin/warranty-claims", requireAdminAuth, requirePermission("returns", "create"), rwo.createWarrantyClaim);
router.patch("/admin/warranty-claims/:id", requireAdminAuth, requirePermission("returns", "approve"), rwo.updateWarrantyClaim);

// Workers & Ops Listings (closes remaining generic admin routes)
router.post("/admin/workers/reservation-expiry/run", requireAdminAuth, requirePermission("inventory", "approve"), rwo.triggerReservationExpiry);
router.post("/admin/workers/notifications/run", requireAdminAuth, requirePermission("settings", "edit"), rwo.triggerNotificationWorker);
router.get("/admin/workers/runs", requireAdminAuth, requirePermission("audit", "view"), rwo.listWorkerRuns);
router.get("/admin/notifications", requireAdminAuth, requirePermission("dashboard", "view"), rwo.listNotifications);
router.get("/admin/goods-receipts", requireAdminAuth, requirePermission("purchases", "view"), rwo.listGoodsReceipts);
router.get("/admin/purchase-returns", requireAdminAuth, requirePermission("purchases", "view"), rwo.listPurchaseReturns);
router.get("/admin/returns", requireAdminAuth, requirePermission("returns", "view"), rwo.listReturns);
router.get("/admin/refunds", requireAdminAuth, requirePermission("returns", "view"), rwo.listRefunds);
router.get("/admin/delivery-zones", requireAdminAuth, requirePermission("orders", "view"), rwo.listDeliveryZones);
router.get("/admin/quotations", requireAdminAuth, requirePermission("b2b", "view"), rwo.listQuotations);
router.get("/admin/pc-builds", requireAdminAuth, requirePermission("pcBuilder", "view"), rwo.listPcBuildsAdmin);
router.get("/admin/service-tickets", requireAdminAuth, requirePermission("support", "view"), rwo.listServiceTickets);

// ============================================================
// PHASE 3 — BUSINESS SETUP WIZARD, READINESS, VALUATION & EXCEL INSPECTOR
// ============================================================
router.get("/admin/onboarding/wizard", requireAdminAuth, requireSensitiveFlag("canManageRoles"), onb.getOnboardingWizardState);
router.post("/admin/onboarding/wizard/:stageKey", requireAdminAuth, requireSensitiveFlag("canManageRoles"), onb.saveOnboardingStage);
router.get("/admin/onboarding/readiness", requireAdminAuth, requirePermission("dashboard", "view"), onb.getBusinessReadiness);
router.post("/admin/onboarding/valuation-policy", requireAdminAuth, requireSensitiveFlag("canManageRoles"), onb.setValuationPolicy);
router.get("/admin/onboarding/providers", requireAdminAuth, requirePermission("settings", "view"), onb.getExternalProvidersStatus);
router.post("/admin/onboarding/import/inspect", requireAdminAuth, requirePermission("products", "create"), uploadSheet.single("file"), onb.inspectSpreadsheet);

// Phase 4F — Authorized System Health Telemetry (Zero Secrets)
router.get("/admin/system/health", requireAdminAuth, requirePermission("audit", "view"), sysHealth.getSystemHealth);

module.exports = router;
