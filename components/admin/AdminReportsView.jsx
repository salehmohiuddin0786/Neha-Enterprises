"use client";

import { Download, Printer } from "lucide-react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { useAdmin } from "./AdminProvider";
import { useStore } from "@/hooks/useStore";
import { toCsvString } from "@/services/adminStoreService";
import { formatINR } from "@/lib/format";

export function AdminReportsView({ reportName = "Overview Reports" }) {
  const { allAdminProducts, stockBySku } = useAdmin();
  const { demoOrders } = useStore();

  const rows = allAdminProducts.map((p) => ({
    sku: p.sku,
    title: p.title,
    category: p.category,
    price: p.price,
    available: stockBySku[p.sku]?.available ?? "N/A",
    status: p.status,
  }));

  const exportCsv = () => {
    const csv = toCsvString(["sku", "title", "category", "price", "available", "status"], rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `neha-report-${reportName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title={reportName}
      subtitle={`Reconciled from ${allAdminProducts.length} demo products and ${demoOrders.length} demo orders. Zero fabricated KPIs.`}
      actions={
        <>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-outline-variant bg-surface font-label text-xs">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </>
      }
    >
      <DataTable
        rows={rows}
        columns={[
          { key: "sku", label: "SKU", sortable: true, render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
          { key: "title", label: "Product", sortable: true },
          { key: "category", label: "Category", sortable: true },
          { key: "price", label: "Sample Price", sortable: true, render: (r) => <span className="font-mono">{formatINR(r.price)}</span> },
          { key: "available", label: "Fixture Stock" },
          { key: "status", label: "Status" },
        ]}
      />
    </AdminShell>
  );
}
