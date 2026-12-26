const env = require("../config/env");

/**
 * Isolated External Provider Service Interfaces (DISABLED in Phase 2A).
 * No live SMS, Email, WhatsApp, or OAuth calls are ever made.
 */
function getProviderStatus() {
  return {
    smsOtp: { enabled: env.providers.sms, mode: env.isTest ? "test-adapter" : "disabled" },
    emailVerification: { enabled: env.providers.email, mode: env.isTest ? "test-adapter" : "disabled" },
    passwordResetEmail: { enabled: env.providers.email, mode: env.isTest ? "test-adapter" : "disabled" },
    googleOauth: { enabled: env.providers.googleOauth, mode: "disabled" },
    whatsapp: { enabled: env.providers.whatsapp, mode: "disabled" },
  };
}

async function sendOtpPreview() {
  if (env.isTest) return { delivered: false, adapter: "test-noop" };
  return { delivered: false, reason: "External SMS/OTP provider is disabled in Phase 2A." };
}

async function sendEmailPreview() {
  if (env.isTest) return { delivered: false, adapter: "test-noop" };
  return { delivered: false, reason: "External email provider is disabled in Phase 2A." };
}

module.exports = { getProviderStatus, sendOtpPreview, sendEmailPreview };
