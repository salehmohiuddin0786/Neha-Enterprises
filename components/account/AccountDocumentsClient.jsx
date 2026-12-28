"use client";

import Link from "next/link";
import { FileText, Printer } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { filterOrdersForAccount } from "@/services/accountDataService";

export function AccountDocumentsClient() {
  const { demoSession, demoOrders, savedPcBuilds } = useStore();
  const orders = filterOrdersForAccount(demoOrders, { accountId: demoSession?.accountId });

  return (
    <AccountShell title="Documents (DEMO Only)" subtitle="No official GST invoices or payment receipts are generated. All printable views carry a DEMO watermark.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="rounded-xl bg-surface border border-outline-variant p-5">
          <h2 className="font-headline text-headline-sm mb-3">Order Summaries ({orders.length})</h2>
          {orders.length === 0 ? (
            <p className="text-xs text-muted-text">No demo orders available yet.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-xs">
              {orders.map((o) => (
                <li key={o.reference} className="flex items-center justify-between gap-2 p-2.5 rounded-DEFAULT bg-surface-container">
                  <span className="font-mono">{o.reference}</span>
                  <Link href={`/track-order?ref=${encodeURIComponent(o.reference)}`} className="inline-flex items-center gap-1 underline font-label">
                    <Printer className="w-3.5 h-3.5" /> Print DEMO
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl bg-surface border border-outline-variant p-5">
          <h2 className="font-headline text-headline-sm mb-3">Saved PC Quotations ({savedPcBuilds.length})</h2>
          {savedPcBuilds.length === 0 ? (
            <p className="text-xs text-muted-text">No saved PC builds available yet.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-xs">
              {savedPcBuilds.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 p-2.5 rounded-DEFAULT bg-surface-container">
                  <span className="truncate font-label">{b.name}</span>
                  <Link href="/build-pc" className="inline-flex items-center gap-1 underline font-label shrink-0">
                    <FileText className="w-3.5 h-3.5" /> Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AccountShell>
  );
}
