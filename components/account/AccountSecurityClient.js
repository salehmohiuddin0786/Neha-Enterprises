"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";

export function AccountSecurityClient() {
  const { showToast } = useStore();
  const rows = [
    { title: "Change Password", desc: "Requires secure backend hashing & session rotation.", action: "Preview Reset Page", href: "/reset-password" },
    { title: "Mobile & Email Verification", desc: "Requires backend OTP & signed verification tokens.", action: "Preview Verification", href: "/verify-account" },
    { title: "Two-Factor Authentication (2FA)", desc: "Backend-dependent — TOTP/OTP enrollment disabled in Phase 1E.", action: "Unavailable in Demo", onClick: () => showToast("2FA requires backend integration") },
    { title: "Active Sessions & Devices", desc: "Only this local demo browser session exists; real device inventory is backend-only.", action: "Sign out other devices (Preview)", onClick: () => showToast("Multi-device session revocation requires backend") },
    { title: "Account Deletion Request", desc: "Preview request only — never performs destructive deletion in Phase 1E.", action: "Preview Request", onClick: () => showToast("Account deletion preview recorded — no account deleted") },
  ];

  return (
    <AccountShell title="Account Security" subtitle="Frontend preview only — never collects real credentials or fakes security state.">
      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.title} className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="font-headline text-label-lg">{r.title}</h2>
                <p className="text-xs text-muted-text mt-0.5">{r.desc}</p>
              </div>
            </div>
            {r.href ? (
              <Link href={r.href} className="px-4 py-2 rounded-full border border-deep-charcoal font-label text-xs shrink-0 text-center">{r.action}</Link>
            ) : (
              <button type="button" onClick={r.onClick} className="px-4 py-2 rounded-full border border-outline-variant font-label text-xs shrink-0">{r.action}</button>
            )}
          </div>
        ))}
      </div>
    </AccountShell>
  );
}
