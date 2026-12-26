"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Printer,
  ShieldAlert,
  RotateCcw,
  XCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useStore } from "@/hooks/useStore";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  RETURN_CANCEL_REASONS,
  evaluateCancellationEligibility,
  evaluateReturnEligibility,
} from "@/lib/orderWorkflow";
import { formatPaiseINR } from "@/lib/money";
import { formatINR } from "@/lib/format";

const DOC_TYPES = [
  { id: "order-summary", label: "Order Summary" },
  { id: "pc-quote", label: "Custom PC Quotation" },
  { id: "demo-purchase", label: "Demo Purchase Summary" },
  { id: "packing-summary", label: "Packing Summary" },
];

export function TrackOrderClient() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";
  const { demoOrders, findDemoOrderByRef, submitDemoOrderRequest } = useStore();

  const [queryRef, setQueryRef] = useState(initialRef);
  const [order, setOrder] = useState(null);
  const [searched, setSearched] = useState(false);

  // Explicit test-scenario preview (NEVER mutates stored order status)
  const [previewStatus, setPreviewStatus] = useState(null);

  // Cancellation / Returns preview drawer
  const [requestType, setRequestType] = useState("cancel-order");
  const [reason, setReason] = useState(RETURN_CANCEL_REASONS[0]);
  const [comments, setComments] = useState("");
  const [selectedItemKey, setSelectedItemKey] = useState("");
  const [docType, setDocType] = useState("order-summary");

  useEffect(() => {
    if (initialRef) {
      const hit = findDemoOrderByRef(initialRef);
      setOrder(hit);
      setSearched(true);
      setPreviewStatus(null);
      if (hit?.items?.[0]) setSelectedItemKey(hit.items[0].cartKey);
    }
  }, [initialRef, findDemoOrderByRef]);

  const handleLookup = (e) => {
    e.preventDefault();
    const hit = findDemoOrderByRef(queryRef);
    setOrder(hit);
    setSearched(true);
    setPreviewStatus(null);
    if (hit?.items?.[0]) setSelectedItemKey(hit.items[0].cartKey);
  };

  const activeStatus = previewStatus || order?.status || "placed";
  const activeIdx = ORDER_STATUSES.indexOf(activeStatus);
  const effectiveOrderForEligibility = order ? { ...order, status: activeStatus } : null;
  const cancelInfo = evaluateCancellationEligibility(effectiveOrderForEligibility);
  const returnInfo = evaluateReturnEligibility(effectiveOrderForEligibility);

  const handleSubmitRequest = (e) => {
    e.preventDefault();
    if (!order) return;
    submitDemoOrderRequest(order.reference, {
      requestType,
      reason,
      comments: comments.trim(),
      itemKey: requestType === "cancel-item" ? selectedItemKey : null,
    });
    setComments("");
    setOrder(findDemoOrderByRef(order.reference));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2 print:hidden">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Track Demo Order</span>
      </nav>

      <header className="rounded-xl bg-soft-lavender border border-outline-variant p-6 sm:p-8 mb-6 print:hidden">
        <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-soft-lavender">
          Track Demo Order
        </h1>
        <p className="font-body text-body-md text-on-soft-lavender/85 mt-1.5">
          Look up local demonstration references (prefix <span className="font-mono">DEMO-NEHA-</span>). Orders never auto-advance to shipping or delivery.
        </p>

        <form onSubmit={handleLookup} className="mt-5 flex flex-col sm:flex-row gap-2.5 max-w-xl">
          <input
            type="text"
            aria-label="Order reference"
            value={queryRef}
            onChange={(e) => setQueryRef(e.target.value)}
            placeholder="e.g. DEMO-NEHA-XXXXX-XXXX"
            className="flex-1 rounded-full bg-surface border border-outline-variant px-4 py-2.5 text-body-sm font-mono focus:border-deep-charcoal focus:ring-0"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm shrink-0"
          >
            <Search className="w-4 h-4" />
            Look Up
          </button>
        </form>

        {demoOrders.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-label text-label-sm text-on-soft-lavender/80">
              Recent local demo orders:
            </span>
            {demoOrders.slice(0, 4).map((o) => (
              <button
                key={o.reference}
                type="button"
                onClick={() => {
                  setQueryRef(o.reference);
                  setOrder(o);
                  setSearched(true);
                  setPreviewStatus(null);
                }}
                className="px-3 py-1 rounded-full bg-surface border border-outline-variant font-mono text-xs hover:border-deep-charcoal"
              >
                {o.reference}
              </button>
            ))}
          </div>
        )}
      </header>

      {searched && !order && (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-8 text-center">
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            No matching demo order found
          </h2>
          <p className="font-body text-body-sm text-on-warm-cream/85 mt-1.5">
            Place a demonstration order via checkout first, or select one of your local demo references above.
          </p>
          <Link href="/cart" className="inline-block mt-4 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm">
            Go to Cart
          </Link>
        </div>
      )}

      {order && (
        <div className="flex flex-col gap-6">
          {/* Disclaimer */}
          <div className="rounded-xl bg-warm-cream border border-primary/50 p-4 flex items-start gap-2.5 text-body-sm">
            <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-on-warm-cream">
              <strong>Demonstration Order Record:</strong> No payment was collected and no live shipment exists. Use the clearly labelled test scenario selector below solely to inspect the 12-status workflow UI.
            </p>
          </div>

          {/* 12-Status Timeline */}
          <section className="rounded-xl bg-surface border border-outline-variant p-6 print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-headline text-headline-md">Status Timeline</h2>
                <p className="font-mono text-xs text-muted-text mt-0.5">{order.reference}</p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="scenario-select" className="font-label text-xs text-muted-text shrink-0">
                  Test Scenario Preview:
                </label>
                <select
                  id="scenario-select"
                  value={activeStatus}
                  onChange={(e) => setPreviewStatus(e.target.value)}
                  className="rounded-full border border-outline-variant px-3 py-1.5 text-xs focus:ring-0"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {ORDER_STATUSES.map((st, idx) => {
                const isCurrent = st === activeStatus;
                const isPast = idx < activeIdx && activeIdx <= 6 && idx <= 6;
                return (
                  <div
                    key={st}
                    className={`rounded-DEFAULT border p-3 text-body-sm flex items-center gap-2 ${
                      isCurrent
                        ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                        : isPast
                        ? "bg-tertiary/60 border-deep-charcoal/20 text-on-surface"
                        : "bg-surface-container border-outline-variant text-muted-text"
                    }`}
                  >
                    {isCurrent || isPast ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 shrink-0" />
                    )}
                    <span className="font-label text-xs">{ORDER_STATUS_LABELS[st]}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cancellation & Return Preview */}
          <section className="rounded-xl bg-surface border border-outline-variant p-6 print:hidden">
            <h2 className="font-headline text-headline-md mb-1">
              Cancellation &amp; Returns Preview
            </h2>
            <p className="font-body text-xs text-muted-text mb-4">
              Demo workflow only — official return windows, cancellation fees and refund timelines require owner approval before launch.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-body-sm">
              <div className="rounded-DEFAULT bg-surface-container p-3.5 border border-outline-variant flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                <div>
                  <p className="font-label">Cancellation Eligibility</p>
                  <p className="text-xs text-muted-text">
                    {cancelInfo.eligible ? `Eligible (preview) — ${cancelInfo.note}` : cancelInfo.reason}
                  </p>
                </div>
              </div>
              <div className="rounded-DEFAULT bg-surface-container p-3.5 border border-outline-variant flex items-start gap-2">
                <RotateCcw className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                <div>
                  <p className="font-label">Return Eligibility</p>
                  <p className="text-xs text-muted-text">
                    {returnInfo.eligible ? `Eligible (preview) — ${returnInfo.note}` : returnInfo.reason}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitRequest} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                aria-label="Request type"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm"
              >
                <option value="cancel-order">Cancel order</option>
                <option value="cancel-item">Cancel selected item</option>
                <option value="request-return">Request return</option>
                <option value="request-replacement">Request replacement</option>
                <option value="request-refund">Request refund</option>
              </select>

              <select
                aria-label="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm"
              >
                {RETURN_CANCEL_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>

              {requestType === "cancel-item" && (
                <select
                  aria-label="Select item"
                  value={selectedItemKey}
                  onChange={(e) => setSelectedItemKey(e.target.value)}
                  className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm sm:col-span-2"
                >
                  {order.items.map((it) => (
                    <option key={it.cartKey} value={it.cartKey}>
                      {it.name} (×{it.quantity})
                    </option>
                  ))}
                </select>
              )}

              <textarea
                rows={2}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Additional comments (optional)..."
                className="rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm sm:col-span-2"
              />
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm"
                >
                  Record Preview Request
                </button>
              </div>
            </form>

            {order.requests?.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 text-xs">
                {order.requests.map((rq) => (
                  <li key={rq.id} className="rounded-DEFAULT bg-warm-cream border border-outline-variant p-3">
                    <span className="font-mono font-label">{rq.id}</span> · <strong>{rq.requestType}</strong> ({rq.reason}) — {rq.status}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Printable A4 Document Preview */}
          <section className="rounded-xl bg-surface border border-outline-variant p-6 print-document relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden">
              <div className="flex flex-wrap gap-2">
                {DOC_TYPES.map((dt) => (
                  <button
                    key={dt.id}
                    type="button"
                    onClick={() => setDocType(dt.id)}
                    className={`px-3 py-1.5 rounded-full font-label text-xs border ${
                      docType === dt.id
                        ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                        : "border-outline-variant"
                    }`}
                  >
                    {dt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm"
              >
                <Printer className="w-4 h-4" />
                Print A4 Preview
              </button>
            </div>

            <div className="border-t border-outline-variant pt-4 relative">
              <p className="text-center font-mono text-xs text-error uppercase tracking-widest mb-2">
                Demonstration Document Only — Not an Official GST Invoice or Payment Receipt
              </p>
              <div className="flex justify-between items-start gap-4 flex-wrap mb-4">
                <div>
                  <h3 className="font-display text-headline-md">NEHA ENTERPRISES</h3>
                  <p className="text-xs text-muted-text">Everything Tech. Anything Possible.</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-label uppercase">{DOC_TYPES.find((d) => d.id === docType)?.label}</p>
                  <p className="font-mono">{order.reference}</p>
                  <p className="text-muted-text">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-body-sm min-w-[420px]">
                  <thead>
                    <tr className="border-b border-outline-variant text-xs text-muted-text">
                      <th className="py-2 pr-3">Description</th>
                      <th className="py-2 px-3">Qty</th>
                      {docType !== "packing-summary" && (
                        <th className="py-2 pl-3 text-right">Amount (Sample)</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((it) => (
                      <tr key={it.cartKey} className="border-b border-outline-variant/60">
                        <td className="py-2.5 pr-3">
                          <span className="font-label">{it.name}</span>
                          {it.variantLabel && <span className="block text-xs text-muted-text">{it.variantLabel}</span>}
                        </td>
                        <td className="py-2.5 px-3 font-mono">{it.quantity}</td>
                        {docType !== "packing-summary" && (
                          <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                            {formatINR(it.price * it.quantity)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {docType !== "packing-summary" && (
                <div className="mt-4 flex justify-end">
                  <div className="w-full max-w-xs flex flex-col gap-1 text-body-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-text">Subtotal</span>
                      <span className="font-mono tabular-nums">
                        {formatPaiseINR(order.pricing?.merchandiseSubtotalPaise)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-text">Other Charges / Taxes</span>
                      <span className="text-muted-text text-xs">Pending confirmation</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-outline-variant font-headline">
                      <span>Est. Total</span>
                      <span className="font-mono tabular-nums">
                        {formatPaiseINR(order.pricing?.grandTotalPaise)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
