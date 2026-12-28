"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Smartphone, Mail, UserCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoadingButton } from "@/components/ui/LoadingSystem";
import { SYNTHETIC_DEMO_ACCOUNTS } from "@/lib/accountConstants";
import { sanitizeNextPath } from "@/services/accountAuthService";
import { apiClient, isBackendAuthEnabled } from "@/lib/apiClient";
import { useStore } from "@/hooks/useStore";

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const { demoLogin, showToast } = useStore();
  const backendMode = isBackendAuthEnabled();

  const [tab, setTab] = useState("email"); // "email" | "mobile" | "otp"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [msg, setMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setMsg("Enter your mobile number or email address to preview validation.");
      return;
    }
    if (tab !== "otp" && !password) {
      setMsg("Enter your password.");
      return;
    }

    if (backendMode && tab !== "otp") {
      setSubmitting(true);
      setMsg(null);
      try {
        await apiClient.post("/auth/login", { identifier: identifier.trim(), password });
        setPassword("");
        router.push(nextPath);
      } catch (err) {
        setPassword("");
        // NEVER silently fall back to demo authentication when backend fails
        setMsg(err?.message || "Backend authentication failed.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setPassword("");
    setMsg(
      tab === "otp" && backendMode
        ? "SMS/OTP delivery is disabled in Phase 2A. Sign in with email/mobile and password."
        : "Live credential login is disabled in demo mode (no real passwords accepted or persisted). Use one of the synthetic demo accounts below or enable NEXT_PUBLIC_AUTH_MODE=backend."
    );
  };

  const handleDemoEnter = (acctId) => {
    demoLogin(acctId);
    router.push(nextPath);
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle="Choose a preview method or enter directly using a synthetic demo account."
    >
      {/* Dedicated Synthetic Demo Account Buttons */}
      <div className="rounded-xl bg-warm-cream border border-outline-variant p-4 mb-6 flex flex-col gap-2.5">
        <p className="font-label text-label-sm text-on-warm-cream">
          EXPLORE WITH SYNTHETIC DEMO ACCOUNTS
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SYNTHETIC_DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.id}
              type="button"
              data-testid={`demo-login-${acct.id}`}
              onClick={() => handleDemoEnter(acct.id)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">{acct.displayName.replace(" (Synthetic)", "")}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Method Switcher */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { id: "email", label: "Email & Password", Icon: Mail },
          { id: "mobile", label: "Mobile & Password", Icon: Smartphone },
          { id: "otp", label: "Mobile OTP Preview", Icon: Smartphone },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-xs border ${
              tab === t.id
                ? "bg-soft-lavender border-deep-charcoal text-on-soft-lavender"
                : "border-outline-variant text-muted-text"
            }`}
          >
            <t.Icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div>
          <label htmlFor="login-id" className="font-label text-label-sm block mb-1">
            {tab === "email" ? "Email Address" : "10-digit Mobile Number"}
          </label>
          <input
            id="login-id"
            type={tab === "email" ? "email" : "tel"}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={tab === "email" ? "you@example.com" : "9000000001"}
            className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
          />
        </div>

        {tab !== "otp" && (
          <div>
            <label htmlFor="login-pwd" className="font-label text-label-sm block mb-1">
              Password (Preview Only — Never Stored)
            </label>
            <div className="relative">
              <input
                id="login-pwd"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 pr-10 text-body-sm focus:border-deep-charcoal focus:ring-0"
              />
              <button
                type="button"
                aria-label={showPwd ? "Hide password" : "Show password"}
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            <span>Remember me (UI preview)</span>
          </label>
          <Link href="/forgot-password" className="text-primary underline font-label">
            Forgot password?
          </Link>
        </div>

        {msg && (
          <p className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 text-xs text-on-surface">
            {msg}
          </p>
        )}

        <LoadingButton
          type="submit"
          loading={submitting}
          loadingLabel="Signing in..."
          className="w-full py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90"
        >
          {tab === "otp" ? "Preview OTP Request" : backendMode ? "Sign In" : "Preview Sign In"}
        </LoadingButton>

        <button
          type="button"
          onClick={() => showToast("Google Sign-In preview — requires OAuth backend integration")}
          className="w-full py-2.5 rounded-full border border-outline-variant font-label text-label-sm hover:border-deep-charcoal"
        >
          Continue with Google (Preview Only)
        </button>
      </form>

      <p className="mt-5 text-center text-body-sm text-muted-text">
        New to Neha Enterprises?{" "}
        <Link href="/register" className="text-on-surface font-label underline">
          Create account
        </Link>
      </p>
    </AuthShell>
  );
}
