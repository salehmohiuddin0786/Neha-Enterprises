# Neha Enterprises — Print & Document Verification (Phase 5)

- **CWE-1236 CSV Neutralization**: Verified on both frontend (`phase1g.test.mjs`) and backend Trial Balance CSV (`phase2e.test.js`).
- **Draft-Watermarked Commercial Documents**: Created atomically during POS sales (`commercial_documents`) with `paiseToWordsINR` and configurable GST snapshots.
- **Headless A4 PDFs**: Verified in Phase 1G.
- **Physical Printers (A4/A5/58mm/80mm) & Barcode Scanners**: **`BLOCKED`** (no physical hardware attached locally — clearly distinguished from automated print CSS verification).
