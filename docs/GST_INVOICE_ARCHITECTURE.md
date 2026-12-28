# Neha Enterprises — GST & Invoice Architecture (Phase 2D)

Source of truth: [gstTaxService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/gstTaxService.js).

## Configurable Tax Rules
- **Zero hardcoded universal GST rate**: Callers supply configured `rateBps` (e.g., `1800` = `18.00%`, `0` = unconfigured).
- Modes: `inclusive`, `exclusive`, `unconfigured`.
- **Intra-state**: Splits `taxPaise` into `cgstPaise = Math.floor(taxPaise / 2)` and `sgstPaise = taxPaise - cgstPaise` (odd paise deterministically absorbed by SGST).
- **Inter-state**: Full `igstPaise = taxPaise`, zero CGST/SGST.
- `paiseToWordsINR(paise)` produces readable Indian-formatted amount-in-words.

## Commercial Documents (`commercial_documents`)
- `GET /api/v1/admin/documents` (`sales:view`) lists draft-watermarked invoice/receipt snapshots created during POS sales.
- Official company GSTIN, legal address, and sequential statutory invoice series remain **unset/owner-configured** before production launch.
