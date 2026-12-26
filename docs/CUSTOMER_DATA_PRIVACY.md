# Neha Enterprises — Customer Data Privacy (Phase 1E)

## Strict Frontend Protections

1. **Zero real passwords**: Password fields use `autoComplete="off"`, are wiped immediately after validation, and are never persisted or logged.
2. **Synthetic demo identities only**: Demo sessions use `aarav.demo@example.invalid` and `meera.demo@example.invalid` with unverified flags (`emailVerified: false`, `mobileVerified: false`).
3. **Promotional opt-out by default**: `DEFAULT_CUSTOMER_PREFERENCES` sets `promotionalEmail`, `promotionalSms`, and `promotionalWhatsapp` to `false`.
4. **Cross-account isolation**: Private account slices are keyed per `accountId`, and `demoLogout()` clears session and all in-memory account state immediately.
5. **No external uploads**: Attachment inputs on `/account/returns` and `/account/support` keep only the local filename preview and never upload files.
6. **Checkout PII**: Guest checkout personal details and addresses remain in React session memory only (never stored in `localStorage`).
7. **Corrupted storage safety**: All persisted keys use `readVersionedStorage` with schema validation and graceful fallback recovery.
