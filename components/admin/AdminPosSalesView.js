"use client";

import { useState } from "react";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { FormSection, SearchInput, StatusBadge } from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";
import { formatINR } from "@/lib/format";

export function AdminPosSalesView({ mode = "pos" }) {
  const { allAdminProducts, posSales, addPosSale } = useAdmin();
  const [q, setQ] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [billLines, setBillLines] = useState([]);
  const [paymentLabel, setPaymentLabel] = useState("Cash (Preview)");

  const matches = allAdminProducts.filter(
    (p) => p.status !== "Archived" && `${p.title} ${p.sku}`.toLowerCase().includes(q.trim().toLowerCase())
  );

  const subtotal = billLines.reduce((s, l) => s + l.price * l.qty, 0);

  const addItem = (p) => {
    setBillLines((prev) => {
      const hit = prev.find((l) => l.id === p.id);
      if (hit) return prev.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { id: p.id, title: p.title, price: p.price, qty: 1 }];
    });
  };

  if (mode === "list") {
    return (
      <AdminShell title="Sales & Billing" subtitle="Unified demo sales log (no live financial documents generated).">
        <DataTable
          rows={posSales}
          emptyTitle="No POS demo sales yet"
          emptyDescription="Create a draft bill in Retail POS (/admin/pos) to see it recorded here."
          columns={[
            { key: "id", label: "Ref", render: (r) => <span className="font-mono">{r.id}</span> },
            { key: "customerName", label: "Customer" },
            { key: "paymentLabel", label: "Payment Preview" },
            { key: "total", label: "Est. Total", render: (r) => <span className="font-mono">{formatINR(r.total)}</span> },
            { key: "status", label: "Mode", render: () => <StatusBadge status="Pending" /> },
          ]}
        />
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Retail POS (Demo Billing)" subtitle="Walk-in / retail billing preview watermarked DEMO. No live stock deduction or tax invoice emitted.">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="Scan barcode or search SKU / product..." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {matches.slice(0, 8).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addItem(p)}
                className="rounded-xl bg-surface border border-outline-variant p-3.5 text-left hover:border-deep-charcoal flex items-center gap-3"
              >
                <img src={p.image} alt={p.title} className="w-12 h-12 rounded-sm object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="font-headline text-xs truncate">{p.title}</p>
                  <p className="font-mono text-xs text-muted-text">{formatINR(p.price)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <FormSection title="Active Demo Bill" description="Draft preview — taxes & discounts pending backend config.">
            <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm" />
            {billLines.length === 0 ? (
              <p className="text-xs text-muted-text">Tap a product card to add it to this bill preview.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-xs">
                {billLines.map((l) => (
                  <li key={l.id} className="flex justify-between items-center border-b border-outline-variant/60 pb-1.5">
                    <span>{l.qty}× {l.title}</span>
                    <span className="font-mono">{formatINR(l.price * l.qty)}</span>
                  </li>
                ))}
              </ul>
            )}
            <select value={paymentLabel} onChange={(e) => setPaymentLabel(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-xs">
              <option>Cash (Preview)</option>
              <option>UPI (Preview)</option>
              <option>Card (Preview)</option>
              <option>Split Payment (Preview)</option>
            </select>
            <div className="flex justify-between font-headline pt-2 border-t border-outline-variant">
              <span>Est. Subtotal</span>
              <span className="font-mono">{formatINR(subtotal)}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={billLines.length === 0}
                onClick={() => {
                  addPosSale({ customerName, paymentLabel, total: subtotal, items: billLines });
                  setBillLines([]);
                }}
                className="flex-1 py-2.5 rounded-full bg-primary text-on-primary font-label text-xs disabled:opacity-40"
              >
                Save Demo Sale
              </button>
              <button type="button" onClick={() => setBillLines([])} className="px-4 py-2.5 rounded-full border border-outline-variant font-label text-xs">
                Clear
              </button>
            </div>
          </FormSection>
        </div>
      </div>
    </AdminShell>
  );
}
