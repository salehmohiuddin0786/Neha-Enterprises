"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { AdminShell } from "./AdminShell";
import { PrintLayout } from "./AdminPrimitives";
import { PRINT_FORMATS } from "@/lib/adminConstants";

const TEMPLATES = [
  "Sales Summary",
  "Purchase Order",
  "Goods Receipt",
  "Quotation",
  "Packing Slip",
  "Delivery Summary",
  "Return Summary",
  "Stock Transfer",
  "Expense Voucher",
  "Warranty Summary",
  "Demonstration Invoice",
];

export function AdminDocumentsView() {
  const [tpl, setTpl] = useState(TEMPLATES[0]);
  const [format, setFormat] = useState("a4");

  return (
    <AdminShell
      title="Print & Document Templates"
      subtitle="Supports A4, A5, 58mm & 80mm thermal layouts with mandatory DEMO watermarks. Not legally valid GST invoices."
      actions={
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-xs print:hidden">
          <Printer className="w-4 h-4" /> Print Preview
        </button>
      }
    >
      <div className="flex flex-wrap gap-2 print:hidden">
        {TEMPLATES.map((t) => (
          <button key={t} type="button" onClick={() => setTpl(t)} className={`px-3 py-1.5 rounded-full font-label text-xs border ${tpl === t ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal" : "bg-surface border-outline-variant"}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        {PRINT_FORMATS.map((f) => (
          <button key={f.id} type="button" onClick={() => setFormat(f.id)} className={`px-3 py-1 rounded-full font-label text-[11px] border ${format === f.id ? "bg-tertiary border-deep-charcoal" : "bg-surface border-outline-variant"}`}>
            {f.label}
          </button>
        ))}
      </div>
      <PrintLayout title={tpl} format={format}>
        <div className="text-xs flex flex-col gap-2">
          <p><strong>Template:</strong> {tpl}</p>
          <p><strong>Reference:</strong> DEMO-DOC-PREVIEW</p>
          <p><strong>Date:</strong> {new Date().toLocaleDateString("en-IN")}</p>
          <p className="text-muted-text pt-2 border-t border-outline-variant">
            Populate dynamically from persisted backend records once MySQL &amp; owner-approved GST configuration are live.
          </p>
        </div>
      </PrintLayout>
    </AdminShell>
  );
}
