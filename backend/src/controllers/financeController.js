/**
 * Phase 2E Accounting, Finance, Cash/Bank, Expenses, AR/AP, Bank Recon & Outbox Controller.
 */
const { withTransaction, sequelize } = require("../config/database");
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");
const { sendOk } = require("../utils/response");
const { recordAudit } = require("../services/auditService");
const { calculateLineGst } = require("../services/gstTaxService");
const {
  ensureStandardCoa,
  postJournalEntry,
  reverseJournalEntry,
  getSystemAccountId,
} = require("../services/accountingService");
const { runAccountingOutboxWorker } = require("../services/workersService");

// ---- CHART OF ACCOUNTS ----
async function listChartOfAccounts(_req, res, next) {
  try {
    const [rows] = await sequelize.query("SELECT * FROM chart_of_accounts ORDER BY account_code ASC");
    return sendOk(res, { accounts: rows });
  } catch (err) { return next(err); }
}

async function initStandardCoa(req, res, next) {
  try {
    await withTransaction(async (t) => {
      await ensureStandardCoa(sequelize, t);
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "coa.initialized", entityType: "chart_of_accounts", entityId: "standard", requestId: res.locals.requestId, ipAddress: req.ip }, { transaction: t });
    });
    const [rows] = await sequelize.query("SELECT * FROM chart_of_accounts ORDER BY account_code ASC");
    return sendOk(res, { accounts: rows });
  } catch (err) { return next(err); }
}

async function createCoaAccount(req, res, next) {
  try {
    const { accountCode, name, accountType, normalBalance, parentId, isCurrent, description } = req.body;
    if (!accountCode || !name || !accountType || !normalBalance) {
      return next(Errors.validation("accountCode, name, accountType, and normalBalance are required."));
    }
    const id = newId();
    await withTransaction(async (t) => {
      await sequelize.query(
        `INSERT INTO chart_of_accounts (id, account_code, name, account_type, normal_balance, parent_id, is_system, is_control, is_current, description, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, String(accountCode).trim(), String(name).trim(), accountType, normalBalance, parentId || null, isCurrent === false ? 0 : 1, description || null], transaction: t }
      );
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "coa.created", entityType: "chart_of_accounts", entityId: id, requestId: res.locals.requestId, after: { accountCode, name, accountType }, ipAddress: req.ip }, { transaction: t });
    });
    const [[row]] = await sequelize.query("SELECT * FROM chart_of_accounts WHERE id = ?", { replacements: [id] });
    return sendOk(res, { account: row }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- FINANCIAL YEARS & PERIODS ----
async function listPeriods(_req, res, next) {
  try {
    const [years] = await sequelize.query("SELECT * FROM financial_years ORDER BY start_date DESC");
    const [periods] = await sequelize.query("SELECT * FROM accounting_periods ORDER BY start_date DESC");
    return sendOk(res, { financialYears: years, periods });
  } catch (err) { return next(err); }
}

async function createFinancialYear(req, res, next) {
  try {
    const { code, label, startDate, endDate, periods = [] } = req.body;
    if (!code || !label || !startDate || !endDate) return next(Errors.validation("code, label, startDate, endDate are required."));
    const fyId = newId();
    await withTransaction(async (t) => {
      await sequelize.query(
        `INSERT INTO financial_years (id, code, label, start_date, end_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'open', NOW(3), NOW(3))`,
        { replacements: [fyId, String(code).trim(), String(label).trim(), startDate, endDate], transaction: t }
      );
      for (const p of periods) {
        await sequelize.query(
          `INSERT INTO accounting_periods (id, financial_year_id, code, label, start_date, end_date, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'open', NOW(3), NOW(3))`,
          { replacements: [newId(), fyId, String(p.code), String(p.label), p.startDate, p.endDate], transaction: t }
        );
      }
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "fy.created", entityType: "financial_year", entityId: fyId, requestId: res.locals.requestId, after: { code, startDate, endDate }, ipAddress: req.ip }, { transaction: t });
    });
    const [[fy]] = await sequelize.query("SELECT * FROM financial_years WHERE id = ?", { replacements: [fyId] });
    return sendOk(res, { financialYear: fy }, { status: 201 });
  } catch (err) { return next(err); }
}

async function setPeriodStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!["open", "locked", "closed"].includes(status)) return next(Errors.validation("Invalid period status."));
    const id = req.params.id;
    await withTransaction(async (t) => {
      const [[p]] = await sequelize.query("SELECT * FROM accounting_periods WHERE id = ? FOR UPDATE", { replacements: [id], transaction: t });
      if (!p) throw Errors.notFound("Accounting period not found.");
      const extraCol = status === "open"
        ? "reopened_by = ?, reopened_at = NOW(3)"
        : "locked_by = ?, locked_at = NOW(3)";
      await sequelize.query(`UPDATE accounting_periods SET status = ?, ${extraCol}, updated_at = NOW(3) WHERE id = ?`, { replacements: [status, req.auth.user.id, id], transaction: t });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: `period.${status}`, entityType: "accounting_period", entityId: id, requestId: res.locals.requestId, before: { status: p.status }, after: { status }, ipAddress: req.ip }, { transaction: t });
    });
    const [[updated]] = await sequelize.query("SELECT * FROM accounting_periods WHERE id = ?", { replacements: [id] });
    return sendOk(res, { period: updated });
  } catch (err) { return next(err); }
}

// ---- JOURNALS ----
async function listJournals(req, res, next) {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const [journals] = await sequelize.query("SELECT * FROM journal_entries ORDER BY posting_date DESC, created_at DESC LIMIT ?", { replacements: [limit] });
    const ids = journals.map((j) => j.id);
    let lines = [];
    if (ids.length) {
      const [lr] = await sequelize.query(
        `SELECT jl.*, coa.account_code, coa.name AS account_name
         FROM journal_lines jl JOIN chart_of_accounts coa ON coa.id = jl.account_id
         WHERE jl.journal_id IN (:ids) ORDER BY jl.created_at ASC`,
        { replacements: { ids } }
      );
      lines = lr;
    }
    const grouped = {};
    for (const l of lines) { (grouped[l.journal_id] = grouped[l.journal_id] || []).push(l); }
    return sendOk(res, { journals: journals.map((j) => ({ ...j, lines: grouped[j.id] || [] })) });
  } catch (err) { return next(err); }
}

async function createJournal(req, res, next) {
  try {
    const { reference, idempotencyKey, voucherType, transactionDate, postingDate, description, lines } = req.body;
    const out = await withTransaction(async (t) => {
      const j = await postJournalEntry(sequelize, t, {
        reference,
        idempotencyKey,
        voucherType: voucherType || "journal",
        transactionDate,
        postingDate,
        sourceModule: "manual",
        description,
        lines,
        createdBy: req.auth.user.id,
        approvedBy: req.auth.user.id,
      });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "journal.posted", entityType: "journal_entry", entityId: j.id, requestId: res.locals.requestId, after: { reference: j.reference, duplicate: j.duplicate }, ipAddress: req.ip }, { transaction: t });
      return j;
    });
    return sendOk(res, { journal: out }, { status: out.duplicate ? 200 : 201 });
  } catch (err) { return next(err); }
}

async function reverseJournal(req, res, next) {
  try {
    const out = await withTransaction(async (t) => {
      const rev = await reverseJournalEntry(sequelize, t, {
        journalId: req.params.id,
        reason: req.body?.reason,
        createdBy: req.auth.user.id,
        reversalDate: req.body?.reversalDate,
      });
      await recordAudit({ actorUserId: req.auth.user.id, actorRole: req.auth.access.roles[0], action: "journal.reversed", entityType: "journal_entry", entityId: req.params.id, requestId: res.locals.requestId, after: { reversalId: rev.id }, ipAddress: req.ip }, { transaction: t });
      return rev;
    });
    return sendOk(res, { reversal: out }, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- ACCOUNTING OUTBOX ADMIN ----
async function listOutboxEvents(req, res, next) {
  try {
    const status = req.query.status || null;
    const where = status ? "WHERE status = ?" : "";
    const [events] = await sequelize.query(
      `SELECT * FROM accounting_event_outbox ${where} ORDER BY created_at DESC LIMIT 100`,
      { replacements: status ? [status] : [] }
    );
    const [counts] = await sequelize.query("SELECT status, COUNT(*) AS cnt FROM accounting_event_outbox GROUP BY status");
    return sendOk(res, { events, counts });
  } catch (err) { return next(err); }
}

async function triggerOutboxWorker(req, res, next) {
  try {
    const eventIds = Array.isArray(req.body?.eventIds) ? req.body.eventIds : null;
    const result = await runAccountingOutboxWorker(sequelize, { workerId: `admin-${req.auth.user.id.slice(0, 8)}`, onlyEventIds: eventIds });
    return sendOk(res, { result });
  } catch (err) { return next(err); }
}

async function retryOutboxEvent(req, res, next) {
  try {
    const id = req.params.id;
    await sequelize.query(
      "UPDATE accounting_event_outbox SET status = 'pending', next_retry_at = NULL, attempts = 0, locked_by = NULL, locked_at = NULL, updated_at = NOW(3) WHERE id = ?",
      { replacements: [id] }
    );
    const result = await runAccountingOutboxWorker(sequelize, { workerId: `retry-${req.auth.user.id.slice(0, 8)}`, onlyEventIds: [id] });
    return sendOk(res, { result });
  } catch (err) { return next(err); }
}

// ---- CASH & BANK ACCOUNTS ----
async function listCashBankAccounts(_req, res, next) {
  try {
    const [rows] = await sequelize.query(
      `SELECT cba.*, coa.account_code, coa.name AS coa_name
       FROM cash_bank_accounts cba JOIN chart_of_accounts coa ON coa.id = cba.coa_account_id
       WHERE cba.status != 'archived' ORDER BY cba.code ASC`
    );
    return sendOk(res, { accounts: rows });
  } catch (err) { return next(err); }
}

async function createCashBankAccount(req, res, next) {
  try {
    const { code, name, accountKind, coaAccountId, bankName, accountNumberMasked, ifscCode, allowOverdraft, openingBalancePaise = 0, openingDate } = req.body;
    if (!code || !name || !accountKind) return next(Errors.validation("code, name, and accountKind are required."));
    const openAmt = Math.round(Number(openingBalancePaise || 0));
    if (openAmt < 0 && !allowOverdraft) return next(Errors.validation("Negative opening balance requires allowOverdraft."));

    const id = newId();
    await withTransaction(async (t) => {
      let coaId = coaAccountId;
      if (!coaId) {
        const keyMap = { cash: "CASH_IN_HAND", bank: "BANK_ACCOUNTS", upi_clearing: "UPI_CLEARING", card_clearing: "CARD_CLEARING", gateway_clearing: "GATEWAY_CLEARING" };
        coaId = await getSystemAccountId(sequelize, keyMap[accountKind] || "CASH_IN_HAND", t);
      }
      await sequelize.query(
        `INSERT INTO cash_bank_accounts (id, code, name, account_kind, coa_account_id, bank_name, account_number_masked, ifsc_code, allow_overdraft, opening_balance_paise, current_balance_paise, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, String(code).trim().toUpperCase(), String(name).trim(), accountKind, coaId, bankName || null, accountNumberMasked || null, ifscCode || null, allowOverdraft ? 1 : 0, openAmt, openAmt], transaction: t }
      );
      if (openAmt > 0) {
        const j = await postJournalEntry(sequelize, t, {
          reference: `OB-${String(code).toUpperCase()}-${id.slice(0, 4).toUpperCase()}`,
          idempotencyKey: `cb-opening:${id}`,
          voucherType: "opening",
          transactionDate: openingDate || new Date().toISOString().slice(0, 10),
          sourceModule: "cash_bank",
          sourceId: id,
          description: `Opening balance for ${name}`,
          lines: [
            { accountId: coaId, debitPaise: openAmt },
            { systemKey: "OWNER_CAPITAL", creditPaise: openAmt },
          ],
          createdBy: req.auth.user.id,
          approvedBy: req.auth.user.id,
        });
        await sequelize.query(
          `INSERT INTO cash_bank_transactions (id, account_id, txn_type, direction, amount_paise, balance_after_paise, journal_id, reference, txn_date, description, created_by, created_at)
           VALUES (?, ?, 'opening', 'in', ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
          { replacements: [newId(), id, openAmt, openAmt, j.id, j.reference, openingDate || new Date().toISOString().slice(0, 10), `Opening balance`, req.auth.user.id], transaction: t }
        );
      }
    });
    const [[row]] = await sequelize.query("SELECT * FROM cash_bank_accounts WHERE id = ?", { replacements: [id] });
    return sendOk(res, { account: row }, { status: 201 });
  } catch (err) { return next(err); }
}

async function transferCashBank(req, res, next) {
  try {
    const { fromAccountId, toAccountId, amountPaise, txnDate, reference, description } = req.body;
    const amt = Math.round(Number(amountPaise || 0));
    if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || amt <= 0) {
      return next(Errors.validation("Valid distinct fromAccountId, toAccountId, and positive amountPaise are required."));
    }
    const result = await withTransaction(async (t) => {
      const [[from]] = await sequelize.query("SELECT * FROM cash_bank_accounts WHERE id = ? FOR UPDATE", { replacements: [fromAccountId], transaction: t });
      const [[to]] = await sequelize.query("SELECT * FROM cash_bank_accounts WHERE id = ? FOR UPDATE", { replacements: [toAccountId], transaction: t });
      if (!from || !to) throw Errors.notFound("Cash/Bank account not found.");
      const newFromBal = Number(from.current_balance_paise) - amt;
      if (newFromBal < 0 && !from.allow_overdraft) {
        throw Errors.conflict(`Insufficient balance in ${from.name}. Negative cash/overdraft blocked.`);
      }
      const newToBal = Number(to.current_balance_paise) + amt;
      const dt = txnDate || new Date().toISOString().slice(0, 10);
      const j = await postJournalEntry(sequelize, t, {
        reference: reference || `CON-${Date.now()}-${newId().slice(0, 4).toUpperCase()}`,
        idempotencyKey: reference ? `contra:${reference}` : null,
        voucherType: "contra",
        transactionDate: dt,
        sourceModule: "cash_bank_transfer",
        sourceId: `${from.id}->${to.id}`,
        description: description || `Transfer ${from.name} -> ${to.name}`,
        lines: [
          { accountId: to.coa_account_id, debitPaise: amt },
          { accountId: from.coa_account_id, creditPaise: amt },
        ],
        createdBy: req.auth.user.id,
        approvedBy: req.auth.user.id,
      });
      await sequelize.query("UPDATE cash_bank_accounts SET current_balance_paise = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [newFromBal, from.id], transaction: t });
      await sequelize.query("UPDATE cash_bank_accounts SET current_balance_paise = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [newToBal, to.id], transaction: t });
      await sequelize.query(
        `INSERT INTO cash_bank_transactions (id, account_id, txn_type, direction, amount_paise, balance_after_paise, journal_id, reference, txn_date, description, created_by, created_at)
         VALUES (?, ?, 'transfer_out', 'out', ?, ?, ?, ?, ?, ?, ?, NOW(3)), (?, ?, 'transfer_in', 'in', ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
        { replacements: [newId(), from.id, amt, newFromBal, j.id, j.reference, dt, `Transfer to ${to.name}`, req.auth.user.id, newId(), to.id, amt, newToBal, j.id, j.reference, dt, `Transfer from ${from.name}`, req.auth.user.id], transaction: t }
      );
      return { journal: j, fromBalancePaise: newFromBal, toBalancePaise: newToBal };
    });
    return sendOk(res, result, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- EXPENSES & OTHER INCOME ----
async function listExpenses(_req, res, next) {
  try {
    const [categories] = await sequelize.query("SELECT * FROM expense_categories ORDER BY name ASC");
    const [expenses] = await sequelize.query(
      `SELECT e.*, ec.name AS category_name, cba.name AS account_name
       FROM expenses e JOIN expense_categories ec ON ec.id = e.category_id JOIN cash_bank_accounts cba ON cba.id = e.payment_account_id
       ORDER BY e.expense_date DESC LIMIT 100`
    );
    return sendOk(res, { categories, expenses });
  } catch (err) { return next(err); }
}

async function createExpenseCategory(req, res, next) {
  try {
    const { code, name, coaAccountId, parentId } = req.body;
    if (!code || !name) return next(Errors.validation("code and name are required."));
    const id = newId();
    await withTransaction(async (t) => {
      const coaId = coaAccountId || await getSystemAccountId(sequelize, "OPEX_GENERAL", t);
      await sequelize.query(
        `INSERT INTO expense_categories (id, code, name, parent_id, coa_account_id, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', NOW(3), NOW(3))`,
        { replacements: [id, String(code).trim().toUpperCase(), String(name).trim(), parentId || null, coaId], transaction: t }
      );
    });
    const [[row]] = await sequelize.query("SELECT * FROM expense_categories WHERE id = ?", { replacements: [id] });
    return sendOk(res, { category: row }, { status: 201 });
  } catch (err) { return next(err); }
}

async function recordExpense(req, res, next) {
  try {
    const { reference, categoryId, paymentAccountId, vendorName, expenseDate, taxablePaise, gstRateBps = 0, isInterState = false, description, isRecurring = false, recurrenceRule = null } = req.body;
    const baseAmt = Math.round(Number(taxablePaise || 0));
    if (!categoryId || !paymentAccountId || baseAmt <= 0 || !description) {
      return next(Errors.validation("categoryId, paymentAccountId, positive taxablePaise, and description are required."));
    }
    const gst = calculateLineGst({
      grossPaise: baseAmt,
      taxMode: Number(gstRateBps) > 0 ? "exclusive" : "unconfigured",
      rateBps: Number(gstRateBps),
      isInterState: Boolean(isInterState),
    });

    const out = await withTransaction(async (t) => {
      const [[cat]] = await sequelize.query("SELECT * FROM expense_categories WHERE id = ? LIMIT 1", { replacements: [categoryId], transaction: t });
      const [[acct]] = await sequelize.query("SELECT * FROM cash_bank_accounts WHERE id = ? FOR UPDATE", { replacements: [paymentAccountId], transaction: t });
      if (!cat || !acct) throw Errors.notFound("Expense category or payment account not found.");

      const newBal = Number(acct.current_balance_paise) - gst.lineTotalPaise;
      if (newBal < 0 && !acct.allow_overdraft) throw Errors.conflict(`Insufficient funds in ${acct.name}.`);

      const id = newId();
      const ref = reference || `EXP-${Date.now()}-${id.slice(0, 4).toUpperCase()}`;
      const dt = expenseDate || new Date().toISOString().slice(0, 10);
      const lines = [
        { accountId: cat.coa_account_id, debitPaise: gst.taxablePaise, description },
        { accountId: acct.coa_account_id, creditPaise: gst.lineTotalPaise, description: `Paid from ${acct.name}` },
      ];
      if (gst.cgstPaise > 0) lines.push({ systemKey: "INPUT_CGST", debitPaise: gst.cgstPaise });
      if (gst.sgstPaise > 0) lines.push({ systemKey: "INPUT_SGST", debitPaise: gst.sgstPaise });
      if (gst.igstPaise > 0) lines.push({ systemKey: "INPUT_IGST", debitPaise: gst.igstPaise });

      const j = await postJournalEntry(sequelize, t, {
        reference: `JV-${ref}`,
        idempotencyKey: `expense:${ref}`,
        voucherType: "payment",
        transactionDate: dt,
        sourceModule: "expense",
        sourceId: id,
        description,
        lines,
        createdBy: req.auth.user.id,
        approvedBy: req.auth.user.id,
      });

      await sequelize.query(
        `INSERT INTO expenses (id, reference, category_id, payment_account_id, vendor_name, expense_date, taxable_paise, gst_rate_bps, gst_paise, total_paise, is_inter_state, description, is_recurring, recurrence_rule, journal_id, status, created_by, approved_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, NOW(3), NOW(3))`,
        { replacements: [id, ref, categoryId, paymentAccountId, vendorName || null, dt, gst.taxablePaise, Number(gstRateBps), gst.taxPaise, gst.lineTotalPaise, isInterState ? 1 : 0, description, isRecurring ? 1 : 0, recurrenceRule, j.id, req.auth.user.id, req.auth.user.id], transaction: t }
      );
      await sequelize.query("UPDATE cash_bank_accounts SET current_balance_paise = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [newBal, acct.id], transaction: t });
      await sequelize.query(
        `INSERT INTO cash_bank_transactions (id, account_id, txn_type, direction, amount_paise, balance_after_paise, journal_id, reference, txn_date, description, created_by, created_at)
         VALUES (?, ?, 'expense', 'out', ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
        { replacements: [newId(), acct.id, gst.lineTotalPaise, newBal, j.id, ref, dt, description.slice(0, 255), req.auth.user.id], transaction: t }
      );
      return { id, reference: ref, totalPaise: gst.lineTotalPaise, gstPaise: gst.taxPaise, journal: j, balanceAfterPaise: newBal };
    });
    return sendOk(res, { expense: out }, { status: 201 });
  } catch (err) { return next(err); }
}

async function reverseExpense(req, res, next) {
  try {
    const id = req.params.id;
    const out = await withTransaction(async (t) => {
      const [[exp]] = await sequelize.query("SELECT * FROM expenses WHERE id = ? FOR UPDATE", { replacements: [id], transaction: t });
      if (!exp) throw Errors.notFound("Expense not found.");
      if (exp.status === "reversed") throw Errors.conflict("Expense already reversed.");
      const rev = await reverseJournalEntry(sequelize, t, { journalId: exp.journal_id, reason: req.body?.reason || "Expense reversal", createdBy: req.auth.user.id });
      const [[acct]] = await sequelize.query("SELECT * FROM cash_bank_accounts WHERE id = ? FOR UPDATE", { replacements: [exp.payment_account_id], transaction: t });
      const newBal = Number(acct.current_balance_paise) + Number(exp.total_paise);
      await sequelize.query("UPDATE cash_bank_accounts SET current_balance_paise = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [newBal, acct.id], transaction: t });
      await sequelize.query("UPDATE expenses SET status = 'reversed', reversal_journal_id = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [rev.id, id], transaction: t });
      return { reversal: rev, restoredBalancePaise: newBal };
    });
    return sendOk(res, out);
  } catch (err) { return next(err); }
}

// ---- PARTY LEDGER (AR / AP) & PAYMENT ALLOCATION ----
async function listPartyLedger(req, res, next) {
  try {
    const partyType = req.query.partyType === "supplier" ? "supplier" : "customer";
    const [entries] = await sequelize.query(
      "SELECT * FROM party_ledger_entries WHERE party_type = ? ORDER BY doc_date DESC, created_at DESC LIMIT 200",
      { replacements: [partyType] }
    );
    // Configurable ageing buckets
    const today = Date.now();
    const buckets = { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0 };
    for (const e of entries) {
      if (e.entry_type !== "invoice" || e.status === "settled" || e.status === "reversed") continue;
      const out = Number(e.outstanding_paise || 0);
      const refDate = e.due_date || e.doc_date;
      const days = Math.floor((today - new Date(refDate).getTime()) / 86400000);
      if (days <= 0) buckets.current += out;
      else if (days <= 30) buckets.d1_30 += out;
      else if (days <= 60) buckets.d31_60 += out;
      else if (days <= 90) buckets.d61_90 += out;
      else buckets.d90_plus += out;
    }
    return sendOk(res, { partyType, entries, ageing: buckets });
  } catch (err) { return next(err); }
}

async function allocatePartyPayment(req, res, next) {
  try {
    const { sourceEntryId, targetEntryId, amountPaise } = req.body;
    const amt = Math.round(Number(amountPaise || 0));
    if (!sourceEntryId || !targetEntryId || amt <= 0) {
      return next(Errors.validation("sourceEntryId, targetEntryId, and positive amountPaise are required."));
    }
    const out = await withTransaction(async (t) => {
      const [[src]] = await sequelize.query("SELECT * FROM party_ledger_entries WHERE id = ? FOR UPDATE", { replacements: [sourceEntryId], transaction: t });
      const [[tgt]] = await sequelize.query("SELECT * FROM party_ledger_entries WHERE id = ? FOR UPDATE", { replacements: [targetEntryId], transaction: t });
      if (!src || !tgt) throw Errors.notFound("Party ledger entry not found.");
      if (src.party_type !== tgt.party_type || src.party_id !== tgt.party_id) {
        throw Errors.conflict("Cannot allocate payment across different parties.");
      }
      if (amt > Number(src.outstanding_paise) || amt > Number(tgt.outstanding_paise)) {
        throw Errors.conflict("Allocation exceeds eligible outstanding amount.");
      }
      const id = newId();
      await sequelize.query(
        "INSERT INTO payment_allocations (id, source_entry_id, target_entry_id, amount_paise, created_by, created_at) VALUES (?, ?, ?, ?, ?, NOW(3))",
        { replacements: [id, src.id, tgt.id, amt, req.auth.user.id], transaction: t }
      );
      const upd = async (row) => {
        const alloc = Number(row.allocated_paise) + amt;
        const remain = Number(row.outstanding_paise) - amt;
        const st = remain === 0 ? "settled" : "partial";
        await sequelize.query("UPDATE party_ledger_entries SET allocated_paise = ?, outstanding_paise = ?, status = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [alloc, remain, st, row.id], transaction: t });
        return { allocatedPaise: alloc, outstandingPaise: remain, status: st };
      };
      return { allocationId: id, source: await upd(src), target: await upd(tgt) };
    });
    return sendOk(res, out, { status: 201 });
  } catch (err) { return next(err); }
}

// ---- BANK RECONCILIATION ----
async function createBankReconPeriod(req, res, next) {
  try {
    const { cashBankAccountId, periodStart, periodEnd, openingBalancePaise, closingStatementPaise, lines = [] } = req.body;
    if (!cashBankAccountId || !periodStart || !periodEnd) return next(Errors.validation("cashBankAccountId, periodStart, periodEnd required."));
    const id = newId();
    await withTransaction(async (t) => {
      await sequelize.query(
        `INSERT INTO bank_reconciliation_periods (id, cash_bank_account_id, period_start, period_end, opening_balance_paise, closing_statement_paise, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', NOW(3), NOW(3))`,
        { replacements: [id, cashBankAccountId, periodStart, periodEnd, Math.round(Number(openingBalancePaise || 0)), Math.round(Number(closingStatementPaise || 0))], transaction: t }
      );
      for (const l of lines) {
        await sequelize.query(
          `INSERT IGNORE INTO bank_statement_lines (id, recon_period_id, external_ref, txn_date, description, direction, amount_paise, match_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unmatched', NOW(3), NOW(3))`,
          { replacements: [newId(), id, l.externalRef || null, l.txnDate, String(l.description || "").slice(0, 255), l.direction === "out" ? "out" : "in", Math.round(Number(l.amountPaise || 0))], transaction: t }
        );
      }
    });
    const [stmtLines] = await sequelize.query("SELECT * FROM bank_statement_lines WHERE recon_period_id = ?", { replacements: [id] });
    return sendOk(res, { reconciliationId: id, lines: stmtLines }, { status: 201 });
  } catch (err) { return next(err); }
}

async function matchBankLine(req, res, next) {
  try {
    const { cashBankTxnId } = req.body;
    const lineId = req.params.id;
    await withTransaction(async (t) => {
      const [[line]] = await sequelize.query("SELECT * FROM bank_statement_lines WHERE id = ? FOR UPDATE", { replacements: [lineId], transaction: t });
      const [[txn]] = await sequelize.query("SELECT * FROM cash_bank_transactions WHERE id = ? FOR UPDATE", { replacements: [cashBankTxnId], transaction: t });
      if (!line || !txn) throw Errors.notFound("Statement line or book transaction not found.");
      if (Number(line.amount_paise) !== Number(txn.amount_paise) || line.direction !== txn.direction) {
        throw Errors.conflict("Amount or direction mismatch between statement line and book transaction.");
      }
      await sequelize.query("UPDATE bank_statement_lines SET match_status = 'matched', matched_txn_id = ?, updated_at = NOW(3) WHERE id = ?", { replacements: [txn.id, line.id], transaction: t });
      await sequelize.query("UPDATE cash_bank_transactions SET reconciled = 1 WHERE id = ?", { replacements: [txn.id], transaction: t });
    });
    return sendOk(res, { matched: true, lineId, cashBankTxnId });
  } catch (err) { return next(err); }
}

module.exports = {
  listChartOfAccounts,
  initStandardCoa,
  createCoaAccount,
  listPeriods,
  createFinancialYear,
  setPeriodStatus,
  listJournals,
  createJournal,
  reverseJournal,
  listOutboxEvents,
  triggerOutboxWorker,
  retryOutboxEvent,
  listCashBankAccounts,
  createCashBankAccount,
  transferCashBank,
  listExpenses,
  createExpenseCategory,
  recordExpense,
  reverseExpense,
  listPartyLedger,
  allocatePartyPayment,
  createBankReconPeriod,
  matchBankLine,
};
