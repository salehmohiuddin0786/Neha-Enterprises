"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "./AdminShell";
import { FormSection, MetricCard, StatusBadge } from "./AdminPrimitives";
import { DashboardSkeleton, LoadErrorState } from "@/components/ui/LoadingSystem";
import { isBackendAuthEnabled } from "@/lib/apiClient";
import { backendOnboardingApi } from "@/services/backendOnboardingService";

export function AdminReadinessView() {
  const backendMode = isBackendAuthEnabled();
  const [data, setData] = useState(null);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(() => backendMode);
  const [err, setErr] = useState(null);

  const loadReadiness = () => {
    setLoading(true);
    setErr(null);
    Promise.all([
      backendOnboardingApi.getReadiness(),
      backendOnboardingApi.getProviders(),
    ]).then(([r, p]) => {
      setData(r?.data || null);
      setProviders(p?.data?.providers || []);
    }).catch((e) => setErr(e?.message || "Failed to load readiness status."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!backendMode) return;
    loadReadiness();
  }, [backendMode]);

  if (!backendMode) {
    return (
      <AdminShell title="Business Readiness Dashboard" subtitle="Derived strictly from live MySQL configurations in backend mode.">
        <FormSection title="Live Readiness Unavailable in Demo Mode">
          <p className="text-body-sm text-muted-text">Set <code className="font-mono">NEXT_PUBLIC_AUTH_MODE=backend</code> to inspect actual readiness gates. Zero arbitrary completion percentages fabricated.</p>
        </FormSection>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Business Readiness Dashboard" subtitle="18 live MySQL launch gates — zero arbitrary completion percentages.">
      {loading && !data && <DashboardSkeleton cardCount={3} />}
      {err && (
        <div className="mb-4">
          <LoadErrorState title="Unable to load readiness status" message={err} onRetry={loadReadiness} />
        </div>
      )}
      {data && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <MetricCard label="Live Launch Gate" value={data.liveReady ? "READY" : "NOT READY"} accent={data.liveReady ? "bg-fresh-lime" : "bg-warm-cream"} />
            <MetricCard label="Configured Domains" value={`${data.configuredCount} / ${data.totalDomains}`} accent="bg-soft-blue" />
            <MetricCard label="Setup Wizard" value="10 Stages" sub="Super Admin controlled" accent="bg-soft-lavender" />
          </div>

          <div className="flex gap-2">
            <Link href="/admin/setup" className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-label">Open Business Setup Wizard →</Link>
          </div>

          <FormSection title="18 Domain Readiness Checks">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(data.domains || []).map((d) => (
                <div key={d.key} className="rounded-DEFAULT border border-outline-variant p-3.5 bg-surface flex flex-col gap-1.5 text-body-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-sm">{d.label}</span>
                    <StatusBadge status={d.status === "configured" ? "Active" : "Pending"} />
                  </div>
                  <p className="text-xs font-mono text-muted-text">{d.status}</p>
                  {d.blocks?.length > 0 && <p className="text-xs text-muted-text">Blocks: {d.blocks.join(", ")}</p>}
                </div>
              ))}
            </div>
          </FormSection>

          <FormSection title="External Providers (Disabled Until Approved)">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {providers.map((p) => (
                <div key={p.key} className="rounded-DEFAULT border border-outline-variant p-3 text-xs bg-surface-container">
                  <p className="font-label">{p.label}</p>
                  <p className="font-mono text-muted-text mt-1">{p.status}</p>
                  <p className="text-muted-text mt-1">{p.note}</p>
                </div>
              ))}
            </div>
          </FormSection>
        </div>
      )}
    </AdminShell>
  );
}
