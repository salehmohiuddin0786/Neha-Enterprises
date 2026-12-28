"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoadingButton } from "@/components/ui/LoadingSystem";
import { SYNTHETIC_DEMO_ACCOUNTS } from "@/lib/accountConstants";
import {
  checkPasswordStrength,
  validateRegistrationInput,
} from "@/services/accountAuthService";
import { apiClient, isBackendAuthEnabled } from "@/lib/apiClient";

export function RegisterClient() {
  const backendMode = isBackendAuthEnabled();
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState({});
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const strength = checkPasswordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError(null);
    const res = validateRegistrationInput(
      form,
      backendMode ? [] : SYNTHETIC_DEMO_ACCOUNTS.map((a) => a.email),
      backendMode ? [] : SYNTHETIC_DEMO_ACCOUNTS.map((a) => a.mobile)
    );
    setErrors(res.errors);
    if (!res.valid) {
      setValidated(false);
      return;
    }

    if (backendMode) {
      if (submitting) return;
      setSubmitting(true);
      try {
        await apiClient.post("/auth/register", {
          fullName: form.fullName,
          email: form.email,
          mobile: form.mobile,
          password: form.password,
          promoConsent: false,
        });
        setForm((p) => ({ ...p, password: "", confirmPassword: "" }));
        setValidated(true);
      } catch (err) {
        setForm((p) => ({ ...p, password: "", confirmPassword: "" }));
        setApiError(err?.message || "Registration failed.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Never persist or log submitted passwords
    setForm((p) => ({ ...p, password: "", confirmPassword: "" }));
    setValidated(true);
  };

  return (
    <AuthShell
      title="Create Account"
      subtitle="Demonstration registration form — zero real accounts are created and no passwords are stored."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <div>
          <label htmlFor="reg-name" className="font-label text-label-sm block mb-1">Full Name *</label>
          <input id="reg-name" type="text" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0" />
          {errors.fullName && <p className="text-xs text-error mt-1">{errors.fullName}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="reg-mobile" className="font-label text-label-sm block mb-1">Mobile Number *</label>
            <input id="reg-mobile" type="tel" maxLength={10} value={form.mobile} onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))} placeholder="10-digit Indian mobile" className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0" />
            {errors.mobile && <p className="text-xs text-error mt-1">{errors.mobile}</p>}
          </div>
          <div>
            <label htmlFor="reg-email" className="font-label text-label-sm block mb-1">Email Address *</label>
            <input id="reg-email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0" />
            {errors.email && <p className="text-xs text-error mt-1">{errors.email}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="reg-pwd" className="font-label text-label-sm block mb-1">Password (Cleared on Validate) *</label>
          <div className="relative">
            <input id="reg-pwd" type={showPwd ? "text" : "password"} autoComplete="off" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 pr-10 text-body-sm focus:border-deep-charcoal focus:ring-0" />
            <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label="Toggle password visibility" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text">
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs">
            <div className="flex-1 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
              <div
                className={`h-full transition-all ${
                  strength.score <= 1 ? "bg-error" : strength.score === 2 ? "bg-primary" : "bg-success"
                }`}
                style={{ width: `${(strength.score / 4) * 100}%` }}
              />
            </div>
            <span className="font-label text-muted-text">{strength.label}</span>
          </div>
          {errors.password && <p className="text-xs text-error mt-1">{errors.password}</p>}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="font-label text-label-sm block mb-1">Confirm Password *</label>
          <input id="reg-confirm" type="password" autoComplete="off" value={form.confirmPassword} onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0" />
          {errors.confirmPassword && <p className="text-xs text-error mt-1">{errors.confirmPassword}</p>}
        </div>

        <label className="inline-flex items-start gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={form.termsAccepted} onChange={(e) => setForm((p) => ({ ...p, termsAccepted: e.target.checked }))} className="mt-0.5 rounded text-primary focus:ring-primary" />
          <span>I understand this is a frontend demo form. No real account, OTP or verification email will be created.</span>
        </label>
        {errors.termsAccepted && <p className="text-xs text-error">{errors.termsAccepted}</p>}

        <LoadingButton
          type="submit"
          loading={submitting}
          loadingLabel="Creating account..."
          className="w-full py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90"
        >
          {backendMode ? "Create Account" : "Validate Registration Preview"}
        </LoadingButton>
        {apiError && <p role="alert" className="text-xs text-error">{apiError}</p>}
      </form>

      {validated && (
        <div className="mt-4 rounded-DEFAULT bg-tertiary border border-deep-charcoal/20 p-4 text-xs text-on-tertiary flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p><strong>Validation passed locally.</strong> Submitted password was immediately cleared and never stored. No OTP or email was sent.</p>
            <div className="flex gap-3 mt-2 font-label underline">
              <Link href="/verify-account">Preview Verification Flow →</Link>
              <Link href="/login">Go to Demo Sign In →</Link>
            </div>
          </div>
        </div>
      )}

      <p className="mt-5 text-center text-body-sm text-muted-text">
        Already have an account?{" "}
        <Link href="/login" className="text-on-surface font-label underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
