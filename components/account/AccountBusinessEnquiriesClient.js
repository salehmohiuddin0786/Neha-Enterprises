"use client";

import Link from "next/link";
import { Building2 } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";

export function AccountBusinessEnquiriesClient() {
  const { accountBusinessEnquiries } = useStore();
  return (
    <AccountShell title="Business Enquiries" subtitle="Connected to /business. Demonstration preview records only.">
      <div className="flex justify-end">
        <Link href="/business" className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">
          New Bulk Enquiry Preview
        </Link>
      </div>
      {accountBusinessEnquiries.length === 0 ? (
        <div className="rounded-xl bg-soft-lavender border border-outline-variant p-10 text-center">
          <Building2 className="w-9 h-9 mx-auto text-on-soft-lavender mb-2" />
          <p className="font-headline text-headline-sm">No local business enquiries recorded</p>
          <p className="text-xs text-muted-text mt-1">Submit the local preview form on /business while signed into a demo account to inspect records here.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {accountBusinessEnquiries.map((q) => (
            <li key={q.id} className="rounded-xl bg-surface border border-outline-variant p-5 text-body-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-mono font-label">{q.id}</span>
                <span className="text-xs text-muted-text">{q.status}</span>
              </div>
              <p className="font-headline mt-1">{q.businessName} · {q.category} (×{q.quantity})</p>
              {q.budget && <p className="text-xs text-muted-text">Est. budget: {q.budget}</p>}
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
