# Neha Enterprises — Authentication Service Contract (Preview Only)

Defined in [services/accountAuthService.js](file:///g:/Usama/Usama/Neha%20enterpises/services/accountAuthService.js).

> **CRITICAL**: Frontend route guards, demo sessions, and `localStorage` are **NOT** production authentication or security.

## Implemented Demo Methods

- `createDemoSession(accountId, nowMs)` — Creates a 2-hour TTL session from synthetic demo accounts (`SYNTHETIC_DEMO_ACCOUNTS`).
- `isDemoSessionExpired(session, nowMs)` — Validates session expiry cleanly.
- `sanitizeNextPath(rawPath)` — Blocks open redirects (`//`, `://`), allowing only single-slash internal routes.
- `checkPasswordStrength(password)` & `validateRegistrationInput(...)` — Client-side validation with duplicate synthetic detection; submitted passwords are immediately cleared from React state and **never** persisted or logged.
- `verifyOtpFixture(code, { attemptsUsed })` — Isolated OTP fixture test (`123456` valid, `000000` expired, max 3 attempts, 30s resend cooldown UI).

## Required Backend Contract (Future Phase)

1. Server-side password hashing (Argon2id/bcrypt) and CSPRNG reset/verification tokens.
2. Secure `HttpOnly; Secure; SameSite=Lax` session cookies with server-side invalidation on logout & device revocation.
3. Real SMS/email OTP delivery, server-side rate limiting, and lockout controls.
4. OAuth 2.0 / OIDC flow for Google Sign-In.
