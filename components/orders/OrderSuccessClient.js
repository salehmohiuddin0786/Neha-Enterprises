"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Printer, Search, ShoppingBag, ShieldAlert } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { formatPaiseINR } from "@/lib/money";
import { formatINR } from "@/lib/format";

export function OrderSuccessClient({ reference }) {
  const { findDemoOrderByRef } = useStore();
  const [order, setOrder] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setOrder(findDemoOrderByRef(reference));
    setChecked(true);
  }, [reference, findDemoOrderByRef]);

  if (!checked) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-14 text-center font-label text-muted-text">
        Loading demo order preview...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10">
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
            Demo order reference not found
          </h1>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">
            Reference <span className="font-mono">{reference}</span> was not found in this browser&apos;s local demonstration orders.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link href="/track-order" className="px-6 py-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md">
              Track Demo Order
            </Link>
            <Link href="/shop" className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Prominent Demo Disclaimer */}
      <div className="rounded-xl bg-warm-cream border border-primary/50 p-4 flex items-start gap-3 mb-6">
        <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="font-body text-body-sm text-on-warm-cream">
          <strong>This is a demonstration order.</strong> No payment has been collected and no commercial order has been placed. No email, SMS or WhatsApp confirmation has been sent.
        </p>
      </div>

      {/* Confirmation Hero */}
      <div className="rounded-xl bg-deep-charcoal text-on-deep-charcoal p-6 sm:p-10 text-center mb-6">
        <CheckCircle2 className="w-12 h-12 mx-auto text-tertiary mb-3" />
        <p className="font-label text-label-sm text-tertiary tracking-wider">
          DEMO ORDER PREVIEW RECORDED
        </p>
        <h1 className="font-display text-display-md-mobile sm:text-display-md mt-2">
          Thank you for previewing checkout!
        </h1>
        <p className="font-mono text-headline-sm text-secondary mt-3 break-all">
          {order.reference}
        </p>
        <p className="font-body text-body-sm text-secondary/85 mt-1">
          Delivery method: {order.deliveryMethod?.label || "Standard Delivery"} · Status: Order placed (Demo)
        </p>
      </div>

      {/* Order Snapshot (Printable A4 layout) */}
      <section className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden print:block absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 font-display text-6xl -rotate-12"
        >
          DEMONSTRATION ONLY
        </div>

        <div className="flex items-center justify-between border-b border-outline-variant pb-3 flex-wrap gap-2">
          <h2 className="font-headline text-headline-md">Demo Purchase Summary</h2>
          <span className="font-mono text-xs text-muted-text">
            {new Date(order.createdAt).toLocaleString("en-IN")}
          </span>
        </div>

        <ul className="flex flex-col gap-2.5 text-body-sm border-b border-outline-variant pb-4">
          {order.items.map((it) => (
            <li key={it.cartKey} className="flex justify-between gap-3">
              <div>
                <p className="font-label">{it.quantity}× {it.name}</p>
                {it.variantLabel && <p className="text-xs text-muted-text">{it.variantLabel}</p>}
              </div>
              <span className="font-mono tabular-nums shrink-0">
                {formatINR(it.price * it.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-1.5 text-body-sm">
          <div className="flex justify-between">
            <span className="text-muted-text">Sample Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatPaiseINR(order.pricing?.merchandiseSubtotalPaise)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Taxes / Delivery / Installation</span>
            <span className="text-muted-text">Pending confirmation</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-outline-variant font-headline text-headline-sm">
            <span>Estimated Total (Demo)</span>
            <span className="font-mono tabular-nums">
              {formatPaiseINR(order.pricing?.grandTotalPaise)}
            </span>
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <Link
          href={`/track-order?ref=${encodeURIComponent(order.reference)}`}
          className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md"
        >
          <Search className="w-4 h-4" />
          Track Demo Order
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full border border-deep-charcoal font-label text-label-md"
        >
          <Printer className="w-4 h-4" />
          Print Summary (A4)
        </button>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
        >
          <ShoppingBag className="w-4 h-4" />
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
