# Neha Enterprises — API Security Architecture (Phase 2A)

- **Helmet Security Headers**: Hides `X-Powered-By`, sets `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-site`, CSP enabled in production.
- **Restricted CORS**: Allowlist configured via `ALLOWED_ORIGINS` (`credentials: true`); disallowed origins rejected with `403`.
- **Body Size Limits**: JSON `256kb`, URL-encoded `64kb`.
- **Rate Limiting**: General API (`300 / 15min`), stricter authentication endpoints (`AUTH_RATE_LIMIT_MAX=20 / 15min` prod/dev, `25` in test suite — verified `429 RATE_LIMITED`).
- **Validation & Anti-Mass-Assignment**: Zod `.strict()` schemas reject unexpected fields (e.g., `userType`, `roles`) on registration, profile updates, and settings mutations.
- **SQL Injection Defense**: 100% parameterized Sequelize ORM / bound SQL replacements — zero string concatenation with untrusted input.
- **Secret Redaction**: Pino logger & `audit_logs` auto-redact `password`, `token`, `secret`, `hash`, `otp`, `cvv`, `pin`, `cookie`, `authorization`.
- **Request IDs & Error Handling**: Every response carries `X-Request-Id`; `500` errors never leak stack traces or DB credentials.
- **Swagger Restriction**: `/api/docs` & `/api/v1/openapi.json` automatically disabled when `NODE_ENV=production`.
