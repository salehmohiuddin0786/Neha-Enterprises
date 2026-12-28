# Neha Enterprises — Payment Security (Phase 2D)

- **Live Gateways**: Disabled (no live payment processor credentials configured or charged).
- **Webhook Verification**: `POST /api/v1/webhooks/payments` validates `SHA-256` HMAC signatures using `crypto.timingSafeEqual` inside `verifyWebhookHmac` ([orderEngineService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/orderEngineService.js)) against `PAYMENT_WEBHOOK_SECRET`.
- **Idempotency**: Duplicate webhook event keys are ignored safely without double-capturing payments or double-emitting accounting events.
- **Controlled Refunds**: `POST /api/v1/admin/refunds` requires `canApproveRefunds` sensitive flag, blocks duplicate refund keys, and prevents total refunds from exceeding captured payment amounts (verified in `phase2d.test.js`).
- **Sensitive Data Handling**: Zero raw card PAN, CVV, bank credentials, or webhook secrets stored in MySQL or logged.
