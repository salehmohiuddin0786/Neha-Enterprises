# Neha Enterprises — Payment Integration Contract (Preview Only)

Defined in [services/paymentService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/paymentService.js).

## Enabled Preview Methods (7)

`upi`, `credit-card`, `debit-card`, `net-banking`, `cod`, `emi`, `store-payment`.

## Strict Security Guarantees

- **Zero credential collection**: No card numbers, expiry, CVV, UPI PINs, OTPs, or banking passwords.
- **Zero live requests**: No QR generation, no gateway SDK calls, no fabricated EMI/financing terms.
- **Future Adapter Contract**: `createPaymentIntentPreview({ orderRef, amountPaise, methodId })` establishes the clean boundary to swap in a real server-side gateway adapter (Razorpay/Stripe/etc.) in a future backend phase.
