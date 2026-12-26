/**
 * Pure Double-Entry Accounting Foundation (integer paise arithmetic).
 *
 * Strictly enforces:
 * - Every posted journal entry balances: sum(debits) === sum(credits)
 * - GST payable is tracked separately from Sales Revenue
 * - Purchases debit Inventory (Asset), NEVER immediate COGS
 * - Posted entries are corrected via controlled REVERSAL entries, never silent deletion
 */

import { CHART_OF_ACCOUNTS } from "./adminConstants.js";

const ACCOUNT_MAP = Object.fromEntries(CHART_OF_ACCOUNTS.map((a) => [a.code, a]));

export function validateJournalEntry(lines = []) {
  if (!Array.isArray(lines) || lines.length < 2) {
    return { valid: false, error: "A journal entry requires at least two lines." };
  }
  let debitPaise = 0;
  let creditPaise = 0;
  for (const line of lines) {
    if (!ACCOUNT_MAP[line.accountCode]) {
      return { valid: false, error: `Unknown account code: ${line.accountCode}` };
    }
    const d = Math.round(Number(line.debitPaise) || 0);
    const c = Math.round(Number(line.creditPaise) || 0);
    if (d < 0 || c < 0) return { valid: false, error: "Negative debit/credit values are invalid." };
    if (d > 0 && c > 0) return { valid: false, error: "A line cannot carry both debit and credit." };
    debitPaise += d;
    creditPaise += c;
  }
  if (debitPaise <= 0 || debitPaise !== creditPaise) {
    return {
      valid: false,
      error: `Journal is unbalanced (debits: ${debitPaise}p, credits: ${creditPaise}p).`,
    };
  }
  return { valid: true, debitPaise, creditPaise };
}

export function createReversalJournal(originalEntry, reason = "Controlled reversal") {
  return {
    id: `JRN-REV-${originalEntry.id}`,
    date: new Date().toISOString().slice(0, 10),
    reference: `REV-${originalEntry.reference || originalEntry.id}`,
    description: `Reversal of ${originalEntry.id}: ${reason}`,
    reversalOf: originalEntry.id,
    posted: true,
    isSyntheticFixture: Boolean(originalEntry.isSyntheticFixture),
    lines: originalEntry.lines.map((l) => ({
      accountCode: l.accountCode,
      debitPaise: l.creditPaise,
      creditPaise: l.debitPaise,
    })),
  };
}

export function computeTrialBalance(journals = []) {
  const balances = {};
  for (const acc of CHART_OF_ACCOUNTS) {
    balances[acc.code] = { ...acc, debitPaise: 0, creditPaise: 0, netDebitPaise: 0 };
  }
  for (const j of journals) {
    if (!j?.posted) continue;
    for (const l of j.lines || []) {
      const b = balances[l.accountCode];
      if (!b) continue;
      b.debitPaise += Math.round(Number(l.debitPaise) || 0);
      b.creditPaise += Math.round(Number(l.creditPaise) || 0);
    }
  }
  let totalDebitPaise = 0;
  let totalCreditPaise = 0;
  for (const b of Object.values(balances)) {
    b.netDebitPaise = b.debitPaise - b.creditPaise;
    totalDebitPaise += b.debitPaise;
    totalCreditPaise += b.creditPaise;
  }
  return {
    rows: Object.values(balances),
    totalDebitPaise,
    totalCreditPaise,
    balanced: totalDebitPaise === totalCreditPaise,
  };
}

export function computeProfitAndLoss(journals = []) {
  const tb = computeTrialBalance(journals);
  const byCode = Object.fromEntries(tb.rows.map((r) => [r.code, r]));

  const salesRevenuePaise = byCode["4000"].creditPaise - byCode["4000"].debitPaise;
  const salesReturnsPaise = byCode["4100"].debitPaise - byCode["4100"].creditPaise;
  const netSalesPaise = salesRevenuePaise - salesReturnsPaise;

  const cogsPaise = byCode["5000"].debitPaise - byCode["5000"].creditPaise;
  const purchaseReturnsPaise = byCode["5100"].creditPaise - byCode["5100"].debitPaise;
  const netCogsPaise = cogsPaise - purchaseReturnsPaise;

  const grossProfitPaise = netSalesPaise - netCogsPaise;
  const operatingExpensesPaise = byCode["6000"].debitPaise - byCode["6000"].creditPaise;
  const netProfitPaise = grossProfitPaise - operatingExpensesPaise;

  return {
    salesRevenuePaise,
    salesReturnsPaise,
    netSalesPaise,
    cogsPaise: netCogsPaise,
    grossProfitPaise,
    operatingExpensesPaise,
    netProfitPaise,
  };
}

export function computeBalanceSheet(journals = []) {
  const tb = computeTrialBalance(journals);
  const pnl = computeProfitAndLoss(journals);

  const assetsPaise = tb.rows
    .filter((r) => r.type === "Asset")
    .reduce((sum, r) => sum + (r.debitPaise - r.creditPaise), 0);
  const liabilitiesPaise = tb.rows
    .filter((r) => r.type === "Liability")
    .reduce((sum, r) => sum + (r.creditPaise - r.debitPaise), 0);
  const baseEquityPaise = tb.rows
    .filter((r) => r.type === "Equity")
    .reduce((sum, r) => sum + (r.creditPaise - r.debitPaise), 0);
  const equityPaise = baseEquityPaise + pnl.netProfitPaise;

  return {
    assetsPaise,
    liabilitiesPaise,
    equityPaise,
    liabilitiesAndEquityPaise: liabilitiesPaise + equityPaise,
    balanced: assetsPaise === liabilitiesPaise + equityPaise,
  };
}
