"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldAlert, UserCheck } from "lucide-react";
import { LoadingButton } from "@/components/ui/LoadingSystem";
import { SYNTHETIC_ADMIN_USERS, ADMIN_ROLES } from "@/lib/adminConstants";
import { apiClient, isBackendAuthEnabled } from "@/lib/apiClient";
import { useAdmin } from "./AdminProvider";
import { AdminShell } from "./AdminShell";

export function AdminLoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/admin";
  const nextPath = rawNext.startsWith("/admin") ? rawNext : "/admin";
  const { adminLogin, hydrateBackendAdminSession } = useAdmin();
  const backendMode = isBackendAuthEnabled();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState(null);

  return (
    <div className="min-h-screen bg-deep-charcoal text-on-deep-charcoal flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-xl bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-4">
          <span className="w-9 h-9 rounded-sm bg-primary text-on-primary font-display flex items-center justify-center">N</span>
          <div>
            <p className="font-display text-headline-sm leading-none">NEHA ERP</p>
            <p className="text-[11px] font-label text-muted-text tracking-wider">ADMINISTRATION PORTAL</p>
          </div>
        </div>

        <h1 className="font-display text-headline-lg">{backendMode ? "Admin Sign In" : "Admin Demo Sign In"}</h1>
        <p className="text-body-sm text-muted-text mt-1">
          {backendMode
            ? "Sign in with your backend staff account. Sessions use HttpOnly cookies and server-enforced RBAC."
            : "Select a synthetic role identity to inspect permissions. Zero real passwords collected or stored."}
        </p>

        <div className="mt-4 rounded-DEFAULT bg-warm-cream border border-primary/40 p-3 flex items-start gap-2 text-xs">
          <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>Strictly separate from customer login. Frontend role guards are preview UI only — backend APIs must enforce security.</span>
        </div>

        {!backendMode && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SYNTHETIC_ADMIN_USERS.map((u) => {
            const roleLabel = ADMIN_ROLES.find((r) => r.id === u.role)?.short || u.role;
            return (
              <button
                key={u.id}
                type="button"
                data-testid={`admin-login-${u.id}`}
                onClick={() => {
                  adminLogin(u.id);
                  router.push(nextPath);
                }}
                className="p-3.5 rounded-DEFAULT border border-outline-variant bg-surface-container hover:border-deep-charcoal hover:bg-warm-cream text-left transition-colors"
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-headline text-label-lg truncate">{roleLabel}</span>
                </div>
                <p className="text-xs text-muted-text mt-0.5 truncate">{u.name}</p>
              </button>
            );
          })}
        </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (submitting) return;
            if (backendMode) {
              setSubmitting(true);
              setMsg(null);
              try {
                const res = await apiClient.post("/admin/auth/login", { identifier: identifier.trim(), password }, { csrfContext: "admin" });
                hydrateBackendAdminSession?.(res?.data);
                setPassword("");
                router.push(nextPath);
              } catch (err) {
                setPassword("");
                // NEVER silently fall back to demo admin auth when backend fails
                setMsg(err?.message || "Admin backend authentication failed.");
              } finally {
                setSubmitting(false);
              }
              return;
            }
            setPassword("");
            setMsg("Credential login is disabled in demo mode. Use one of the synthetic role buttons above or set NEXT_PUBLIC_AUTH_MODE=backend.");
          }}
          className="mt-5 pt-4 border-t border-outline-variant flex flex-col gap-2.5"
        >
          <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Staff email or mobile" className="rounded-DEFAULT border border-outline-variant px-3.5 py-2 text-body-sm" />
          <input type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (never stored)" className="rounded-DEFAULT border border-outline-variant px-3.5 py-2 text-body-sm" />
          <LoadingButton
            type="submit"
            loading={submitting}
            loadingLabel="Signing in..."
            className="py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs"
          >
            {backendMode ? "Sign In (Backend)" : "Preview Credential Login"}
          </LoadingButton>
          {msg && <p className="text-xs text-muted-text">{msg}</p>}
        </form>

        <div className="mt-4 flex justify-between text-xs font-label text-muted-text">
          <Link href="/admin/forgot-password" className="underline">Forgot password?</Link>
          <Link href="/" className="underline">← Storefront</Link>
        </div>
      </div>
    </div>
  );
}

export function AdminForgotView() {
  const [sent, setSent] = useState(false);
  return (
    <div className="min-h-screen bg-surface-container flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-xl bg-surface border border-outline-variant p-6 sm:p-8 flex flex-col gap-4">
        <h1 className="font-display text-headline-lg">Admin Password Recovery</h1>
        <p className="text-xs text-muted-text">Preview only — no reset emails or tokens are generated in Phase 1F.</p>
        <input type="email" placeholder="staff@example.invalid" className="rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm" />
        <button type="button" onClick={() => setSent(true)} className="py-2.5 rounded-full bg-primary text-on-primary font-label text-xs">Preview Recovery Request</button>
        {sent && <p className="text-xs rounded-DEFAULT bg-warm-cream p-3">No email sent — backend reset workflow required.</p>}
        <Link href="/admin/login" className="text-xs font-label underline">← Back to Admin Login</Link>
      </div>
    </div>
  );
}

export function AdminProfileView() {
  const { adminSession } = useAdmin();
  const u = adminSession?.user;
  return (
    <AdminShell title="Admin Profile" subtitle="Active synthetic administrator identity (demo session).">
      <div className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-3 text-body-sm max-w-xl">
        <p><strong>Name:</strong> {u?.name}</p>
        <p><strong>Role:</strong> {u?.role}</p>
        <p><strong>Department:</strong> {u?.department}</p>
        <p><strong>Location:</strong> {u?.location}</p>
        <p><strong>Email:</strong> {u?.email}</p>
        <p className="text-xs text-muted-text">Real profile updates and MFA enrollment require backend auth integration.</p>
      </div>
    </AdminShell>
  );
}

export function AdminSecurityView() {
  return (
    <AdminShell title="Admin Security" subtitle="Production controls required prior to deployment.">
      <div className="rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-3 text-body-sm">
        <p><strong>Password &amp; MFA:</strong> Deferred to server-side auth (Argon2id + TOTP/WebAuthn).</p>
        <p><strong>Session Management:</strong> Active demo session uses 2-hour TTL in isolated storage key <code className="font-mono text-xs">neha_v3_admin_session</code>.</p>
        <p><strong>API Authorization:</strong> Every admin route and sensitive cost/margin field must be enforced server-side.</p>
      </div>
    </AdminShell>
  );
}
