/**
 * Pure JavaScript Demonstration Authentication Service Interface.
 *
 * SECURITY NOTICE:
 * - Frontend demo session is NOT production security.
 * - NEVER stores real passwords or simulates external Google/OTP auth.
 * - Prepares consistent contract for future HTTP-only cookie backend auth.
 */

import {
  DEMO_OTP_FIXTURES,
  DEMO_SESSION_TTL_MS,
  SYNTHETIC_DEMO_ACCOUNTS,
} from "../lib/accountConstants.js";
import { EMAIL_REGEX, INDIAN_MOBILE_REGEX } from "../lib/checkoutValidation.js";

export function sanitizeNextPath(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return "/account";
  const trimmed = rawPath.trim();
  // Prevent open redirects (only allow single leading slash internal routes)
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) {
    return "/account";
  }
  return trimmed;
}

export function checkPasswordStrength(password = "") {
  const pwd = String(password || "");
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  const label =
    pwd.length === 0
      ? "Empty"
      : score <= 1
      ? "Weak"
      : score === 2
      ? "Fair"
      : score === 3
      ? "Good"
      : "Strong";

  return { score, label, meetsMinimum: pwd.length >= 8 && score >= 2 };
}

export function validateRegistrationInput(form = {}, existingEmails = [], existingMobiles = []) {
  const errors = {};
  if (!String(form.fullName || "").trim()) errors.fullName = "Enter full name.";
  const mobile = String(form.mobile || "").trim();
  if (!INDIAN_MOBILE_REGEX.test(mobile)) {
    errors.mobile = "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  } else if (existingMobiles.includes(mobile)) {
    errors.mobile = "This mobile number matches an existing synthetic demo record.";
  }

  const email = String(form.email || "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address.";
  } else if (existingEmails.map((e) => e.toLowerCase()).includes(email)) {
    errors.email = "This email matches an existing synthetic demo record.";
  }

  const strength = checkPasswordStrength(form.password);
  if (!strength.meetsMinimum) {
    errors.password = "Use at least 8 characters with mixed case, number or symbol.";
  }
  if (form.password !== form.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  if (!form.termsAccepted) {
    errors.termsAccepted = "Please acknowledge the demonstration notice.";
  }

  return { valid: Object.keys(errors).length === 0, errors, strength };
}

export function createDemoSession(accountId = SYNTHETIC_DEMO_ACCOUNTS[0].id, nowMs = Date.now()) {
  const account =
    SYNTHETIC_DEMO_ACCOUNTS.find((a) => a.id === accountId) || SYNTHETIC_DEMO_ACCOUNTS[0];
  return {
    mode: "synthetic-demo",
    accountId: account.id,
    profile: { ...account },
    createdAt: new Date(nowMs).toISOString(),
    expiresAtMs: nowMs + DEMO_SESSION_TTL_MS,
  };
}

export function isDemoSessionExpired(session, nowMs = Date.now()) {
  if (!session || typeof session !== "object" || !session.accountId) return true;
  if (!Number.isFinite(Number(session.expiresAtMs))) return true;
  return nowMs >= Number(session.expiresAtMs);
}

export function verifyOtpFixture(code, { attemptsUsed = 0 } = {}) {
  const clean = String(code || "").trim();
  if (attemptsUsed >= DEMO_OTP_FIXTURES.maxAttempts) {
    return { status: "locked", message: "Maximum demo verification attempts reached." };
  }
  if (!/^\d{6}$/.test(clean)) {
    return { status: "invalid", message: "Enter a 6-digit verification code." };
  }
  if (clean === DEMO_OTP_FIXTURES.expiredCode) {
    return { status: "expired", message: "This fixture code simulates an expired OTP." };
  }
  if (clean === DEMO_OTP_FIXTURES.validCode) {
    return {
      status: "verified-fixture",
      message: "Fixture code matched (demo only — no real OTP verified).",
    };
  }
  return { status: "invalid", message: "Incorrect verification code (fixture check)." };
}
