"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Package, ShoppingCart, Boxes, Users, IndianRupee, Building2,
  Cpu, LifeBuoy, AlertTriangle,
} from "lucide-react";
import { AdminShell } from "./AdminShell";
import { MetricCard, StatusBadge, FormSection } from "./AdminPrimitives";
import { DashboardSkeleton, LoadErrorState } from "@/components/ui/LoadingSystem";
import { useAdmin } from "./AdminProvider";
import { useStore } from "@/hooks/useStore";
import { isBackendAuthEnabled } from "@/lib/apiClient";
import { backendFinanceApi } from "@/services/backendFinanceService";
import { computeProfitAndLoss } from "@/lib/accountingEngine";
import { formatPaiseINR } from "@/lib/money";
import { formatINR } from "@/lib/format";

export function AdminDashboardView() {
  const backendMode = isBackendAuthEnabled();
  const { allAdminProducts, stockBySku, journals, quotations, settings, canSensitive } = useAdmin();
  const { demoOrders, accountSupportTickets, accountBusinessEnquiries, savedPcBuilds } = useStore();
  const [range, setRange] = useState("all");
  const [liveKpi, setLiveKpi] = useState(null);
  const [liveLoading, setLiveLoading] = useState(() => backendMode);
  const [liveErr, setLiveErr] = useState(null);

  const loadLiveKpis = () => {
    setLiveLoading(true);
    setLiveErr(null);
    backendFinanceApi.getDashboardSummary()
      .then((r) => setLiveKpi(r?.data || null))
      .catch((e) => setLiveErr(e?.message || "Failed to load live dashboard KPIs."))
      .finally(() => setLiveLoading(false));
  };

  useEffect(() => {
    if (!backendMode) return;
    loadLiveKpis();
  }, [backendMode]);

  if (backendMode) {
    const k = liveKpi || {};
    return (
      <AdminShell title="ERP Dashboard" subtitle="Live MySQL commercial & financial metrics — genuine zeros on an empty business database.">
        {liveLoading && !liveKpi && <DashboardSkeleton cardCount={8} />}
        {liveErr && (
          <div className="mb-4">
            <LoadErrorState title="Unable to load live dashboard KPIs" message={liveErr} onRetry={loadLiveKpis} />
          </div>
        )}
        {(!liveLoading || liveKpi) && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard label="Total Sales (Excl. Cancelled)" value={formatPaiseINR(k.totalSalesPaise || 0)} accent="bg-soft-blue" />
            <MetricCard label="Pending Orders" value={String(k.pendingOrders || 0)} accent="bg-warm-cream" />
            <MetricCard label="Active Products" value={String(k.totalProducts || 0)} accent="bg-fresh-lime" />
            <MetricCard label="Low-Stock Items" value={String(k.lowStockItems || 0)} />
            <MetricCard label="Cash Balance" value={formatPaiseINR(k.cashBalancePaise || 0)} />
            <MetricCard label="Bank Balance" value={formatPaiseINR(k.bankBalancePaise || 0)} />
            <MetricCard label="Pending Outbox Events" value={String(k.pendingOutboxEvents || 0)} accent="bg-soft-lavender" />
            <MetricCard label="Open Warranty Claims" value={String(k.openWarrantyClaims || 0)} />
          </div>
        )}
      </AdminShell>
    );
  }

  const activeProducts = allAdminProducts.filter((p) => p.status !== "Archived").length;
  const stockRows = Object.values(stockBySku);
  const lowStock = stockRows.filter((s) => s.available > 0 && s.available <= settings.lowStockThreshold);
  const outOfStock = stockRows.filter((s) => s.available <= 0);

  const pendingOrders = demoOrders.filter((o) => ["placed", "confirmed", "processing"].includes(o.status)).length;
  const completedOrders = demoOrders.filter((o) => o.status === "delivered").length;
  const cancelledOrders = demoOrders.filter((o) => o.status === "cancelled").length;
  const orderSalesPaise = demoOrders.reduce((sum, o) => sum + (o.pricing?.grandTotalPaise || 0), 0);

  const pnl = useMemo(() => computeProfitAndLoss(journals), [journals]);
  const showFinance = canSensitive("canViewFinancialReports");

  // Category distribution derived strictly from available catalogue records
  const categoryBreakdown = useMemo(() => {
    const map = {};
    for (const p of allAdminProducts) {
      if (p.status === "Archived") continue;
      map[p.category] = (map[p.category] || 0) + 1;
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...entries.map(([, c]) => c));
    return entries.map(([name, count]) => ({ name, count, pct: Math.round((count / max) * 100) }));
  }, [allAdminProducts]);

  return (
    <AdminShell
      title="ERP Dashboard"
      subtitle="All metrics derive strictly from live local demo records and balanced synthetic fixtures — zero fabricated performance KPIs."
      actions={
        <select value={range} onChange={(e) => setRange(e.target.value)} className="rounded-full border border-outline-variant bg-surface pl-3.5 pr-8 py-1.5 text-xs font-label">
          <option value="all">All Demo Records</option>
          <option value="today">Today</option>
          <option value="month">This Month</option>
        </select>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Total Products" value={allAdminProducts.length} sub={`${activeProducts} active`} accent="bg-warm-cream" icon={Package} />
        <MetricCard label="Demo Orders" value={demoOrders.length} sub={`${pendingOrders} pending · ${completedOrders} done`} accent="bg-soft-blue" icon={ShoppingCart} />
        <MetricCard label="Order Preview Value" value={formatPaiseINR(orderSalesPaise)} sub={`${cancelledOrders} cancelled`} accent="bg-soft-lavender" icon={IndianRupee} />
        <MetricCard label="Stock Alerts" value={lowStock.length + outOfStock.length} sub={`${lowStock.length} low · ${outOfStock.length} out`} accent="bg-fresh-lime" icon={Boxes} />
        <MetricCard label="Gross Profit (Fixtures)" value={showFinance ? formatPaiseINR(pnl.grossProfitPaise) : "Restricted"} sub={showFinance ? "From synthetic journals" : "Role restricted"} icon={IndianRupee} />
        <MetricCard label="Saved PC Builds" value={savedPcBuilds.length} sub={`${quotations.length} quotations`} icon={Cpu} />
        <MetricCard label="B2B Enquiries" value={accountBusinessEnquiries.length} sub="Local preview records" icon={Building2} />
        <MetricCard label="Support Tickets" value={accountSupportTickets.length} sub="Local preview records" icon={LifeBuoy} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Catalogue Distribution Chart (derived from real demo records) */}
        <div className="lg:col-span-7">
          <FormSection title="Catalogue Distribution by Category" description="Derived directly from current demo catalogue records.">
            <div className="flex flex-col gap-3">
              {categoryBreakdown.map((c) => (
                <div key={c.name} className="flex items-center gap-3 text-xs">
                  <span className="w-32 truncate font-label">{c.name}</span>
                  <div className="flex-1 h-4 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${c.pct}%` }} />
                  </div>
                  <span className="font-mono w-8 text-right tabular-nums">{c.count}</span>
                </div>
              ))}
            </div>
          </FormSection>
        </div>

        {/* Inventory Alerts & Quick Actions */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <FormSection title="Inventory Alerts" description={`Threshold: ≤ ${settings.lowStockThreshold} available units.`}>
            {lowStock.length === 0 && outOfStock.length === 0 ? (
              <p className="text-xs text-muted-text">All tracked fixture SKUs are above threshold.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-xs">
                {[...outOfStock, ...lowStock].map((s) => (
                  <li key={s.sku} className="flex items-center justify-between gap-2 p-2.5 rounded-DEFAULT bg-warm-cream border border-outline-variant">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <AlertTriangle className="w-3.5 h-3.5 text-primary" />
                      {s.sku}
                    </span>
                    <StatusBadge status={s.available <= 0 ? "Error" : "Warning"} />
                    <span className="font-mono tabular-nums">{s.available} left</span>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>

          <FormSection title="Quick Actions">
            <div className="grid grid-cols-2 gap-2 text-xs font-label">
              <Link href="/admin/products/new" className="px-3 py-2.5 rounded-DEFAULT bg-deep-charcoal text-on-deep-charcoal text-center">+ New Product</Link>
              <Link href="/admin/pos" className="px-3 py-2.5 rounded-DEFAULT bg-primary text-on-primary text-center">Open Retail POS</Link>
              <Link href="/admin/inventory/movements" className="px-3 py-2.5 rounded-DEFAULT border border-outline-variant text-center">Stock Ledger</Link>
              <Link href="/admin/finance/trial-balance" className="px-3 py-2.5 rounded-DEFAULT border border-outline-variant text-center">Trial Balance</Link>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Recent Demo Orders */}
      <FormSection title="Recent Customer Demo Orders" description="Synced directly with storefront checkout (zero duplicate datasets).">
        {demoOrders.length === 0 ? (
          <p className="text-xs text-muted-text">No customer demo orders recorded yet. Place a demo checkout on the storefront to watch it appear here live.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[520px]">
              <thead>
                <tr className="border-b border-outline-variant text-muted-text font-label">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 px-3">Items</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Est. Total</th>
                </tr>
              </thead>
              <tbody>
                {demoOrders.slice(0, 5).map((o) => (
                  <tr key={o.reference} className="border-b border-outline-variant/60">
                    <td className="py-2.5 pr-3 font-mono"><Link href={`/admin/orders/${o.reference}`} className="underline">{o.reference}</Link></td>
                    <td className="py-2.5 px-3">{o.items.length}</td>
                    <td className="py-2.5 px-3"><StatusBadge status={o.status} /></td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums">{formatINR((o.pricing?.grandTotalPaise || 0) / 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </FormSection>
    </AdminShell>
  );
}
