# Neha Enterprises — Frontend Security Audit (Phase 1G)

## 1. Static Code Security Scan
Targeted regex scan across `app/`, `components/`, `lib/`, `services/`, `data/`, `hooks/`:
- `dangerouslySetInnerHTML`: **0**
- `innerHTML` / `outerHTML` / `document.write`: **0**
- `eval(` / `new Function`: **0**
- `javascript:` URLs: **0**
- `localStorage.setItem` storing passwords: **0**
- Open-redirect protection: `sanitizeNextPath` in `services/accountAuthService.js` rejects `//` and `://`; `AdminLoginView.js` restricts `next` to `/admin*`.

## 2. Phase 1G Security Fix — CSV Formula Injection (CWE-1236)
- **Finding**: `toCsvString()` in `services/adminStoreService.js` did not escape spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Fix Applied**: Prepended `'` to any cell matching `/^[=+\-@\t\r]/` before RFC-4180 quoting.
- **Verification**: Covered by `tests/phase1g.test.mjs` (PASS).

## 3. Session, Data Isolation & Credential Hygiene
- **Zero Real Credentials Collected**: Checkout payment preview collects no card numbers, CVV, UPI PIN, OTP, or banking passwords. Auth previews never persist submitted passwords.
- **Strict Session Separation**: Customer session (`demoSession`) and Admin ERP session (`neha_v3_admin_session`) use separate keys, providers, and login screens.
- **Customer Data Privacy**: Real customer PII entered in checkout stays in session memory only by default; promo opt-in defaults to `false`; cross-account isolation verified across synthetic identities.
- **Direct URL RBAC Preview (Journey C)**: `sales` role navigating directly to `/admin/finance` or `/admin/pricing` receives `Restricted View (Role Preview)`.
- **CRITICAL PRODUCTION NOTE**: Frontend RBAC and `localStorage` sessions are **demonstration UI only — NOT production security**. Backend APIs must implement Argon2id, HTTP-only cookies, CSRF protection, rate limiting, server-side ownership checks, and encrypted IMEI/PII storage in Phase 2.

## 4. Dependency Vulnerability Scan (`npm audit --omit=dev`)
- **Result**: **2 vulnerabilities** (1 moderate, 1 high) in `postcss <=8.5.22` bundled transitively under `next@15.5.31`.
- **Remediation Path**: `npm audit fix --force` proposes breaking major upgrade to `next@16.5.3`. Per Phase 1G rules, **no blind breaking upgrade was performed** — schedule planned Next.js upgrade + full regression in Phase 2F.
