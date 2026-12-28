"use client";

import Link from "next/link";
import { Wallet } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { REFUND_STATUSES, REFUND_STATUS_LABELS } from "@/lib/accountConstants";

export function AccountRefundsClient() {
  const { accountRefunds } = useStore();
  return (
    <AccountShell
      title="Refunds Preview"
      subtitle="Zero bank credentials collected and no live money transfers occur in Phase 1E."
    >
      <div className="rounded-xl bg-surface border border-outline-variant p-5">
        <p className="font-label text-xs text-muted-text uppercase mb-2.5">Configurable Refund Status Workflow</p>
        <div className="flex flex-wrap gap-2">
          {REFUND_STATUSES.map((s) => (
            <span key={s} className="px-3 py-1 rounded-full bg-surface-container-high font-label text-xs">
              {REFUND_STATUS_LABELS[s]}
            </span>
          ))}
        </div>
      </div>

      {accountRefunds.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <Wallet className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No demonstration refunds recorded</p>
          <p className="text-xs text-muted-text mt-1">Refund records are never fabricated. Check return eligibility or contact support preview.</p>
          <Link href="/account/support" className="inline-block mt-4 px-5 py-2.5 rounded-full border border-deep-charcoal font-label text-sm">
            Support Portal
          </Link>
        </div>
      ) : null}
    </AccountShell>
  );
}
