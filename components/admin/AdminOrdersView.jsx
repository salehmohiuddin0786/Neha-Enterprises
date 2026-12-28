"use client";

import Link from "next/link";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { StatusBadge } from "./AdminPrimitives";
import { useStore } from "@/hooks/useStore";
import { ORDER_STATUS_LABELS } from "@/lib/orderWorkflow";
import { formatPaiseINR } from "@/lib/money";

export function AdminOrdersView({ statusFilter = "all" }) {
  const { demoOrders } = useStore();
  const rows = demoOrders.filter((o) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending") return o.status === "placed" || o.status === "confirmed";
    if (statusFilter === "completed") return o.status === "delivered";
    return o.status === statusFilter;
  });

  return (
    <AdminShell
      title={statusFilter === "all" ? "Orders Management" : `${statusFilter} Orders`}
      subtitle="Synced live with customer checkout demo orders. Never auto-marks orders paid, shipped or delivered."
    >
      <DataTable
        rows={rows}
        emptyTitle="No demonstration orders recorded"
        emptyDescription="Place a demo checkout on the storefront to inspect order lifecycle views here."
        columns={[
          { key: "reference", label: "Reference", sortable: true, render: (r) => <Link href={`/admin/orders/${r.reference}`} className="font-mono underline">{r.reference}</Link> },
          { key: "createdAt", label: "Date", sortable: true, render: (r) => new Date(r.createdAt).toLocaleDateString("en-IN") },
          { key: "items", label: "Items", render: (r) => r.items?.length || 0 },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={ORDER_STATUS_LABELS[r.status] || r.status} /> },
          { key: "total", label: "Est. Total", render: (r) => <span className="font-mono tabular-nums">{formatPaiseINR(r.pricing?.grandTotalPaise)}</span> },
        ]}
      />
    </AdminShell>
  );
}

export function AdminOrderDetailView({ reference }) {
  const { findDemoOrderByRef } = useStore();
  const order = findDemoOrderByRef(reference);
  return (
    <AdminShell title={`Order ${reference}`} subtitle="Reuses Phase 1D order snapshot & transition workflow.">
      {!order ? (
        <p className="text-sm text-muted-text">Order reference not found locally.</p>
      ) : (
        <div className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-3 text-body-sm">
          <StatusBadge status={ORDER_STATUS_LABELS[order.status] || order.status} />
          <p><strong>Delivery:</strong> {order.deliveryMethod?.label || "Standard"}</p>
          <p><strong>Payment Preview:</strong> {order.paymentMethod?.label || "Preview"}</p>
          <p><strong>Est. Total:</strong> {formatPaiseINR(order.pricing?.grandTotalPaise)}</p>
          <Link href={`/track-order?ref=${encodeURIComponent(order.reference)}`} className="text-primary underline text-xs font-label">Open Customer Tracking View →</Link>
        </div>
      )}
    </AdminShell>
  );
}
