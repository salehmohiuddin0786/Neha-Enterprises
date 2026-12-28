"use client";

import Link from "next/link";
import { Cpu, Copy, Trash2, Printer } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/hooks/useStore";
import { evaluatePcCompatibility, calculateBudgetSummary } from "@/lib/pcCompatibilityEngine";
import { formatINR } from "@/lib/format";
import { useRouter } from "next/navigation";

export function AccountPcBuildsClient() {
  const router = useRouter();
  const { savedPcBuilds, loadPcBuild, duplicatePcBuild, deletePcBuild, showToast } = useStore();

  return (
    <AccountShell
      title="My Saved PC Builds"
      subtitle="Reuses your PC Builder storage and 16-rule compatibility engine. Technical fixtures can never enter the commercial cart."
    >
      {savedPcBuilds.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10 text-center">
          <Cpu className="w-9 h-9 mx-auto text-muted-text mb-2" />
          <p className="font-headline text-headline-sm">No saved PC builds yet</p>
          <Link href="/build-pc" className="inline-block mt-4 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-sm">
            Open Custom PC Builder
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {savedPcBuilds.map((b) => {
            const evalRes = evaluatePcCompatibility(b.slots || {});
            const budget = calculateBudgetSummary(b.slots || {}, b.budget);
            const hasFixture = Object.values(b.slots || {}).some((s) => s?.isTestFixture);
            return (
              <article key={b.id} className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-sm">{b.name}</h2>
                    <p className="text-xs text-muted-text">
                      Mode: {b.mode} · {Object.keys(b.slots || {}).length} part(s) · Status: <strong>{evalRes.overallStatus}</strong>
                      {hasFixture && " · Contains non-commercial test fixtures"}
                    </p>
                  </div>
                  <span className="font-mono text-headline-sm tabular-nums">{formatINR(budget.totalPrice)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      loadPcBuild(b);
                      router.push("/build-pc");
                    }}
                    className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs"
                  >
                    Open &amp; Edit
                  </button>
                  <button type="button" onClick={() => duplicatePcBuild(b.id)} className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-outline-variant font-label text-xs">
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-outline-variant font-label text-xs">
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (hasFixture) {
                        showToast("Technical test fixtures cannot enter the commercial cart");
                        return;
                      }
                      showToast("Open build in /build-pc to verify compatibility & add to cart");
                    }}
                    className="px-4 py-2 rounded-full border border-primary text-primary font-label text-xs"
                  >
                    Add Build Check
                  </button>
                  <button type="button" onClick={() => deletePcBuild(b.id)} className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-error font-label text-xs">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AccountShell>
  );
}
