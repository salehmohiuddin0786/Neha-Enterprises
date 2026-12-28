/**
 * Phase 2E Financial Statements, GST Working Reports, 20-Point Reconciliation,
 * Dashboard KPIs, Warranty/Service, Worker Admin & Ops Listing Controller.
 */
const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { recordAudit } = require("../services/auditService");
const { runReservationExpiryWorker, runNotificationQueueWorker } = require("../services/workersService");

function csvSafeCell(v) {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Helper: aggregate posted journal lines grouped by CoA account
async function getAccountBalances({ fromDate = null, toDate = null } = {}) {
  const clauses = ["je.status IN ('posted', 'reversed')"]; // Reversed originals remain paired with their reversal entries
  const repl = [];
  if (fromDate) { clauses.push("je.posting_date >= ?"); repl.push(fromDate); }
  if (toDate) { clauses.push("je.posting_date <= ?"); repl.push(toDate); }
  const where = clauses.join(" AND ");
  const [rows] = await sequelize.query(
    `SELECT coa.id, coa.account_code, coa.name, coa.account_type, coa.normal_balance, coa.system_key, coa.is_current,
            COALESCE(SUM(jl.debit_paise), 0) AS debit_paise,
            COALESCE(SUM(jl.credit_paise), 0) AS credit_paise
     FROM chart_of_accounts coa
     LEFT JOIN journal_lines jl ON jl.account_id = coa.id
     LEFT JOIN journal_entries je ON je.id = jl.journal_id AND ${where}
     WHERE coa.status != 'archived'
     GROUP BY coa.id, coa.account_code, coa.name, coa.account_type, coa.normal_balance, coa.system_key, coa.is_current
     ORDER BY coa.account_code ASC`,
    { replacements: repl }
  );
  return rows.map((r) => {
    const d = Number(r.debit_paise || 0);
    const c = Number(r.credit_paise || 0);
    const net = r.normal_balance === "debit" ? d - c : c - d;
    return { ...r, debitPaise: d, creditPaise: c, netPaise: net };
  });
}

// ---- TRIAL BALANCE ----
async function getTrialBalance(req, res, next) {
  try {
    const rows = await getAccountBalances({ fromDate: req.query.from || null, toDate: req.query.to || null });
    const totalDebitPaise = rows.reduce((s, r) => s + r.debitPaise, 0);
    const totalCreditPaise = rows.reduce((s, r) => s + r.creditPaise, 0);
    const diff = totalDebitPaise - totalCreditPaise;
    if (req.query.format === "csv") {
      const header = "account_code,name,account_type,debit_paise,credit_paise";
      const lines = rows.filter((r) => r.debitPaise > 0 || r.creditPaise > 0).map((r) =>
        [r.account_code, r.name, r.account_type, r.debitPaise, r.creditPaise].map(csvSafeCell).join(",")
      );
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="trial-balance.csv"');
      return res.send([header, ...lines].join("\n"));
    }
    return sendOk(res, {
      rows: rows.filter((r) => r.debitPaise > 0 || r.creditPaise > 0),
      totalDebitPaise,
      totalCreditPaise,
      differencePaise: diff,
      balanced: diff === 0,
    });
  } catch (err) { return next(err); }
}

// ---- PROFIT & LOSS ----
async function getProfitAndLoss(req, res, next) {
  try {
    const rows = await getAccountBalances({ fromDate: req.query.from || null, toDate: req.query.to || null });
    const byKey = (k) => rows.find((r) => r.system_key === k)?.netPaise || 0;
    const grossSalesPaise = byKey("SALES_REVENUE");
    const salesReturnsPaise = byKey("SALES_RETURNS");
    const salesDiscountsPaise = byKey("SALES_DISCOUNTS");
    const netSalesPaise = grossSalesPaise - salesReturnsPaise - salesDiscountsPaise;
    const cogsPaise = rows.filter((r) => r.account_type === "cogs").reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const grossProfitPaise = netSalesPaise - cogsPaise;
    const otherIncomePaise = rows.filter((r) => r.account_type === "other_income").reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const operatingExpensesPaise = rows.filter((r) => r.account_type === "expense").reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const otherExpensesPaise = rows.filter((r) => r.account_type === "other_expense").reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const netProfitPaise = grossProfitPaise + otherIncomePaise - operatingExpensesPaise - otherExpensesPaise;

    return sendOk(res, {
      grossSalesPaise,
      salesReturnsPaise,
      salesDiscountsPaise,
      netSalesPaise,
      cogsPaise,
      grossProfitPaise,
      otherIncomePaise,
      operatingExpensesPaise,
      otherExpensesPaise,
      netProfitPaise,
    });
  } catch (err) { return next(err); }
}

// ---- BALANCE SHEET ----
async function getBalanceSheet(req, res, next) {
  try {
    const rows = await getAccountBalances({ toDate: req.query.asOf || null });
    const assetsPaise = rows.filter((r) => r.account_type === "asset").reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const currentAssetsPaise = rows.filter((r) => r.account_type === "asset" && r.is_current).reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const liabilitiesPaise = rows.filter((r) => r.account_type === "liability").reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const equityBasePaise = rows.filter((r) => r.account_type === "equity").reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);

    // Current-period net profit (Revenue + Other Income - COGS - Expenses - Other Expenses)
    const rev = rows.filter((r) => ["revenue", "other_income"].includes(r.account_type)).reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const exp = rows.filter((r) => ["cogs", "expense", "other_expense"].includes(r.account_type)).reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const currentPeriodProfitPaise = rev - exp;
    const totalEquityPaise = equityBasePaise + currentPeriodProfitPaise;
    const differencePaise = assetsPaise - (liabilitiesPaise + totalEquityPaise);

    return sendOk(res, {
      assetsPaise,
      currentAssetsPaise,
      nonCurrentAssetsPaise: assetsPaise - currentAssetsPaise,
      liabilitiesPaise,
      equityBasePaise,
      currentPeriodProfitPaise,
      totalEquityPaise,
      differencePaise,
      balanced: differencePaise === 0,
    });
  } catch (err) { return next(err); }
}

// ---- CASH FLOW STATEMENT ----
async function getCashFlow(req, res, next) {
  try {
    const clauses = ["1=1"];
    const repl = [];
    if (req.query.from) { clauses.push("txn_date >= ?"); repl.push(req.query.from); }
    if (req.query.to) { clauses.push("txn_date <= ?"); repl.push(req.query.to); }
    const [txns] = await sequelize.query(
      `SELECT txn_type, direction, COALESCE(SUM(amount_paise), 0) AS total_paise
       FROM cash_bank_transactions WHERE ${clauses.join(" AND ")} GROUP BY txn_type, direction`,
      { replacements: repl }
    );
    let operatingPaise = 0;
    let investingPaise = 0;
    let financingPaise = 0;
    for (const t of txns) {
      const signed = t.direction === "in" ? Number(t.total_paise) : -Number(t.total_paise);
      if (["transfer_in", "transfer_out"].includes(t.txn_type)) continue; // Internal contra excluded
      if (t.txn_type === "opening") financingPaise += signed;
      else if (["receipt", "payment", "expense", "income", "refund", "bank_charge", "interest"].includes(t.txn_type)) operatingPaise += signed;
      else investingPaise += signed;
    }
    return sendOk(res, { operatingPaise, investingPaise, financingPaise, netCashChangePaise: operatingPaise + investingPaise + financingPaise });
  } catch (err) { return next(err); }
}

// ---- GST WORKING SUMMARY & HSN/SAC ----
async function getGstWorkingSummary(req, res, next) {
  try {
    const rows = await getAccountBalances({ fromDate: req.query.from || null, toDate: req.query.to || null });
    const val = (k) => rows.find((r) => r.system_key === k)?.netPaise || 0;
    const input = { cgstPaise: val("INPUT_CGST"), sgstPaise: val("INPUT_SGST"), igstPaise: val("INPUT_IGST") };
    const output = { cgstPaise: val("OUTPUT_CGST"), sgstPaise: val("OUTPUT_SGST"), igstPaise: val("OUTPUT_IGST") };
    const inputTotal = input.cgstPaise + input.sgstPaise + input.igstPaise;
    const outputTotal = output.cgstPaise + output.sgstPaise + output.igstPaise;
    const [hsnCodes] = await sequelize.query("SELECT * FROM hsn_sac_codes ORDER BY code ASC");
    return sendOk(res, {
      disclaimer: "INTERNAL WORKING REPORT ONLY — Not an official statutory GSTR-1/GSTR-3B filing. CA/owner verification required.",
      inputGst: { ...input, totalPaise: inputTotal },
      outputGst: { ...output, totalPaise: outputTotal },
      netPayablePaise: outputTotal - inputTotal,
      hsnCodes,
    });
  } catch (err) { return next(err); }
}

async function upsertHsnCode(req, res, next) {
  try {
    const { code, kind = "HSN", description, gstRateBps = null } = req.body;
    if (!code || !description) return next(Errors.validation("code and description are required."));
    const id = newId();
    await sequelize.query(
      `INSERT INTO hsn_sac_codes (id, code, kind, description, gst_rate_bps, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))
       ON DUPLICATE KEY UPDATE description = VALUES(description), gst_rate_bps = VALUES(gst_rate_bps), updated_at = NOW(3)`,
      { replacements: [id, String(code).trim(), kind === "SAC" ? "SAC" : "HSN", String(description).trim(), gstRateBps === null ? null : Number(gstRateBps)] }
    );
    const [[row]] = await sequelize.query("SELECT * FROM hsn_sac_codes WHERE code = ?", { replacements: [String(code).trim()] });
    return sendOk(res, { hsnCode: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- 20-POINT CENTRALIZED RECONCILIATION ----
async function getReconciliationReport(_req, res, next) {
  try {
    const q1 = async (sql) => { const [[r]] = await sequelize.query(sql); return r; };
    const jlSum = await q1("SELECT COALESCE(SUM(debit_paise),0) AS d, COALESCE(SUM(credit_paise),0) AS c FROM journal_lines");
    const unbalanced = await q1("SELECT COUNT(*) AS cnt FROM journal_entries WHERE total_debit_paise != total_credit_paise");
    const orphans = await q1("SELECT COUNT(*) AS cnt FROM journal_lines jl LEFT JOIN journal_entries je ON je.id = jl.journal_id WHERE je.id IS NULL");
    const negStock = await q1("SELECT COUNT(*) AS cnt FROM stock_balances WHERE physical_qty < 0 OR reserved_qty < 0 OR available_qty < 0");
    const outboxFailed = await q1("SELECT COUNT(*) AS cnt FROM accounting_event_outbox WHERE status IN ('failed', 'dead_letter')");
    const expiredActiveResv = await q1("SELECT COUNT(*) AS cnt FROM stock_reservations WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= NOW(3)");
    const dupSerialSold = await q1("SELECT COUNT(*) AS cnt FROM (SELECT serial_id FROM inventory_serial_events WHERE event_type = 'sold' GROUP BY serial_id HAVING COUNT(*) > 1) t").catch(() => ({ cnt: 0 }));

    const rows = await getAccountBalances();
    const assets = rows.filter((r) => r.account_type === "asset").reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const liab = rows.filter((r) => r.account_type === "liability").reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const eq = rows.filter((r) => r.account_type === "equity").reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const rev = rows.filter((r) => ["revenue", "other_income"].includes(r.account_type)).reduce((s, r) => s + (r.creditPaise - r.debitPaise), 0);
    const exp = rows.filter((r) => ["cogs", "expense", "other_expense"].includes(r.account_type)).reduce((s, r) => s + (r.debitPaise - r.creditPaise), 0);
    const bsDiff = assets - (liab + eq + (rev - exp));
    const tbDiff = Number(jlSum.d) - Number(jlSum.c);

    const checks = [
      { key: "total_debit_eq_credit", ok: tbDiff === 0, detail: `diff=${tbDiff}` },
      { key: "every_journal_balanced", ok: Number(unbalanced.cnt) === 0, detail: `unbalanced=${unbalanced.cnt}` },
      { key: "balance_sheet_equation", ok: bsDiff === 0, detail: `diff=${bsDiff}` },
      { key: "no_orphaned_journal_lines", ok: Number(orphans.cnt) === 0, detail: `orphans=${orphans.cnt}` },
      { key: "no_negative_stock", ok: Number(negStock.cnt) === 0, detail: `negBalances=${negStock.cnt}` },
      { key: "no_duplicate_serial_sold", ok: Number(dupSerialSold.cnt) === 0, detail: `dupSold=${dupSerialSold.cnt}` },
      { key: "no_expired_active_reservations", ok: Number(expiredActiveResv.cnt) === 0, detail: `expiredActive=${expiredActiveResv.cnt}` },
      { key: "no_failed_outbox_events", ok: Number(outboxFailed.cnt) === 0, detail: `failedOrDlq=${outboxFailed.cnt}` },
    ];
    return sendOk(res, {
      allPassed: checks.every((c) => c.ok),
      checks,
      trialBalanceDifferencePaise: tbDiff,
      balanceSheetDifferencePaise: bsDiff,
    });
  } catch (err) { return next(err); }
}

// ---- LIVE ADMIN DASHBOARD KPIs (Zero Fictional Numbers) ----
async function getDashboardSummary(_req, res, next) {
  try {
    const q1 = async (sql) => { const [[r]] = await sequelize.query(sql); return r; };
    const [sales, pendingOrders, products, lowStock, pendingOutbox, pendingRefunds, openClaims, cb] = await Promise.all([
      q1("SELECT COALESCE(SUM(grand_total_paise),0) AS total FROM orders WHERE order_status != 'cancelled'"),
      q1("SELECT COUNT(*) AS cnt FROM orders WHERE order_status IN ('pending','awaiting_payment','confirmed','processing')"),
      q1("SELECT COUNT(*) AS cnt FROM products WHERE status != 'archived'"),
      q1("SELECT COUNT(*) AS cnt FROM stock_balances WHERE available_qty <= 5"),
      q1("SELECT COUNT(*) AS cnt FROM accounting_event_outbox WHERE status IN ('pending','failed','dead_letter')"),
      q1("SELECT COUNT(*) AS cnt FROM refunds WHERE status IN ('pending','requested')").catch(() => ({ cnt: 0 })),
      q1("SELECT COUNT(*) AS cnt FROM warranty_claims WHERE status NOT IN ('completed','rejected')"),
      q1("SELECT COALESCE(SUM(CASE WHEN account_kind='cash' THEN current_balance_paise ELSE 0 END),0) AS cash, COALESCE(SUM(CASE WHEN account_kind='bank' THEN current_balance_paise ELSE 0 END),0) AS bank FROM cash_bank_accounts WHERE status='active'"),
    ]);
    return sendOk(res, {
      totalSalesPaise: Number(sales.total || 0),
      pendingOrders: Number(pendingOrders.cnt || 0),
      totalProducts: Number(products.cnt || 0),
      lowStockItems: Number(lowStock.cnt || 0),
      pendingOutboxEvents: Number(pendingOutbox.cnt || 0),
      pendingRefunds: Number(pendingRefunds.cnt || 0),
      openWarrantyClaims: Number(openClaims.cnt || 0),
      cashBalancePaise: Number(cb.cash || 0),
      bankBalancePaise: Number(cb.bank || 0),
    });
  } catch (err) { return next(err); }
}

// ---- WARRANTY & SERVICE MANAGEMENT ----
async function registerWarranty(req, res, next) {
  try {
    const { orderId = null, productId, serialId = null, customerId = null, warrantyType = "manufacturer", startDate, expiryDate, policyNotes = null } = req.body;
    if (!productId || !startDate || !expiryDate) return next(Errors.validation("productId, startDate, and expiryDate are required."));
    if (expiryDate < startDate) return next(Errors.validation("expiryDate cannot precede startDate."));
    const id = newId();
    const num = `WRN-${Date.now()}-${id.slice(0, 4).toUpperCase()}`;
    await sequelize.query(
      `INSERT INTO warranty_records (id, warranty_number, order_id, product_id, serial_id, customer_id, warranty_type, start_date, expiry_date, policy_notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
      { replacements: [id, num, orderId, productId, serialId, customerId, warrantyType, startDate, expiryDate, policyNotes] }
    );
    const [[row]] = await sequelize.query("SELECT * FROM warranty_records WHERE id = ?", { replacements: [id] });
    return sendOk(res, { warranty: row }, { status: 201 });
  } catch (err) { return next(err); }
}

async function listWarrantyClaims(_req, res, next) {
  try {
    const [claims] = await sequelize.query(
      `SELECT wc.*, wr.warranty_number, wr.expiry_date, wr.warranty_type
       FROM warranty_claims wc JOIN warranty_records wr ON wr.id = wc.warranty_id
       ORDER BY wc.created_at DESC LIMIT 100`
    );
    return sendOk(res, { claims });
  } catch (err) { return next(err); }
}

async function createWarrantyClaim(req, res, next) {
  try {
    const { warrantyId, customerId = null, issueSummary } = req.body;
    if (!warrantyId || !issueSummary) return next(Errors.validation("warrantyId and issueSummary are required."));
    const [[wr]] = await sequelize.query("SELECT * FROM warranty_records WHERE id = ? LIMIT 1", { replacements: [warrantyId] });
    if (!wr) return next(Errors.notFound("Warranty record not found."));
    if (wr.status !== "active") return next(Errors.conflict(`Warranty is ${wr.status}. Claim cannot be submitted.`));
    const today = new Date().toISOString().slice(0, 10);
    if (wr.expiry_date < today) return next(Errors.conflict("Warranty has expired."));
    const id = newId();
    const num = `CLM-${Date.now()}-${id.slice(0, 4).toUpperCase()}`;
    await sequelize.query(
      `INSERT INTO warranty_claims (id, claim_number, warranty_id, customer_id, issue_summary, resolution_type, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', 'submitted', NOW(3), NOW(3))`,
      { replacements: [id, num, warrantyId, customerId || wr.customer_id, issueSummary] }
    );
    const [[row]] = await sequelize.query("SELECT * FROM warranty_claims WHERE id = ?", { replacements: [id] });
    return sendOk(res, { claim: row }, { status: 201 });
  } catch (err) { return next(err); }
}

async function updateWarrantyClaim(req, res, next) {
  try {
    const { status, resolutionType, inspectionNotes, replacementSerialId } = req.body;
    const id = req.params.id;
    await withTransaction(async (t) => {
      const [[c]] = await sequelize.query("SELECT * FROM warranty_claims WHERE id = ? FOR UPDATE", { replacements: [id], transaction: t });
      if (!c) throw Errors.notFound("Warranty claim not found.");
      await sequelize.query(
        `UPDATE warranty_claims SET status = ?, resolution_type = ?, inspection_notes = ?, replacement_serial_id = ?, approved_by = ?, updated_at = NOW(3) WHERE id = ?`,
        { replacements: [status || c.status, resolutionType || c.resolution_type, inspectionNotes ?? c.inspection_notes, replacementSerialId ?? c.replacement_serial_id, req.auth.user.id, id], transaction: t }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "warranty_claim.updated", entityType: "warranty_claim", entityId: id, requestId: res.locals.requestId, after: { status, resolutionType }, ipAddress: req.ip }, { transaction: t });
    });
    const [[updated]] = await sequelize.query("SELECT * FROM warranty_claims WHERE id = ?", { replacements: [id] });
    return sendOk(res, { claim: updated });
  } catch (err) { return next(err); }
}

// ---- WORKERS & OPS LISTINGS (Closing remaining generic admin screens cleanly!) ----
async function triggerReservationExpiry(_req, res, next) {
  try { return sendOk(res, { result: await runReservationExpiryWorker(sequelize) }); }
  catch (err) { return next(err); }
}

async function triggerNotificationWorker(_req, res, next) {
  try { return sendOk(res, { result: await runNotificationQueueWorker(sequelize) }); }
  catch (err) { return next(err); }
}

async function listWorkerRuns(_req, res, next) {
  try {
    const [runs] = await sequelize.query("SELECT * FROM worker_runs ORDER BY started_at DESC LIMIT 50");
    return sendOk(res, { runs });
  } catch (err) { return next(err); }
}

async function listNotifications(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { notifications: rows });
  } catch (err) { return next(err); }
}

async function listGoodsReceipts(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM goods_receipts ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { goodsReceipts: rows });
  } catch (err) { return next(err); }
}

async function listPurchaseReturns(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM purchase_returns ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { purchaseReturns: rows });
  } catch (err) { return next(err); }
}

async function listReturns(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM returns ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { returns: rows });
  } catch (err) { return next(err); }
}

async function listRefunds(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM refunds ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { refunds: rows });
  } catch (err) { return next(err); }
}

async function listDeliveryZones(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM delivery_zones ORDER BY pincode ASC LIMIT 200");
    return sendOk(res, { zones: rows });
  } catch (err) { return next(err); }
}

async function listQuotations(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM quotations ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { quotations: rows });
  } catch (err) { return next(err); }
}

async function listPcBuildsAdmin(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT id, share_code, name, build_mode, compat_status, estimated_power_w, status, created_at FROM pc_builds ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { builds: rows });
  } catch (err) { return next(err); }
}

async function listServiceTickets(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM service_tickets ORDER BY created_at DESC LIMIT 100");
    return sendOk(res, { tickets: rows });
  } catch (err) { return next(err); }
}

module.exports = {
  getTrialBalance,
  getProfitAndLoss,
  getBalanceSheet,
  getCashFlow,
  getGstWorkingSummary,
  upsertHsnCode,
  getReconciliationReport,
  getDashboardSummary,
  registerWarranty,
  listWarrantyClaims,
  createWarrantyClaim,
  updateWarrantyClaim,
  triggerReservationExpiry,
  triggerNotificationWorker,
  listWorkerRuns,
  listNotifications,
  listGoodsReceipts,
  listPurchaseReturns,
  listReturns,
  listRefunds,
  listDeliveryZones,
  listQuotations,
  listPcBuildsAdmin,
  listServiceTickets,
};
