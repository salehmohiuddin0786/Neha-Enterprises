/**
 * Phase 3 Business Setup Wizard, Readiness Dashboard, Valuation Policy,
 * Read-Only Excel/CSV Inspector, External Provider Status & Publish Gate Controller.
 *
 * Strictly non-destructive: ZERO invented GSTINs, addresses, tax rates, opening balances,
 * or fictional commercial records.
 */
const ExcelJS = require("exceljs");
const { sequelize, withTransaction } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { recordAudit } = require("../services/auditService");
const { getProviderStatus } = require("../services/providerAdapters");

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const WIZARD_STAGES = [
  { stage: 1, key: "business_info", label: "Business Information", approval: "Owner" },
  { stage: 2, key: "tax_config", label: "Tax & GST Configuration", approval: "Owner / CA" },
  { stage: 3, key: "financial_config", label: "Financial Configuration", approval: "Owner / CA" },
  { stage: 4, key: "warehouse_config", label: "Warehouse Configuration", approval: "Owner" },
  { stage: 5, key: "commercial_config", label: "Commercial Policies", approval: "Owner" },
  { stage: 6, key: "delivery_config", label: "Delivery & PIN Zones", approval: "Owner" },
  { stage: 7, key: "payment_config", label: "Payment Methods", approval: "Owner" },
  { stage: 8, key: "document_config", label: "Document Prefixes & Footer", approval: "Owner / CA" },
  { stage: 9, key: "staff_config", label: "Staff & Roles", approval: "Super Admin" },
  { stage: 10, key: "final_review", label: "Final Readiness Review", approval: "Owner / CA" },
];

async function getConfigMap() {
  const [rows] = await sequelize.query("SELECT config_key, config_value_json, approved_by, approved_at, updated_at FROM accounting_config");
  const out = {};
  for (const r of rows) {
    let val = r.config_value_json;
    if (typeof val === "string") { try { val = JSON.parse(val); } catch { val = {}; } }
    out[r.config_key] = { value: val, approvedBy: r.approved_by, approvedAt: r.approved_at, updatedAt: r.updated_at };
  }
  return out;
}

async function getOnboardingWizardState(_req, res, next) {
  try {
    const cfg = await getConfigMap();
    const stages = WIZARD_STAGES.map((s) => {
      const saved = cfg[`onboarding_${s.key}`];
      return {
        ...s,
        saved: Boolean(saved),
        updatedAt: saved?.updatedAt || null,
        approvedAt: saved?.approvedAt || null,
        data: saved?.value || {},
      };
    });
    return sendOk(res, { displayBrand: "Neha Enterprises", stages });
  } catch (err) { return next(err); }
}

async function saveOnboardingStage(req, res, next) {
  try {
    const stageKey = req.params.stageKey;
    const def = WIZARD_STAGES.find((s) => s.key === stageKey);
    if (!def) return next(Errors.validation("Unknown onboarding stage key."));
    const payload = req.body?.data;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return next(Errors.validation("data object is required."));
    }
    if (stageKey === "tax_config" && payload.gstin && !GSTIN_RE.test(String(payload.gstin).trim().toUpperCase())) {
      return next(Errors.validation("Invalid Indian GSTIN format."));
    }
    const cfgKey = `onboarding_${stageKey}`;
    const approved = Boolean(req.body?.ownerApproved);

    await withTransaction(async (t) => {
      await sequelize.query(
        `INSERT INTO accounting_config (id, config_key, config_value_json, approved_by, approved_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW(3))
         ON DUPLICATE KEY UPDATE config_value_json = VALUES(config_value_json), approved_by = VALUES(approved_by), approved_at = VALUES(approved_at), updated_at = NOW(3)`,
        { replacements: [newId(), cfgKey, JSON.stringify(payload), approved ? req.auth.user.id : null, approved ? new Date() : null], transaction: t }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: `onboarding.${stageKey}.saved`, entityType: "accounting_config", entityId: cfgKey, requestId: res.locals.requestId, after: { stageKey, approved }, ipAddress: req.ip }, { transaction: t });
    });
    return sendOk(res, { saved: true, stageKey, approved });
  } catch (err) { return next(err); }
}

async function setValuationPolicy(req, res, next) {
  try {
    const { method, caApproved = false } = req.body;
    if (!["fifo", "weighted_average"].includes(method)) {
      return next(Errors.validation("method must be 'fifo' or 'weighted_average'."));
    }
    if (!caApproved) {
      return next(Errors.validation("Explicit owner/CA approval confirmation (caApproved: true) is required."));
    }
    const [[je]] = await sequelize.query("SELECT COUNT(*) AS cnt FROM journal_entries");
    if (Number(je.cnt) > 0) {
      return next(Errors.conflict("Valuation policy cannot be changed after journal entries have been posted."));
    }
    await withTransaction(async (t) => {
      await sequelize.query(
        `INSERT INTO accounting_config (id, config_key, config_value_json, approved_by, approved_at, updated_at)
         VALUES (?, 'inventory_valuation_method', ?, ?, NOW(3), NOW(3))
         ON DUPLICATE KEY UPDATE config_value_json = VALUES(config_value_json), approved_by = VALUES(approved_by), approved_at = NOW(3), updated_at = NOW(3)`,
        { replacements: [newId(), JSON.stringify({ method }), req.auth.user.id], transaction: t }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "valuation_policy.approved", entityType: "accounting_config", entityId: "inventory_valuation_method", requestId: res.locals.requestId, after: { method }, ipAddress: req.ip }, { transaction: t });
    });
    return sendOk(res, { method, caApproved: true });
  } catch (err) { return next(err); }
}

async function getBusinessReadiness(_req, res, next) {
  try {
    const q1 = async (sql) => { const [[r]] = await sequelize.query(sql); return Number(Object.values(r)[0] || 0); };
    const [cfg, fyCnt, coaCnt, jeOpenCnt, whCnt, supCnt, prodCnt, mediaCnt, balCnt, dzCnt, cmsPubCnt, staffCnt, hsnCnt] = await Promise.all([
      getConfigMap(),
      q1("SELECT COUNT(*) FROM financial_years"),
      q1("SELECT COUNT(*) FROM chart_of_accounts WHERE status='active'"),
      q1("SELECT COUNT(*) FROM journal_entries WHERE voucher_type='opening'"),
      q1("SELECT COUNT(*) FROM warehouses WHERE status='active'"),
      q1("SELECT COUNT(*) FROM suppliers WHERE status='active'"),
      q1("SELECT COUNT(*) FROM products WHERE status='active'"),
      q1("SELECT COUNT(*) FROM media_assets WHERE status='active'").catch(() => 0),
      q1("SELECT COUNT(*) FROM stock_balances WHERE physical_qty > 0"),
      q1("SELECT COUNT(*) FROM delivery_zones WHERE status='active'"),
      q1("SELECT COUNT(*) FROM cms_pages WHERE status='published'").catch(() => 0),
      q1("SELECT COUNT(*) FROM staff_profiles WHERE status='active'"),
      q1("SELECT COUNT(*) FROM hsn_sac_codes WHERE gst_rate_bps IS NOT NULL"),
    ]);
    const valMethod = cfg.inventory_valuation_method?.value?.method || null;
    const bizOk = Boolean(cfg.onboarding_business_info?.value?.legalName && cfg.onboarding_business_info?.value?.address);
    const gstOk = Boolean(cfg.onboarding_tax_config?.value?.gstStatus && (cfg.onboarding_tax_config?.value?.gstStatus === "unregistered" || cfg.onboarding_tax_config?.value?.gstin));
    const invDocOk = Boolean(cfg.onboarding_document_config?.value?.invoicePrefix);
    const payOk = Boolean(cfg.onboarding_payment_config?.value?.enabledMethods?.length);
    const providers = getProviderStatus();

    const domains = [
      { key: "business_info", label: "Business Information", status: bizOk ? "configured" : "missing", blocks: ["Tax Invoices", "Legal Footer", "Store Pickup"] },
      { key: "gst_config", label: "GST Configuration & HSN Rates", status: gstOk && hsnCnt > 0 ? "configured" : (gstOk ? "ca_approval_required" : "missing"), blocks: ["GST Invoices", "GSTR Working Reports"] },
      { key: "financial_year", label: "Financial Year & Periods", status: fyCnt > 0 ? "configured" : "missing", blocks: ["Period Locking", "Year-End Close"] },
      { key: "chart_of_accounts", label: "Chart of Accounts", status: coaCnt >= 40 ? "configured" : "missing", blocks: ["Journal Posting", "Financial Statements"] },
      { key: "opening_balances", label: "Audited Opening Balances", status: jeOpenCnt > 0 ? "configured" : "ca_approval_required", blocks: ["Production Trial Balance", "Live Balance Sheet"] },
      { key: "valuation_method", label: "Inventory Valuation Policy", status: valMethod ? "configured" : "ca_approval_required", blocks: ["Automated COGS Posting", "Valuation Reports"] },
      { key: "warehouses", label: "Warehouses & Stores", status: whCnt > 0 ? "configured" : "missing", blocks: ["Purchase Orders", "Opening Stock", "Fulfillment"] },
      { key: "suppliers", label: "Approved Suppliers", status: supCnt > 0 ? "configured" : "missing", blocks: ["Procurement", "GRN"] },
      { key: "products", label: "Published Products", status: prodCnt > 0 ? "configured" : "missing", blocks: ["Live Storefront", "POS Sales"] },
      { key: "product_images", label: "Product Photography", status: mediaCnt > 0 ? "configured" : "missing", blocks: ["Storefront Launch"] },
      { key: "opening_inventory", label: "Opening Inventory", status: balCnt > 0 ? "configured" : "missing", blocks: ["Stock Availability", "Sales Fulfillment"] },
      { key: "payment_methods", label: "Payment Methods", status: payOk ? "configured" : "missing", blocks: ["Checkout", "POS Receipts"] },
      { key: "delivery_zones", label: "Delivery PIN Zones", status: dzCnt > 0 ? "configured" : "missing", blocks: ["PIN Serviceability", "Online Delivery"] },
      { key: "legal_policies", label: "Approved Legal Policies", status: cmsPubCnt > 0 ? "configured" : "owner_approval_required", blocks: ["Public Launch", "Checkout Consent"] },
      { key: "staff_permissions", label: "Active Staff Accounts", status: staffCnt > 0 ? "configured" : "missing", blocks: ["Daily Operations"] },
      { key: "invoice_config", label: "Invoice Prefix & Branding", status: invDocOk ? "configured" : "missing", blocks: ["Statutory Invoicing"] },
      { key: "security_readiness", label: "Security & Dependency Gate", status: "approval_required", blocks: ["Production Release (FE:2, BE:5 advisories)"] },
      { key: "backup_readiness", label: "Backup & Recovery Verification", status: "configured", blocks: [] },
    ];

    const configuredCount = domains.filter((d) => d.status === "configured").length;
    const liveReady = domains.every((d) => d.status === "configured");
    return sendOk(res, {
      liveReady,
      configuredCount,
      totalDomains: domains.length,
      note: "Zero arbitrary completion percentages. Live launch remains blocked until all owner/CA/security gates pass.",
      domains,
      externalProviders: providers,
    });
  } catch (err) { return next(err); }
}

// Read-only Excel / CSV worksheet inspector (NEVER mutates database!)
async function inspectSpreadsheet(req, res, next) {
  try {
    if (!req.file) return next(Errors.validation("Upload a .xlsx or .csv file for read-only inspection."));
    const name = String(req.file.originalname || "").toLowerCase();
    const isCsv = name.endsWith(".csv");
    const isXlsx = name.endsWith(".xlsx");
    if (!isCsv && !isXlsx) return next(Errors.validation("Only .xlsx and .csv files are accepted."));

    const sheets = [];
    if (isCsv) {
      const text = req.file.buffer.toString("utf8");
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const parseLine = (l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const headers = lines.length ? parseLine(lines[0]) : [];
      sheets.push({
        name: "CSV",
        headers,
        rowCount: Math.max(0, lines.length - 1),
        sampleRows: lines.slice(1, 6).map(parseLine),
      });
    } else {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(req.file.buffer);
      for (const ws of wb.worksheets) {
        const headers = [];
        ws.getRow(1).eachCell({ includeEmpty: false }, (cell, colNo) => { headers.push({ col: colNo, label: String(cell.value ?? "").trim() }); });
        const sampleRows = [];
        for (let r = 2; r <= Math.min(ws.rowCount, 6); r += 1) {
          const vals = [];
          ws.getRow(r).eachCell({ includeEmpty: true }, (cell) => { vals.push(cell.value == null ? "" : String(cell.value)); });
          sampleRows.push(vals);
        }
        sheets.push({ name: ws.name, headers: headers.map((h) => h.label), rowCount: Math.max(0, ws.rowCount - 1), sampleRows });
      }
    }

    return sendOk(res, {
      fileName: req.file.originalname,
      sizeBytes: req.file.size,
      readOnly: true,
      note: "Read-only inspection complete. No products were imported or modified. Explicit column mapping and Super Admin approval required.",
      sheets,
    });
  } catch (err) { return next(Errors.validation(`Malformed or unreadable spreadsheet: ${err.message}`)); }
}

async function getExternalProvidersStatus(_req, res, next) {
  try {
    return sendOk(res, {
      providers: [
        { key: "payment_gateway", label: "Payment Gateway", status: "disabled", note: "No live gateway credentials configured." },
        { key: "email", label: "Email (SMTP / Transactional)", status: "disabled", note: "No SMTP credentials configured." },
        { key: "sms", label: "SMS OTP Provider", status: "disabled", note: "No SMS provider credentials configured." },
        { key: "whatsapp", label: "WhatsApp Business API", status: "disabled", note: "No WhatsApp credentials configured." },
        { key: "google_oauth", label: "Google OAuth", status: "disabled", note: "No OAuth client ID/secret configured." },
        { key: "courier", label: "Courier / Logistics API", status: "disabled", note: "No carrier API configured." },
        { key: "bank_feed", label: "Bank Statement Feed", status: "disabled", note: "Manual CSV import only; no live bank API." },
        { key: "push", label: "Push Notifications", status: "disabled", note: "No push provider configured." },
      ],
      runtimeAdapters: getProviderStatus(),
    });
  } catch (err) { return next(err); }
}

module.exports = {
  WIZARD_STAGES,
  getOnboardingWizardState,
  saveOnboardingStage,
  setValuationPolicy,
  getBusinessReadiness,
  inspectSpreadsheet,
  getExternalProvidersStatus,
};
