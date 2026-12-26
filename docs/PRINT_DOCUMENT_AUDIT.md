# Neha Enterprises — Print & Document Audit (Phase 1G)

## 1. Supported Layouts (`components/admin/AdminDocumentsView.js` + `components/admin/AdminPrimitives.js`)
- **Paper Formats**: A4 (`210×297mm`), A5 (`148×210mm`), 58mm Thermal, 80mm Thermal.
- **11 Admin Templates**: Sales Summary, Purchase Order, Goods Receipt, Quotation, Packing Slip, Delivery Summary, Return Summary, Stock Transfer, Expense Voucher, Warranty Summary, Demonstration Invoice.
- **Customer Print Layouts**: `/track-order` and `/order-success/[reference]` include A4 `@media print` styling (`print:hidden` strips navigation/controls).
- **Compliance Guard**: Every document carries a mandatory **DEMO** watermark — no legally valid GST invoices or tax receipts are generated prior to CA/owner approval and backend persistence.

## 2. Automated Headless Print-to-PDF Verification (Journey D)
Generated directly via Playwright headless Chrome `page.pdf(format="A4", print_background=True)`:
- `print_admin_document_a4.pdf` (`/admin/documents`): **`69,596 bytes` — PASS**
- `print_track_order_a4.pdf` (`/track-order`): **`35,780 bytes` — PASS**

## 3. Untested Items (Honestly Disclosed)
- **Physical printers** (A4 laser/inkjet and 58mm/80mm thermal POS printers) were **not** physically tested in this environment.
- Paper margin calibration and barcode thermal density should be checked on actual showroom hardware before go-live.
