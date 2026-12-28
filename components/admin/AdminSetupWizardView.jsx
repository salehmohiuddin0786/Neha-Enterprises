"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "./AdminShell";
import { FormSection, StatusBadge } from "./AdminPrimitives";
import {
  FormSkeleton,
  InlineSpinner,
  LoadErrorState,
  LoadingButton,
} from "@/components/ui/LoadingSystem";
import { isBackendAuthEnabled } from "@/lib/apiClient";
import { backendOnboardingApi } from "@/services/backendOnboardingService";

const INPUT_CLS = "rounded-DEFAULT border border-outline-variant px-3 py-2 text-body-sm bg-surface w-full";

export function AdminSetupWizardView() {
  const backendMode = isBackendAuthEnabled();
  const [stages, setStages] = useState([]);
  const [activeKey, setActiveKey] = useState("business_info");
  const [draft, setDraft] = useState({});
  const [approved, setApproved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingWizard, setLoadingWizard] = useState(() => backendMode);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [inspectingFile, setInspectingFile] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [valMethod, setValMethod] = useState("");
  const [caAck, setCaAck] = useState(false);
  const [inspectRes, setInspectRes] = useState(null);

  const loadWizard = () => {
    setLoadingWizard(true);
    setErr(null);
    backendOnboardingApi.getWizardState()
      .then((res) => {
        const list = res?.data?.stages || [];
        setStages(list);
        const cur = list.find((s) => s.key === activeKey);
        if (cur) setDraft(cur.data || {});
      })
      .catch((e) => setErr(e?.message || "Super Admin access required for Business Setup Wizard."))
      .finally(() => setLoadingWizard(false));
  };

  useEffect(() => {
    if (!backendMode) return;
    loadWizard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendMode]);

  const selectStage = (s) => {
    setActiveKey(s.key);
    setDraft(s.data || {});
    setApproved(false);
    setMsg(null);
    setErr(null);
  };

  const saveStage = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      await backendOnboardingApi.saveStage(activeKey, draft, approved);
      setMsg(`Saved stage "${activeKey}" to MySQL.`);
      loadWizard();
    } catch (e2) {
      setErr(e2?.message || "Failed to save stage.");
    } finally {
      setSaving(false);
    }
  };

  if (!backendMode) {
    return (
      <AdminShell title="Business Setup Wizard" subtitle="10-Stage Super Admin onboarding (Demo Preview). Switch NEXT_PUBLIC_AUTH_MODE=backend to save real business configuration.">
        <FormSection title="Onboarding Stages">
          <p className="text-body-sm text-muted-text">Zero fictional business details, GSTINs, addresses, or opening balances are pre-populated.</p>
        </FormSection>
      </AdminShell>
    );
  }

  const curStage = stages.find((s) => s.key === activeKey);

  return (
    <AdminShell title="Business Setup Wizard (10 Stages)" subtitle="Super Admin only. Saves real progress without inventing legal details, GST rates, or opening balances.">
      <div className="flex flex-wrap gap-2 mb-5">
        {stages.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => selectStage(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-label border ${activeKey === s.key ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal" : "bg-surface border-outline-variant"}`}
          >
            {s.stage}. {s.label} {s.saved ? "✓" : ""}
          </button>
        ))}
        <Link href="/admin/readiness" className="px-3 py-1.5 rounded-full text-xs font-label bg-primary text-on-primary">View Readiness →</Link>
      </div>

      {loadingWizard && stages.length === 0 && <FormSkeleton fields={6} />}
      {err && (
        <div className="mb-4">
          <LoadErrorState title="Setup wizard error" message={err} onRetry={loadWizard} />
        </div>
      )}
      {msg && <div role="status" className="mb-4 rounded-DEFAULT bg-fresh-lime/30 p-3 text-body-sm">{msg}</div>}

      {curStage && (
        <FormSection title={`Stage ${curStage.stage}: ${curStage.label}`} description={`Approval gate: ${curStage.approval}`}>
          <form onSubmit={saveStage} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {activeKey === "business_info" && (
              <>
                <label className="text-xs font-label">Display Brand<input className={INPUT_CLS} value={draft.displayName || "Neha Enterprises"} onChange={(e) => setDraft({ ...draft, displayName: e.target.value })} /></label>
                <label className="text-xs font-label">Legal Business Name<input className={INPUT_CLS} value={draft.legalName || ""} onChange={(e) => setDraft({ ...draft, legalName: e.target.value })} placeholder="Required before tax invoicing" /></label>
                <label className="text-xs font-label sm:col-span-2">Registered Office Address<input className={INPUT_CLS} value={draft.address || ""} onChange={(e) => setDraft({ ...draft, address: e.target.value })} /></label>
                <label className="text-xs font-label">Official Email<input type="email" className={INPUT_CLS} value={draft.email || ""} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
                <label className="text-xs font-label">Official Mobile<input className={INPUT_CLS} value={draft.mobile || ""} onChange={(e) => setDraft({ ...draft, mobile: e.target.value })} /></label>
              </>
            )}
            {activeKey === "tax_config" && (
              <>
                <label className="text-xs font-label">GST Status
                  <select className={INPUT_CLS} value={draft.gstStatus || ""} onChange={(e) => setDraft({ ...draft, gstStatus: e.target.value })}>
                    <option value="">Select…</option>
                    <option value="registered">GST Registered</option>
                    <option value="composition">Composition Scheme</option>
                    <option value="unregistered">Unregistered</option>
                  </select>
                </label>
                <label className="text-xs font-label">GSTIN<input className={INPUT_CLS} value={draft.gstin || ""} onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })} placeholder="Unset until verified" /></label>
                <label className="text-xs font-label">State Code<input className={INPUT_CLS} value={draft.stateCode || ""} onChange={(e) => setDraft({ ...draft, stateCode: e.target.value })} /></label>
                <label className="text-xs font-label">Pricing Mode
                  <select className={INPUT_CLS} value={draft.pricingMode || ""} onChange={(e) => setDraft({ ...draft, pricingMode: e.target.value })}>
                    <option value="">Unconfigured</option>
                    <option value="inclusive">Tax Inclusive</option>
                    <option value="exclusive">Tax Exclusive</option>
                  </select>
                </label>
              </>
            )}
            {activeKey === "document_config" && (
              <>
                <label className="text-xs font-label">Invoice Prefix<input className={INPUT_CLS} value={draft.invoicePrefix || ""} onChange={(e) => setDraft({ ...draft, invoicePrefix: e.target.value })} /></label>
                <label className="text-xs font-label">PO Prefix<input className={INPUT_CLS} value={draft.poPrefix || ""} onChange={(e) => setDraft({ ...draft, poPrefix: e.target.value })} /></label>
                <label className="text-xs font-label">Quotation Prefix<input className={INPUT_CLS} value={draft.quotePrefix || ""} onChange={(e) => setDraft({ ...draft, quotePrefix: e.target.value })} /></label>
                <label className="text-xs font-label">Credit Note Prefix<input className={INPUT_CLS} value={draft.creditNotePrefix || ""} onChange={(e) => setDraft({ ...draft, creditNotePrefix: e.target.value })} /></label>
              </>
            )}
            {!["business_info", "tax_config", "document_config"].includes(activeKey) && (
              <label className="text-xs font-label sm:col-span-2">Configuration Notes (JSON-safe summary)
                <textarea rows={3} className={INPUT_CLS} value={draft.notes || ""} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Record owner/CA-approved configuration details here…" />
              </label>
            )}
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-label">
              <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
              Explicit owner/CA approval recorded for this stage
            </label>
            <div className="sm:col-span-2">
              <LoadingButton
                type="submit"
                loading={saving}
                loadingLabel="Saving stage..."
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-label"
              >
                Save Stage Progress
              </LoadingButton>
            </div>
          </form>
        </FormSection>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
        <FormSection title="Inventory Valuation Policy (CA Approval Gate)" description="FIFO tracks oldest purchase layers first; Weighted-Average smooths unit cost across stock. Locked after first journal posting.">
          <div className="flex flex-col gap-3 text-body-sm">
            <select className={INPUT_CLS} value={valMethod} onChange={(e) => setValMethod(e.target.value)}>
              <option value="">Select approved policy…</option>
              <option value="fifo">FIFO (First-In, First-Out)</option>
              <option value="weighted_average">Weighted Average Cost</option>
            </select>
            <label className="flex items-center gap-2 text-xs font-label"><input type="checkbox" checked={caAck} onChange={(e) => setCaAck(e.target.checked)} /> Confirmed by Owner / Chartered Accountant</label>
            <LoadingButton
              loading={savingPolicy}
              loadingLabel="Recording policy..."
              disabled={!valMethod || !caAck}
              onClick={async () => {
                if (savingPolicy) return;
                setSavingPolicy(true);
                try {
                  setErr(null);
                  await backendOnboardingApi.setValuationPolicy(valMethod, caAck);
                  setMsg(`Approved valuation policy: ${valMethod}`);
                } catch (e) {
                  setErr(e?.message || "Failed to save policy.");
                } finally {
                  setSavingPolicy(false);
                }
              }}
              className="self-start px-5 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal text-xs font-label"
            >
              Record Approved Policy
            </LoadingButton>
          </div>
        </FormSection>

        <FormSection title="Read-Only Excel / CSV Inspector" description="Inspect worksheets, headers, and sample rows WITHOUT modifying MySQL. Real import requires explicit column mapping & Super Admin approval.">
          <div className="flex items-center gap-3 flex-wrap">
            <input type="file" accept=".xlsx,.csv" disabled={inspectingFile} onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setInspectingFile(true);
              try {
                setErr(null);
                const r = await backendOnboardingApi.inspectSpreadsheet(f);
                setInspectRes(r?.data || null);
              } catch (e2) {
                setErr(e2?.message || "Inspection failed.");
              } finally {
                setInspectingFile(false);
              }
            }} className="text-xs" />
            {inspectingFile && (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-text font-label">
                <InlineSpinner size="sm" />
                Inspecting file...
              </span>
            )}
          </div>
          {inspectRes && (
            <div className="mt-3 text-xs flex flex-col gap-1.5">
              <StatusBadge status="Draft" />
              <p>File: <strong>{inspectRes.fileName}</strong> ({inspectRes.sizeBytes} B) — <strong>Read-only</strong></p>
              {(inspectRes.sheets || []).map((sh) => (
                <p key={sh.name} className="font-mono text-[11px]">{sh.name}: {sh.rowCount} rows · {sh.headers.length} cols</p>
              ))}
            </div>
          )}
        </FormSection>
      </div>
    </AdminShell>
  );
}
