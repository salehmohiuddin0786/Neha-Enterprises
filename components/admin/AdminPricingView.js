"use client";

import { useState } from "react";
import { AdminShell } from "./AdminShell";
import { FormSection, PermissionGuard, StatusBadge } from "./AdminPrimitives";
import { useAdmin } from "./AdminProvider";
import { calculatePricingMetrics } from "@/lib/pricingEngine";
import { formatPaiseINR } from "@/lib/money";

export function AdminPricingView() {
  const { canSensitive } = useAdmin();
  const [form, setForm] = useState({ purchasePrice: 50000, sellingPrice: 62500, mrp: 75000, minApprovedPrice: 52000 });
  const metrics = calculatePricingMetrics(form);

  return (
    <AdminShell title="Pricing & Margin Calculator" subtitle="Integer paise precision. Gross Margin % (profit/selling) is kept strictly distinct from Markup % (profit/cost).">
      <PermissionGuard
        allowed={canSensitive("canViewCostAndMargins")}
        fallbackMessage="Purchase prices and gross profit margins are restricted to Owner, Admin and Accountant roles."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <FormSection title="Price Configuration Preview">
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              {[
                { key: "purchasePrice", label: "Purchase Cost (₹)" },
                { key: "sellingPrice", label: "Selling Price (₹)" },
                { key: "mrp", label: "MRP (₹)" },
                { key: "minApprovedPrice", label: "Min Approved Price (₹)" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="font-label text-xs block mb-1">{f.label}</label>
                  <input
                    type="number"
                    value={form[f.key]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: Number(e.target.value) || 0 }))}
                    className="w-full rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono"
                  />
                </div>
              ))}
            </div>
            {metrics.errors.map((err) => (
              <p key={err} className="text-xs text-error">• {err}</p>
            ))}
          </FormSection>

          <FormSection title="Calculated Results">
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div className="p-3 rounded-DEFAULT bg-surface-container">
                <span className="text-xs text-muted-text block">Gross Profit</span>
                <span className="font-mono text-headline-sm">{formatPaiseINR(metrics.grossProfitPaise)}</span>
              </div>
              <div className="p-3 rounded-DEFAULT bg-warm-cream">
                <span className="text-xs text-muted-text block">Discount off MRP</span>
                <span className="font-mono text-headline-sm">{metrics.discountPercent}%</span>
              </div>
              <div className="p-3 rounded-DEFAULT bg-soft-lavender">
                <span className="text-xs text-muted-text block">Gross Margin %</span>
                <span className="font-mono text-headline-sm">{metrics.grossMarginPercent}%</span>
              </div>
              <div className="p-3 rounded-DEFAULT bg-fresh-lime">
                <span className="text-xs text-muted-text block">Markup %</span>
                <span className="font-mono text-headline-sm">{metrics.markupPercent}%</span>
              </div>
            </div>
            <div className="pt-2">
              <StatusBadge status={metrics.requiresApproval ? "Warning" : "Approved"} />
              {metrics.requiresApproval && (
                <p className="text-xs text-error mt-1">Below-cost or below minimum approved price requires Owner approval.</p>
              )}
            </div>
          </FormSection>
        </div>
      </PermissionGuard>
    </AdminShell>
  );
}
