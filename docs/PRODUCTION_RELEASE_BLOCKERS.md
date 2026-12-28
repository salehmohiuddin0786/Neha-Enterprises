# Neha Enterprises — Production Release Blockers (Phase 3)

The platform is **software-complete for pre-launch onboarding**, NOT yet cleared for live public production until every blocker below is resolved:

1. **Owner Business Data & Policies**: Legal name, registered address, contact info, GSTIN, approved HSN/SAC rates, FY/periods, audited opening balances, showroom/warehouse locations, delivery PIN fee matrix, approved legal policies, and real product photography.
2. **Real Catalogue Onboarding**: Owner-supplied Excel/CSV price list inspection, column mapping approval, and controlled import commit (currently `0` products in `neha_enterprises_dev`).
3. **CA Decisions**: Production inventory valuation policy (`fifo` vs `weighted_average`) and statutory GST invoice/return format review.
4. **Dependency Security Approvals**: Breaking upgrades `next@16.5.3` (for `postcss`), `zod@4.6.7`, and monitoring upstream `exceljs`/`unzipper`/`uuid` patches (current counts: `FE: 2`, `BE: 5`).
5. **External Providers**: Live payment gateway, SMTP email, SMS OTP, WhatsApp, Google OAuth, courier, and bank-feed credentials.
6. **Hardware & Cross-Browser Verification**: Firefox/WebKit engines, manual screen readers (NVDA/JAWS/VoiceOver/TalkBack), physical A4/A5/58mm/80mm thermal printers, and barcode scanners.
