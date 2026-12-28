"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, ShieldAlert } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import {
  ORDER_STATUS_LABELS,
  evaluateCancellationEligibility,
  evaluateReturnEligibility,
} from "@/lib/orderWorkflow";
import { formatPaiseINR } from "@/lib/money";
import { formatINR } from "@/lib/format";

export function AccountOrderDetailClient({ reference }) {
  const { demoSession, findDemoOrderByRef } = useStore();
  const [order, setOrder] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const found = findDemoOrderByRef(reference);
    // Strict client-side ownership guard preview (backend must enforce authoritatively)
    if (
      found &&
      found.ownerAccountId &&
      demoSession?.accountId &&
      found.ownerAccountId !== demoSession.accountId
    ) {
      setOrder(null);
    } else {
      setOrder(found);
    }
    setChecked(true);
  }, [reference, findDemoOrderByRef, demoSession?.accountId]);

  return (
    <AccountShell title={`Order ${reference}`} subtitle="Demonstration order snapshot with ownership check contract.">
      {!checked ? (
        <p className="text-muted-text">Loading order...</p>
      ) : !order ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-8 text-center">
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            Order reference not found or restricted
          </h2>
          <p className="font-body text-body-sm text-on-warm-cream/85 mt-1.5">
            Reference <span className="font-mono">{reference}</span> does not belong to this synthetic account or does not exist locally.
          </p>
          <Link href="/account/orders" className="inline-block mt-4 px-5 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-sm">
            Back to My Orders
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="rounded-xl bg-warm-cream border border-primary/40 p-4 flex items-start gap-2.5 text-body-sm">
            <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-on-warm-cream">
              <strong>DEMO watermark:</strong> Backend server-side ownership verification is required in production. Do not treat the order reference alone as authorisation.
            </p>
          </div>

          <section className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4">
            <p className="text-center font-mono text-xs text-error uppercase tracking-widest hidden print:block">
              DEMONSTRATION ORDER SUMMARY ONLY — NOT A GST INVOICE
            </p>
            <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-outline-variant">
              <div>
                <p className="font-mono text-headline-sm">{order.reference}</p>
                <p className="text-xs text-muted-text">{new Date(order.createdAt).toLocaleString("en-IN")}</p>
              </div>
              <span className="self-start px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-xs">
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </span>
            </div>

            <ul className="flex flex-col gap-2.5 border-b border-outline-variant pb-4 text-body-sm">
              {order.items.map((it) => (
                <li key={it.cartKey} className="flex justify-between gap-3">
                  <div>
                    <p className="font-label">{it.quantity}× {it.name}</p>
                    {it.variantLabel && <p className="text-xs text-muted-text">{it.variantLabel}</p>}
                  </div>
                  <span className="font-mono tabular-nums">{formatINR(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-DEFAULT bg-surface-container p-3.5">
                <p className="font-label text-muted-text mb-1">DELIVERY &amp; PAYMENT</p>
                <p>{order.deliveryMethod?.label || "Standard Delivery"}</p>
                <p>{order.paymentMethod?.label || "Preview"}</p>
                {order.addressSummary && (
                  <p className="text-muted-text mt-1">
                    {order.addressSummary.city}, {order.addressSummary.state} — {order.addressSummary.pincode}
                  </p>
                )}
              </div>
              <div className="rounded-DEFAULT bg-surface-container p-3.5">
                <p className="font-label text-muted-text mb-1">ELIGIBILITY (DEMO)</p>
                <p>Cancel: {evaluateCancellationEligibility(order).eligible ? "Eligible (preview)" : "Not eligible"}</p>
                <p>Return: {evaluateReturnEligibility(order).eligible ? "Eligible (preview)" : "Only after delivery"}</p>
              </div>
            </div>

            <div className="flex justify-between pt-3 border-t border-outline-variant font-headline">
              <span>Est. Total (Demo)</span>
              <span className="font-mono tabular-nums">{formatPaiseINR(order.pricing?.grandTotalPaise)}</span>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs">
                <Printer className="w-3.5 h-3.5" /> Print Summary (A4)
              </button>
              <Link href={`/track-order?ref=${encodeURIComponent(order.reference)}`} className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs">
                Open Status Timeline
              </Link>
              <Link href="/account/returns" className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs">
                Returns Preview
              </Link>
            </div>
          </section>
        </div>
      )}
    </AccountShell>
  );
}
