# Neha Enterprises — GST Working Reports (Phase 2E)

Implemented via `hsn_sac_codes` and `getGstWorkingSummary` in [reportsWarrantyOpsController.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/controllers/reportsWarrantyOpsController.js), reusing [gstTaxService.js](file:///g:/Usama/Usama/Neha%20enterpises/backend/src/services/gstTaxService.js).

- **Internal working report disclaimer** returned in API payload: *Not an official statutory GSTR-1/GSTR-3B filing. CA/owner verification required.*
- Aggregates `Input CGST/SGST/IGST`, `Output CGST/SGST/IGST`, and `netPayablePaise = Output - Input`.
- HSN/SAC codes allow `gst_rate_bps = NULL` until owner/CA approves exact rates.
- Zero automatic GST filing, e-invoicing, or e-way bill activation.
