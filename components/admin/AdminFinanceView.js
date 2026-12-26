"use client";

import { useState } from "react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { FormSection, MetricCard, PermissionGuard, StatusBadge } from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";
import { CHART_OF_ACCOUNTS, EXPENSE_CATEGORIES } from "@/lib/adminConstants";
import { SYNTHETIC_HSN_CODES } from "@/data/adminFixtures";
import {
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from "@/lib/accountingEngine";
import { formatPaiseINR } from "@/lib/money";

export function AdminFinanceView({ mode = "overview" }) {
  const { journals, reverseJournal, expenses, addExpense, canSensitive, settings, updateSettings } = useAdmin();
  const allowed = canSensitive("canViewFinancialReports");

  const tb = computeTrialBalance(journals);
  const pnl = computeProfitAndLoss(journals);
  const bs = computeBalanceSheet(journals);

  const [expForm, setExpForm] = useState({ category: EXPENSE_CATEGORIES[0], amount: "", reference: "", description: "" });

  return (
    <AdminShell
      title={
        mode === "accounts" ? "Chart of Accounts" :
        mode === "journal" ? "Journal Entries (Double-Entry)" :
        mode === "trial-balance" ? "Trial Balance" :
        mode === "profit-loss" ? "Profit & Loss Statement" :
        mode === "balance-sheet" ? "Balance Sheet" :
        mode === "expenses" ? "Expense Management" :
        mode === "tax" ? "GST & Billing Configuration" :
        mode === "hsn" ? "HSN Code Directory" :
        "Finance & Accounting Foundation"
      }
      subtitle="Double-entry integer-paise engine on isolated synthetic fixtures. GST Payable is separated from Sales Revenue; purchases debit Inventory."
    >
      <PermissionGuard
        allowed={allowed}
        fallbackMessage="Financial statements and ledger entries are restricted to Owner, Admin and Accountant roles."
      >
        {(mode === "overview" || mode === "profit-loss") && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard label="Net Sales (Excl. GST)" value={formatPaiseINR(pnl.netSalesPaise)} accent="bg-soft-blue" />
            <MetricCard label="COGS (Perpetual)" value={formatPaiseINR(pnl.cogsPaise)} accent="bg-warm-cream" />
            <MetricCard label="Gross Profit" value={formatPaiseINR(pnl.grossProfitPaise)} accent="bg-fresh-lime" />
            <MetricCard label="Net Profit (Fixture)" value={formatPaiseINR(pnl.netProfitPaise)} accent="bg-soft-lavender" />
          </div>
        )}

        {(mode === "overview" || mode === "balance-sheet") && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <MetricCard label="Total Assets" value={formatPaiseINR(bs.assetsPaise)} />
            <MetricCard label="Liabilities + Equity" value={formatPaiseINR(bs.liabilitiesAndEquityPaise)} />
            <MetricCard label="Reconciliation" value={bs.balanced ? "Balanced" : "Out of Balance"} sub="Assets = Liabilities + Equity" accent={bs.balanced ? "bg-fresh-lime" : "bg-error/15"} />
          </div>
        )}

        {mode === "accounts" && (
          <DataTable
            rows={CHART_OF_ACCOUNTS}
            columns={[
              { key: "code", label: "Code", sortable: true, render: (r) => <span className="font-mono">{r.code}</span> },
              { key: "name", label: "Account Head", sortable: true },
              { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
            ]}
          />
        )}

        {mode === "trial-balance" && (
          <DataTable
            rows={tb.rows}
            pageSize={20}
            columns={[
              { key: "code", label: "Code", render: (r) => <span className="font-mono">{r.code}</span> },
              { key: "name", label: "Account Head" },
              { key: "type", label: "Type" },
              { key: "debitPaise", label: "Debit", render: (r) => <span className="font-mono tabular-nums">{formatPaiseINR(r.debitPaise)}</span> },
              { key: "creditPaise", label: "Credit", render: (r) => <span className="font-mono tabular-nums">{formatPaiseINR(r.creditPaise)}</span> },
            ]}
          />
        )}

        {(mode === "journal" || mode === "overview") && (
          <FormSection title="Posted Synthetic Journals" description="Corrected via controlled REVERSAL entries — never silently deleted.">
            <DataTable
              rows={journals}
              columns={[
                { key: "id", label: "Journal ID", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
                { key: "date", label: "Date" },
                { key: "reference", label: "Ref", render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
                { key: "description", label: "Description" },
                { key: "status", label: "State", render: (r) => <StatusBadge status={r.reversalOf ? "Warning" : "Balanced"} /> },
                {
                  key: "actions",
                  label: "Correction",
                  render: (r) => !r.reversalOf ? (
                    <button type="button" onClick={() => reverseJournal(r.id, "Demo reversal preview")} className="text-xs underline text-primary font-label">Reverse</button>
                  ) : <span className="text-xs text-muted-text">Reversal entry</span>,
                },
              ]}
            />
          </FormSection>
        )}

        {mode === "expenses" && (
          <>
            <FormSection title="Record Operating Expense (Demo)">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!expForm.amount || Number(expForm.amount) <= 0) return;
                  addExpense(expForm);
                  setExpForm({ category: EXPENSE_CATEGORIES[0], amount: "", reference: "", description: "" });
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-body-sm"
              >
                <select value={expForm.category} onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" min={1} placeholder="Amount (₹)" value={expForm.amount} onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
                <input type="text" placeholder="Ref / Invoice" value={expForm.reference} onChange={(e) => setExpForm((p) => ({ ...p, reference: e.target.value }))} className="rounded-DEFAULT border border-outline-variant px-3 py-2" />
                <button type="submit" className="py-2 rounded-full bg-primary text-on-primary font-label text-xs">Save Draft Expense</button>
              </form>
            </FormSection>
            <DataTable
              rows={expenses}
              emptyTitle="No manual demo expenses recorded yet"
              columns={[
                { key: "id", label: "ID", render: (r) => <span className="font-mono">{r.id}</span> },
                { key: "category", label: "Category" },
                { key: "amount", label: "Amount", render: (r) => <span className="font-mono">₹{r.amount}</span> },
                { key: "reference", label: "Ref" },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </>
        )}

        {mode === "tax" && (
          <FormSection title="GST Configuration (No Arbitrary Rates Assumed)">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
              <div>
                <label className="font-label text-xs block mb-1">GSTIN (Placeholder)</label>
                <input type="text" value={settings.gstin} onChange={(e) => updateSettings({ gstin: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="font-label text-xs block mb-1">Financial Year</label>
                <input type="text" value={settings.financialYear} onChange={(e) => updateSettings({ financialYear: e.target.value })} className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono" />
              </div>
            </div>
          </FormSection>
        )}

        {mode === "hsn" && (
          <DataTable
            rows={SYNTHETIC_HSN_CODES}
            columns={[
              { key: "code", label: "HSN Code", render: (r) => <span className="font-mono">{r.code}</span> },
              { key: "category", label: "Electronics Group" },
              { key: "rateNote", label: "Rate Configuration Note" },
            ]}
          />
        )}
      </PermissionGuard>
    </AdminShell>
  );
}
