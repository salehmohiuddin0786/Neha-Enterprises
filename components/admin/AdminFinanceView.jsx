"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { FormSection, MetricCard, PermissionGuard, StatusBadge } from "./AdminPrimitives";
import { LoadErrorState, LoadingButton, ReportSkeleton } from "@/components/ui/LoadingSystem";
import { useAdmin } from "./AdminProvider";
import { isBackendAuthEnabled } from "@/lib/apiClient";
import { backendFinanceApi } from "@/services/backendFinanceService";
import { CHART_OF_ACCOUNTS, EXPENSE_CATEGORIES } from "@/lib/adminConstants";
import { SYNTHETIC_HSN_CODES } from "@/data/adminFixtures";
import {
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from "@/lib/accountingEngine";
import { formatPaiseINR } from "@/lib/money";

export function AdminFinanceView({ mode = "overview" }) {
  const backendMode = isBackendAuthEnabled();
  const { journals, reverseJournal, expenses, addExpense, canSensitive, settings, updateSettings } = useAdmin();
  const allowed = backendMode ? true : canSensitive("canViewFinancialReports"); // Backend RBAC enforces server-side

  const [liveData, setLiveData] = useState(null);
  const [liveErr, setLiveErr] = useState(null);
  const [liveLoading, setLiveLoading] = useState(() => backendMode);
  const [busyAction, setBusyAction] = useState(null);

  const loadLiveFinance = async () => {
    setLiveLoading(true);
    setLiveErr(null);
    try {
      const [tbR, pnlR, bsR, reconR, coaR, obxR] = await Promise.all([
        backendFinanceApi.getTrialBalance(),
        backendFinanceApi.getProfitAndLoss(),
        backendFinanceApi.getBalanceSheet(),
        backendFinanceApi.getReconciliation(),
        backendFinanceApi.listAccounts(),
        backendFinanceApi.listOutbox(),
      ]);
      setLiveData({
        tb: tbR?.data,
        pnl: pnlR?.data,
        bs: bsR?.data,
        recon: reconR?.data,
        accounts: coaR?.data?.accounts || [],
        outbox: obxR?.data?.events || [],
      });
    } catch (err) {
      setLiveErr(err?.message || "Failed to load live financial statements.");
    } finally {
      setLiveLoading(false);
    }
  };

  useEffect(() => {
    if (!backendMode) return;
    loadLiveFinance();
  }, [backendMode, mode]);

  const tb = computeTrialBalance(journals);
  const pnl = computeProfitAndLoss(journals);
  const bs = computeBalanceSheet(journals);

  const [expForm, setExpForm] = useState({ category: EXPENSE_CATEGORIES[0], amount: "", reference: "", description: "" });

  if (backendMode) {
    const lPnl = liveData?.pnl || {};
    const lBs = liveData?.bs || {};
    const lTb = liveData?.tb || {};
    const lRecon = liveData?.recon || {};
    return (
      <AdminShell title={`Finance & Accounting (${mode})`} subtitle="Live MySQL double-entry ledger, statements, outbox worker & reconciliation — zero demo fixtures.">
        {liveLoading && !liveData && <ReportSkeleton />}
        {liveErr && (
          <div className="mb-4">
            <LoadErrorState title="Unable to load live financial statements" message={liveErr} onRetry={loadLiveFinance} />
          </div>
        )}
        {liveData && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <LoadingButton
                loading={busyAction === "init-coa"}
                loadingLabel="Initializing..."
                disabled={Boolean(busyAction) || liveLoading}
                onClick={async () => {
                  if (busyAction) return;
                  setBusyAction("init-coa");
                  try {
                    setLiveErr(null);
                    await backendFinanceApi.initStandardCoa();
                    await loadLiveFinance();
                  } catch (e) {
                    setLiveErr(e?.message || "Failed to initialize CoA.");
                  } finally {
                    setBusyAction(null);
                  }
                }}
                className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal text-xs font-label"
              >
                Initialize Standard CoA
              </LoadingButton>
              <LoadingButton
                loading={busyAction === "run-outbox"}
                loadingLabel="Processing..."
                disabled={Boolean(busyAction) || liveLoading}
                onClick={async () => {
                  if (busyAction) return;
                  setBusyAction("run-outbox");
                  try {
                    setLiveErr(null);
                    await backendFinanceApi.runOutbox();
                    await loadLiveFinance();
                  } catch (e) {
                    setLiveErr(e?.message || "Failed to run outbox worker.");
                  } finally {
                    setBusyAction(null);
                  }
                }}
                className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-label"
              >
                Run Outbox Worker
              </LoadingButton>
              <LoadingButton
                loading={liveLoading}
                loadingLabel="Refreshing..."
                disabled={Boolean(busyAction)}
                onClick={loadLiveFinance}
                className="px-4 py-2 rounded-full border border-outline-variant text-xs font-label"
              >
                Refresh
              </LoadingButton>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <MetricCard label="Net Sales (Posted)" value={formatPaiseINR(lPnl.netSalesPaise || 0)} accent="bg-soft-blue" />
              <MetricCard label="Gross Profit" value={formatPaiseINR(lPnl.grossProfitPaise || 0)} accent="bg-fresh-lime" />
              <MetricCard label="Net Profit" value={formatPaiseINR(lPnl.netProfitPaise || 0)} accent="bg-soft-lavender" />
              <MetricCard label="Trial Balance Diff" value={formatPaiseINR(lTb.differencePaise || 0)} sub={lTb.balanced ? "Balanced" : "Check Recon"} accent={lTb.balanced ? "bg-fresh-lime" : "bg-warm-cream"} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <MetricCard label="Total Assets" value={formatPaiseINR(lBs.assetsPaise || 0)} />
              <MetricCard label="Liabilities + Equity" value={formatPaiseINR((lBs.liabilitiesPaise || 0) + (lBs.totalEquityPaise || 0))} />
              <MetricCard label="Reconciliation Checks" value={lRecon.allPassed ? "ALL PASSED" : "ATTENTION"} sub={`${(lRecon.checks || []).filter((c) => c.ok).length}/${(lRecon.checks || []).length} checks ok`} accent={lRecon.allPassed ? "bg-fresh-lime" : "bg-warm-cream"} />
            </div>
            <FormSection title={`Chart of Accounts (${liveData.accounts.length})`}>
              <DataTable rows={liveData.accounts} emptyTitle="No CoA accounts initialized yet" emptyDescription="Click Initialize Standard CoA to create structural accounts with zero opening balances." columns={[{ key: "account_code", label: "Code" }, { key: "name", label: "Account" }, { key: "account_type", label: "Type" }, { key: "normal_balance", label: "Normal" }, { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> }]} />
            </FormSection>
            <FormSection title={`Accounting Outbox Queue (${liveData.outbox.length})`}>
              <DataTable rows={liveData.outbox} emptyTitle="No accounting outbox events yet" columns={[{ key: "event_type", label: "Event" }, { key: "entity_id", label: "Entity" }, { key: "attempts", label: "Attempts" }, { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> }]} />
            </FormSection>
          </div>
        )}
      </AdminShell>
    );
  }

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
