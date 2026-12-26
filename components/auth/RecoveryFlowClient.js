"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { DEMO_OTP_FIXTURES } from "@/lib/accountConstants";
import { checkPasswordStrength, verifyOtpFixture } from "@/services/accountAuthService";

export function RecoveryFlowClient({ mode = "forgot" }) {
  const [target, setTarget] = useState("");
  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (mode === "forgot") {
    return (
      <AuthShell
        title="Forgot Password"
        subtitle="Preview password recovery request. No reset email or SMS is sent in Phase 1E."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!target.trim()) {
              setFeedback("Enter an email address or 10-digit mobile number.");
              return;
            }
            setFeedback(
              "Demo preview only: No real reset token, email or SMS was sent. Use the links below to preview verification and reset screens."
            );
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <label htmlFor="fp-target" className="font-label text-label-sm block mb-1">
              Registered Email or Mobile
            </label>
            <input
              id="fp-target"
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="synthetic@example.com or 9000000001"
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm focus:border-deep-charcoal focus:ring-0"
            />
          </div>
          <button type="submit" className="py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
            Preview Recovery Request
          </button>
          {feedback && (
            <p className="rounded-DEFAULT bg-warm-cream border border-outline-variant p-3 text-xs">
              {feedback}
            </p>
          )}
          <div className="flex flex-wrap gap-3 text-xs font-label underline">
            <Link href="/verify-account">Preview OTP Verification →</Link>
            <Link href="/reset-password">Preview Reset Password →</Link>
          </div>
        </form>
      </AuthShell>
    );
  }

  if (mode === "verify") {
    return (
      <AuthShell
        title="Verify Account"
        subtitle={`Isolated OTP fixture preview (valid: ${DEMO_OTP_FIXTURES.validCode}, expired: ${DEMO_OTP_FIXTURES.expiredCode}).`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = verifyOtpFixture(otp, { attemptsUsed: attempts });
            if (res.status !== "verified-fixture") setAttempts((a) => a + 1);
            setFeedback(`${res.message} (Status: ${res.status})`);
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <label htmlFor="otp-input" className="font-label text-label-sm block mb-1">
              6-Digit Verification Code (Fixture Preview)
            </label>
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6 digits"
              className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 font-mono tracking-widest text-body-md focus:border-deep-charcoal focus:ring-0"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-text">
            <span>Attempts used: {attempts} / {DEMO_OTP_FIXTURES.maxAttempts}</span>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={() => {
                setCooldown(DEMO_OTP_FIXTURES.resendCooldownSeconds);
                setFeedback("Resend timer preview started (no real OTP sent).");
              }}
              className="font-label underline disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code (preview)"}
            </button>
          </div>
          <button type="submit" className="py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
            Test Verification Code
          </button>
          {feedback && (
            <p className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 text-xs">
              {feedback}
            </p>
          )}
        </form>
      </AuthShell>
    );
  }

  // mode === "reset"
  const strength = checkPasswordStrength(password);
  return (
    <AuthShell
      title="Reset Password"
      subtitle="Frontend password reset preview — submitted passwords are never persisted."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!strength.meetsMinimum) {
            setFeedback("Choose a stronger password (8+ chars with mixed case, number or symbol).");
            return;
          }
          if (password !== confirm) {
            setFeedback("Passwords do not match.");
            return;
          }
          setPassword("");
          setConfirm("");
          setFeedback("Reset preview validated locally. Backend reset tokens are deferred.");
        }}
        className="flex flex-col gap-4"
      >
        <div>
          <label htmlFor="rst-pwd" className="font-label text-label-sm block mb-1">New Password</label>
          <input id="rst-pwd" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm" />
          <p className="text-xs text-muted-text mt-1">Strength: {strength.label}</p>
        </div>
        <div>
          <label htmlFor="rst-cfm" className="font-label text-label-sm block mb-1">Confirm New Password</label>
          <input id="rst-cfm" type="password" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-DEFAULT border border-outline-variant px-3.5 py-2.5 text-body-sm" />
        </div>
        <button type="submit" className="py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
          Preview Password Reset
        </button>
        {feedback && (
          <p className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 text-xs">
            {feedback}
          </p>
        )}
      </form>
    </AuthShell>
  );
}
