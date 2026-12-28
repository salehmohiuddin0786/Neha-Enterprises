# Neha Enterprises — Owner Configuration Checklist (Pre-Phase 3 Launch Gate)

Zero unapproved defaults are populated in `neha_enterprises_dev`. Complete and approve before public production launch:

1. Legal business name, registered address, contact phone/email, and brand logo.
2. GSTIN registration status, legal invoice numbering series, and CA-approved HSN/SAC tax rates.
3. Official financial year dates, accounting periods, and audited opening balances.
4. Production inventory valuation policy (`fifo` vs `weighted_average`) in `accounting_config`.
5. Actual showroom/warehouse/pickup locations and serviceable PIN delivery zone fee matrix.
6. Legal-approved return, refund, cancellation, warranty, installation, privacy, and terms policies.
7. Real product photography (replacing `image-unavailable.svg` and demo JPEGs) and approved catalogue onboarding.
8. Live payment gateway, SMS OTP, email SMTP, WhatsApp, Google OAuth, courier, and bank-feed credentials.
9. Owner-controlled staff accounts, passwords, and SMTP invitation policy (`/admin/staff/new`).
10. Approved wholesale customer tiers and credit limits (`/admin/customer-groups`).
11. Hardware calibration on actual A4/A5/58mm/80mm thermal printers and barcode scanners.
12. Security approval for breaking upgrades (`next@16.5.3`, `zod@4.6.7`).
