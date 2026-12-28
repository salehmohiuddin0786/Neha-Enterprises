/**
 * Phase 3 Backend Business Onboarding, Setup Wizard, Readiness Dashboard,
 * Valuation Policy, Excel Inspector & External Provider Service Adapter.
 */
import { apiClient, API_BASE_URL } from "@/lib/apiClient";

function readAdminCsrf() {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(/(?:^|; )neha_adm_csrf=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export const backendOnboardingApi = {
  getWizardState: () => apiClient.get("/admin/onboarding/wizard", { csrfContext: "admin" }),
  saveStage: (stageKey, data, ownerApproved = false) =>
    apiClient.post(`/admin/onboarding/wizard/${encodeURIComponent(stageKey)}`, { data, ownerApproved }, { csrfContext: "admin" }),
  getReadiness: () => apiClient.get("/admin/onboarding/readiness", { csrfContext: "admin" }),
  setValuationPolicy: (method, caApproved = false) =>
    apiClient.post("/admin/onboarding/valuation-policy", { method, caApproved }, { csrfContext: "admin" }),
  getProviders: () => apiClient.get("/admin/onboarding/providers", { csrfContext: "admin" }),
  inspectSpreadsheet: async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE_URL}/admin/onboarding/import/inspect`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": readAdminCsrf() },
      body: fd,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error?.message || `Inspection failed (${res.status}).`);
    return json;
  },
};
