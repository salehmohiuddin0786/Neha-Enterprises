# Neha Enterprises — Phase 2F Browser Verification

Executed in headless system Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) against isolated **`http://127.0.0.1:3023` ↔ `http://127.0.0.1:5052`** (`neha_enterprises_test`).

- **CSRF & Auth**: `navigatedToAdmin: true`, **`csrfReadableInDocumentCookie: true`**, **`initCoaSucceededWithoutCsrfError: true`**, `logout200: true`, `pageErrors: []`.
- **Real `POST` Form Mutation**: `/admin/suppliers/new` (`verify_sup_create.py`) → `MAIN_FORM_INPUTS: 8`, **`CREATED_MSG: True`** (persisted to MySQL via `POST /api/v1/admin/suppliers` and cleaned up cleanly).
- **Other Live Create Forms**: `/admin/advertisements/new`, `/admin/purchases/new`, `/admin/quotations/new` — all HTTP `200`, live action buttons verified.
- **6 Honest Owner-Config Routes**: `/admin/staff/new`, `/admin/customer-groups`, `/admin/notification-settings`, `/admin/notification-templates`, `/admin/shipping-methods`, `/admin/support/templates` — all HTTP `200`, `honestConfigNotice: true`.
- **Automated Homepage A11y**: `lang: "en"`, `h1Count: 1`, `imgsMissingAlt: 0`, `buttonsMissingLabel: 0`.
- **Homepage DOM Ready Timing (synthetic local lab)**: **`167 ms`**.
- **Responsive**: `70/70` core 7-breakpoint + `332/332` all-166-static-routes = **`402/402` PASS, `0` failures**.
