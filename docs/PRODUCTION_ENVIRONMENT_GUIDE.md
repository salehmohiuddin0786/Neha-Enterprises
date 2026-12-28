# Neha Enterprises — Production Environment Guide (Phase 4A)

- Frontend template: [.env.production.example](file:///g:/Usama/Usama/Neha%20enterpises/.env.production.example) (`NEXT_PUBLIC_AUTH_MODE=backend`, explicit `https://` API URL).
- Backend template: [backend/.env.production.example](file:///g:/Usama/Usama/Neha%20enterpises/backend/.env.production.example) (placeholders only — zero secrets committed).
- Fail-closed validator: `node backend/src/config/validateProductionEnv.js` blocks:
  - Missing/placeholder required variables
  - `DB_NAME` containing `_dev`, `_test`, or `recovery`
  - `DB_USER=root`
  - `COOKIE_SECURE !== true`
  - Wildcard `*` or plain `http://` `ALLOWED_ORIGINS`
  - Secrets shorter than 32 characters
  - `ENABLE_SWAGGER=true` in production
- Verified in `backend/tests/phase4.test.js`.
