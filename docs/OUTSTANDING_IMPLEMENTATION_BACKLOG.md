# Neha Enterprises — Phase 2F Outstanding Backlog (Pre-Phase 3)

| # | Item | Classification | Notes |
| --- | --- | --- | --- |
| 1 | Owner/CA business configuration (legal info, GSTIN, HSN rates, FY/periods, opening balances, `fifo` vs `weighted_average`, locations, delivery zones, policies, real photos) | Blocked by owner configuration | See [OWNER_CONFIGURATION_CHECKLIST.md](file:///g:/Usama/Usama/Neha%20enterpises/docs/OWNER_CONFIGURATION_CHECKLIST.md) |
| 2 | Live external providers (payment gateway, SMS, email SMTP, WhatsApp, Google OAuth, courier, bank feeds) | Blocked by owner configuration | Safely disabled (`disabled_provider`) |
| 3 | 6 generic Owner/External-Config admin routes (`/admin/staff/new`, `/admin/customer-groups`, `/admin/notification-settings`, `/admin/notification-templates`, `/admin/shipping-methods`, `/admin/support/templates`) | Blocked by owner configuration | Honest `Configuration Required` UI live |
| 4 | Breaking dependency upgrades (`next@16.5.3` for `postcss`, `zod@4.6.7`) & upstream `exceljs`/`sequelize` patches | Blocked by security/dependency approval | See [DEPENDENCY_VULNERABILITY_MATRIX.md](file:///g:/Usama/Usama/Neha%20enterpises/docs/DEPENDENCY_VULNERABILITY_MATRIX.md) |
| 5 | Firefox & WebKit browser engines, manual screen readers (NVDA/JAWS/VoiceOver/TalkBack), physical A4/58mm/80mm printers & barcode scanners | Blocked by hardware / local engine availability | System Chrome E2E verified only |
| 6 | Populated real-catalogue interactive storefront E2E & dynamic 16-route staging sweep | Ready for Phase 3 onboarding | Dev DB intentionally holds `0` products |
