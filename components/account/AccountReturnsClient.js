"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { RETURN_CANCEL_REASONS, evaluateReturnEligibility } from "@/lib/orderWorkflow";
import { filterOrdersForAccount } from "@/services/accountDataService";

export function AccountReturnsClient() {
  const { demoSession, demoOrders, submitDemoOrderRequest } = useStore();
  const orders = filterOrdersForAccount(demoOrders, { accountId: demoSession?.accountId });
  const [selectedRef, setSelectedRef] = useState(orders[0]?.reference || "");
  const [requestType, setRequestType] = useState("request-return");
  const [reason, setReason] = useState(RETURN_CANCEL_REASONS[0]);
  const [comments, setComments] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  const activeOrder = orders.find((o) => o.reference === selectedRef) || null;
  const eligibility = evaluateReturnEligibility(activeOrder);

  return (
    <AccountShell
      title="Returns & Replacements"
      subtitle="Demonstration request interface — official return windows and policies require owner approval."
    >
      {orders.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <RotateCcw className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No demo orders available for return preview</p>
          <Link href="/shop" className="inline-block mt-4 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">Browse Products</Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeOrder) return;
            submitDemoOrderRequest(activeOrder.reference, {
              requestType,
              reason,
              comments: comments.trim(),
              attachmentLabel: attachmentName || null,
            });
            setComments("");
            setAttachmentName("");
          }}
          className="rounded-xl bg-surface border border-outline-variant p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm"
        >
          <select aria-label="Select order" value={selectedRef} onChange={(e) => setSelectedRef(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 font-mono">
            {orders.map((o) => (
              <option key={o.reference} value={o.reference}>{o.reference} ({o.status})</option>
            ))}
          </select>
          <select aria-label="Request type" value={requestType} onChange={(e) => setRequestType(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2">
            <option value="request-return">Request Return</option>
            <option value="request-replacement">Request Replacement</option>
          </select>
          <select aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2">
            {RETURN_CANCEL_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea rows={3} placeholder="Additional comments..." value={comments} onChange={(e) => setComments(e.target.value)} className="rounded-DEFAULT border border-outline-variant px-3 py-2 sm:col-span-2" />
          <div className="sm:col-span-2">
            <label className="font-label text-xs block mb-1">Optional Attachment (Local Filename Preview — Never Uploaded)</label>
            <input type="file" onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || "")} className="text-xs" />
          </div>
          <div className="sm:col-span-2 rounded-DEFAULT bg-surface-container p-3 text-xs text-muted-text">
            Eligibility check: {eligibility.eligible ? eligibility.note : eligibility.reason}
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-6 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-sm">
              Record Demo Request
            </button>
          </div>
        </form>
      )}
    </AccountShell>
  );
}
