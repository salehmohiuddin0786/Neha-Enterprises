/**
 * Payment Service Interface (Frontend Preview Only).
 *
 * STRICT SECURITY RULE:
 * - Never collect card numbers, CVV, UPI PINs, OTPs or banking passwords.
 * - Never generate live QR codes or trigger payment requests.
 * - Never fabricate EMI plans or financing terms.
 */

export const PAYMENT_METHODS = [
  {
    id: "upi",
    label: "UPI",
    enabled: true,
    previewOnly: true,
    description: "Preview only — no UPI ID, QR code or PIN collected.",
  },
  {
    id: "credit-card",
    label: "Credit Card",
    enabled: true,
    previewOnly: true,
    description: "Preview only — no card number, expiry or CVV collected.",
  },
  {
    id: "debit-card",
    label: "Debit Card",
    enabled: true,
    previewOnly: true,
    description: "Preview only — no card number or PIN collected.",
  },
  {
    id: "net-banking",
    label: "Net Banking",
    enabled: true,
    previewOnly: true,
    description: "Preview only — no bank credentials or OTP collected.",
  },
  {
    id: "cod",
    label: "Cash on Delivery",
    enabled: true,
    previewOnly: true,
    description: "Preview only — eligibility confirmed after backend setup.",
  },
  {
    id: "emi",
    label: "EMI / Financing",
    enabled: true,
    previewOnly: true,
    description: "Preview only — financing terms & bank eligibility not yet configured.",
  },
  {
    id: "store-payment",
    label: "Pay at Store",
    enabled: true,
    previewOnly: true,
    description: "Preview only — confirm store availability before visit.",
  },
];

export function getEnabledPaymentMethods() {
  return PAYMENT_METHODS.filter((m) => m.enabled);
}

/**
 * Contract placeholder for future gateway adapter (e.g. Razorpay / Stripe).
 */
export async function createPaymentIntentPreview({ orderRef, amountPaise, methodId }) {
  return {
    mode: "demo-preview",
    orderRef,
    amountPaise,
    methodId,
    gatewayTransactionId: null,
    status: "not_initiated",
    message: "Demo mode: no live payment request was created.",
  };
}
