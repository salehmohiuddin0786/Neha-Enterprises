/**
 * Centralized Double-Entry Accounting Engine, Chart of Accounts & Financial Periods (Phase 2E).
 *
 * Guarantees:
 * - Integer paise strictly (no floating-point arithmetic).
 * - Total Debit === Total Credit on every posted journal entry.
 * - Rejects inactive/missing accounts and locked/closed financial periods.
 * - Idempotent posting via unique `idempotency_key` (never silently duplicates).
 * - Posted journal entries are immutable; corrections use authorized reversal vouchers.
 */
const { Errors } = require("../errors/AppError");
const { newId } = require("../utils/crypto");

// Standard structural Chart of Accounts (ZERO opening balances — owner/CA configurable)
const STANDARD_COA_SEED = [
  { code: "1000", name: "Assets", type: "asset", normal: "debit", sysKey: "GRP_ASSETS", isControl: false, isCurrent: true },
  { code: "1100", name: "Cash in Hand", type: "asset", normal: "debit", sysKey: "CASH_IN_HAND", parent: "1000", isControl: true, isCurrent: true },
  { code: "1110", name: "Bank Accounts", type: "asset", normal: "debit", sysKey: "BANK_ACCOUNTS", parent: "1000", isControl: true, isCurrent: true },
  { code: "1120", name: "UPI Clearing", type: "asset", normal: "debit", sysKey: "UPI_CLEARING", parent: "1000", isControl: false, isCurrent: true },
  { code: "1130", name: "Card Payment Clearing", type: "asset", normal: "debit", sysKey: "CARD_CLEARING", parent: "1000", isControl: false, isCurrent: true },
  { code: "1140", name: "Payment Gateway Clearing", type: "asset", normal: "debit", sysKey: "GATEWAY_CLEARING", parent: "1000", isControl: false, isCurrent: true },
  { code: "1200", name: "Accounts Receivable", type: "asset", normal: "debit", sysKey: "ACCOUNTS_RECEIVABLE", parent: "1000", isControl: true, isCurrent: true },
  { code: "1300", name: "Inventory", type: "asset", normal: "debit", sysKey: "INVENTORY", parent: "1000", isControl: true, isCurrent: true },
  { code: "1310", name: "Damaged / Quality-Hold Inventory", type: "asset", normal: "debit", sysKey: "INVENTORY_DAMAGED", parent: "1000", isControl: false, isCurrent: true },
  { code: "1400", name: "Supplier Advances", type: "asset", normal: "debit", sysKey: "SUPPLIER_ADVANCES", parent: "1000", isControl: false, isCurrent: true },
  { code: "1500", name: "Input GST Receivable", type: "asset", normal: "debit", sysKey: "INPUT_GST", parent: "1000", isControl: true, isCurrent: true },
  { code: "1510", name: "Input CGST", type: "asset", normal: "debit", sysKey: "INPUT_CGST", parent: "1500", isControl: false, isCurrent: true },
  { code: "1520", name: "Input SGST", type: "asset", normal: "debit", sysKey: "INPUT_SGST", parent: "1500", isControl: false, isCurrent: true },
  { code: "1530", name: "Input IGST", type: "asset", normal: "debit", sysKey: "INPUT_IGST", parent: "1500", isControl: false, isCurrent: true },
  { code: "2000", name: "Liabilities", type: "liability", normal: "credit", sysKey: "GRP_LIABILITIES", isControl: false, isCurrent: true },
  { code: "2100", name: "Accounts Payable", type: "liability", normal: "credit", sysKey: "ACCOUNTS_PAYABLE", parent: "2000", isControl: true, isCurrent: true },
  { code: "2110", name: "Goods Received Not Invoiced (GRNI)", type: "liability", normal: "credit", sysKey: "GRNI", parent: "2000", isControl: false, isCurrent: true },
  { code: "2200", name: "Customer Advances", type: "liability", normal: "credit", sysKey: "CUSTOMER_ADVANCES", parent: "2000", isControl: false, isCurrent: true },
  { code: "2210", name: "Customer Refund Liability", type: "liability", normal: "credit", sysKey: "REFUND_LIABILITY", parent: "2000", isControl: false, isCurrent: true },
  { code: "2300", name: "Output GST Payable", type: "liability", normal: "credit", sysKey: "OUTPUT_GST", parent: "2000", isControl: true, isCurrent: true },
  { code: "2310", name: "Output CGST", type: "liability", normal: "credit", sysKey: "OUTPUT_CGST", parent: "2300", isControl: false, isCurrent: true },
  { code: "2320", name: "Output SGST", type: "liability", normal: "credit", sysKey: "OUTPUT_SGST", parent: "2300", isControl: false, isCurrent: true },
  { code: "2330", name: "Output IGST", type: "liability", normal: "credit", sysKey: "OUTPUT_IGST", parent: "2300", isControl: false, isCurrent: true },
  { code: "3000", name: "Equity", type: "equity", normal: "credit", sysKey: "GRP_EQUITY", isControl: false, isCurrent: false },
  { code: "3100", name: "Owner Capital", type: "equity", normal: "credit", sysKey: "OWNER_CAPITAL", parent: "3000", isControl: false, isCurrent: false },
  { code: "3200", name: "Retained Earnings", type: "equity", normal: "credit", sysKey: "RETAINED_EARNINGS", parent: "3000", isControl: false, isCurrent: false },
  { code: "4000", name: "Sales Revenue", type: "revenue", normal: "credit", sysKey: "SALES_REVENUE", isControl: true, isCurrent: true },
  { code: "4100", name: "Sales Returns & Allowances", type: "revenue", normal: "debit", sysKey: "SALES_RETURNS", parent: "4000", isControl: false, isCurrent: true },
  { code: "4200", name: "Sales Discounts", type: "revenue", normal: "debit", sysKey: "SALES_DISCOUNTS", parent: "4000", isControl: false, isCurrent: true },
  { code: "4300", name: "Delivery Income", type: "other_income", normal: "credit", sysKey: "DELIVERY_INCOME", isControl: false, isCurrent: true },
  { code: "4400", name: "Service & Installation Income", type: "other_income", normal: "credit", sysKey: "OTHER_INCOME", isControl: false, isCurrent: true },
  { code: "5000", name: "Cost of Goods Sold", type: "cogs", normal: "debit", sysKey: "COGS", isControl: true, isCurrent: true },
  { code: "5100", name: "Purchase Returns", type: "cogs", normal: "credit", sysKey: "PURCHASE_RETURNS", parent: "5000", isControl: false, isCurrent: true },
  { code: "5200", name: "Inventory Shrinkage & Write-Offs", type: "cogs", normal: "debit", sysKey: "INVENTORY_LOSS", parent: "5000", isControl: false, isCurrent: true },
  { code: "6000", name: "Operating Expenses", type: "expense", normal: "debit", sysKey: "OPEX_GENERAL", isControl: true, isCurrent: true },
  { code: "6100", name: "Rent Expense", type: "expense", normal: "debit", sysKey: "OPEX_RENT", parent: "6000", isControl: false, isCurrent: true },
  { code: "6200", name: "Electricity & Utilities", type: "expense", normal: "debit", sysKey: "OPEX_UTILITIES", parent: "6000", isControl: false, isCurrent: true },
  { code: "6300", name: "Delivery & Freight Expense", type: "expense", normal: "debit", sysKey: "OPEX_DELIVERY", parent: "6000", isControl: false, isCurrent: true },
  { code: "6400", name: "Bank Charges & Fees", type: "other_expense", normal: "debit", sysKey: "BANK_CHARGES", parent: "6000", isControl: false, isCurrent: true },
  { code: "6500", name: "Cash Over / Short", type: "other_expense", normal: "debit", sysKey: "CASH_DISCREPANCY", parent: "6000", isControl: false, isCurrent: true },
];

async function ensureStandardCoa(sequelize, transaction = undefined) {
  const codeToId = {};
  const [existing] = await sequelize.query("SELECT id, account_code FROM chart_of_accounts", { transaction });
  for (const r of existing) codeToId[r.account_code] = r.id;

  for (const item of STANDARD_COA_SEED) {
    if (codeToId[item.code]) continue;
    const id = newId();
    const parentId = item.parent ? (codeToId[item.parent] || null) : null;
    await sequelize.query(
      `INSERT IGNORE INTO chart_of_accounts
       (id, account_code, name, account_type, normal_balance, parent_id, system_key, is_system, is_control, is_current, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'active', NOW(3), NOW(3))`,
      {
        replacements: [id, item.code, item.name, item.type, item.normal, parentId, item.sysKey, item.isControl ? 1 : 0, item.isCurrent ? 1 : 0],
        transaction,
      }
    );
    const [[row]] = await sequelize.query("SELECT id FROM chart_of_accounts WHERE account_code = ?", { replacements: [item.code], transaction });
    if (row) codeToId[item.code] = row.id;
  }
  return codeToId;
}

async function getSystemAccountId(sequelize, systemKey, transaction) {
  const [[row]] = await sequelize.query(
    "SELECT id, status FROM chart_of_accounts WHERE system_key = ? LIMIT 1",
    { replacements: [systemKey], transaction }
  );
  if (!row || row.status !== "active") {
    throw Errors.validation(`Required active system account missing: ${systemKey}`);
  }
  return row.id;
}

async function resolveOpenPeriod(sequelize, postingDate, transaction) {
  const [rows] = await sequelize.query(
    "SELECT id, code, status FROM accounting_periods WHERE start_date <= ? AND end_date >= ? LIMIT 1",
    { replacements: [postingDate, postingDate], transaction }
  );
  if (!rows.length) return null; // Optional period table before owner sets up FYs
  const period = rows[0];
  if (period.status !== "open") {
    throw Errors.conflict(`Accounting period ${period.code} is ${period.status}. Posting blocked.`);
  }
  return period.id;
}

async function postJournalEntry(sequelize, transaction, {
  reference,
  idempotencyKey = null,
  voucherType = "journal",
  transactionDate,
  postingDate = null,
  sourceModule = "manual",
  sourceId = null,
  description,
  lines = [],
  createdBy = null,
  approvedBy = null,
  reversalOfId = null,
}) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw Errors.validation("Journal entry requires at least two account lines.");
  }
  if (idempotencyKey) {
    const [[existing]] = await sequelize.query(
      "SELECT id, reference, total_debit_paise, total_credit_paise, status FROM journal_entries WHERE idempotency_key = ? LIMIT 1",
      { replacements: [idempotencyKey], transaction }
    );
    if (existing) return { id: existing.id, reference: existing.reference, duplicate: true, existing };
  }

  let totalDebit = 0;
  let totalCredit = 0;
  const normalized = [];

  for (const line of lines) {
    const d = Math.round(Number(line.debitPaise || 0));
    const c = Math.round(Number(line.creditPaise || 0));
    if (d < 0 || c < 0) throw Errors.validation("Negative debit/credit values are prohibited.");
    if (d > 0 && c > 0) throw Errors.validation("A single journal line cannot carry both debit and credit.");
    if (d === 0 && c === 0) continue;

    let accountId = line.accountId || null;
    if (!accountId && line.systemKey) accountId = await getSystemAccountId(sequelize, line.systemKey, transaction);
    if (!accountId) throw Errors.validation("Each journal line requires an active accountId or systemKey.");

    const [[acct]] = await sequelize.query("SELECT id, status FROM chart_of_accounts WHERE id = ? LIMIT 1", { replacements: [accountId], transaction });
    if (!acct || acct.status !== "active") {
      throw Errors.validation(`Account ${accountId} is missing or inactive.`);
    }

    totalDebit += d;
    totalCredit += c;
    normalized.push({
      accountId,
      debitPaise: d,
      creditPaise: c,
      partyType: line.partyType || null,
      partyId: line.partyId || null,
      taxCode: line.taxCode || null,
      description: line.description ? String(line.description).slice(0, 255) : null,
    });
  }

  if (normalized.length < 2) throw Errors.validation("Journal entry must have at least two non-zero lines.");
  if (totalDebit !== totalCredit) {
    throw Errors.validation(`Unbalanced journal entry rejected: Debit (${totalDebit}) != Credit (${totalCredit}).`);
  }

  const txnDate = transactionDate || new Date().toISOString().slice(0, 10);
  const postDate = postingDate || txnDate;
  const periodId = await resolveOpenPeriod(sequelize, postDate, transaction);

  const id = newId();
  const ref = reference || `JV-${Date.now()}-${id.slice(0, 6).toUpperCase()}`;
  await sequelize.query(
    `INSERT INTO journal_entries
     (id, reference, idempotency_key, voucher_type, transaction_date, posting_date, period_id, source_module, source_id, description, total_debit_paise, total_credit_paise, status, reversal_of_id, created_by, approved_by, posted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?, NOW(3), NOW(3), NOW(3))`,
    {
      replacements: [id, ref, idempotencyKey, voucherType, txnDate, postDate, periodId, sourceModule, sourceId ? String(sourceId) : null, String(description || "Journal entry"), totalDebit, totalCredit, reversalOfId, createdBy, approvedBy],
      transaction,
    }
  );

  for (const l of normalized) {
    await sequelize.query(
      `INSERT INTO journal_lines
       (id, journal_id, account_id, debit_paise, credit_paise, party_type, party_id, tax_code, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
      { replacements: [newId(), id, l.accountId, l.debitPaise, l.creditPaise, l.partyType, l.partyId, l.taxCode, l.description], transaction }
    );
  }

  return { id, reference: ref, totalDebitPaise: totalDebit, totalCreditPaise: totalCredit, duplicate: false };
}

async function reverseJournalEntry(sequelize, transaction, { journalId, reason, createdBy = null, reversalDate = null }) {
  const [[orig]] = await sequelize.query("SELECT * FROM journal_entries WHERE id = ? FOR UPDATE", { replacements: [journalId], transaction });
  if (!orig) throw Errors.notFound("Journal entry not found.");
  if (orig.status === "reversed") throw Errors.conflict("Journal entry is already reversed.");

  const [lines] = await sequelize.query("SELECT * FROM journal_lines WHERE journal_id = ?", { replacements: [journalId], transaction });
  const revLines = lines.map((l) => ({
    accountId: l.account_id,
    debitPaise: Number(l.credit_paise),
    creditPaise: Number(l.debit_paise),
    partyType: l.party_type,
    partyId: l.party_id,
    taxCode: l.tax_code,
    description: `Reversal of ${orig.reference}: ${l.description || ""}`.slice(0, 255),
  }));

  const rev = await postJournalEntry(sequelize, transaction, {
    reference: `REV-${orig.reference}`.slice(0, 60),
    idempotencyKey: `reversal:${orig.id}`,
    voucherType: "reversal",
    transactionDate: reversalDate || new Date().toISOString().slice(0, 10),
    sourceModule: "reversal",
    sourceId: orig.id,
    description: `Reversal of ${orig.reference} — ${reason || "Authorized correction"}`,
    lines: revLines,
    createdBy,
    approvedBy: createdBy,
    reversalOfId: orig.id,
  });

  await sequelize.query("UPDATE journal_entries SET status = 'reversed', updated_at = NOW(3) WHERE id = ?", { replacements: [orig.id], transaction });
  return rev;
}

module.exports = {
  STANDARD_COA_SEED,
  ensureStandardCoa,
  getSystemAccountId,
  resolveOpenPeriod,
  postJournalEntry,
  reverseJournalEntry,
};
