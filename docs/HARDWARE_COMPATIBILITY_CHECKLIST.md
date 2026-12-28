# Neha Enterprises — Hardware Compatibility Checklist (Phase 3)

Physical hardware devices are **not attached locally**. All hardware tests remain honestly marked **Blocked by hardware availability** until tested with actual shop equipment:

| Device | Support Status | Verification Required |
| --- | --- | --- |
| A4 Laser Printer | Print CSS / headless PDF tested | Physical A4 margin & page-break check |
| A5 Printer | CSS scaffold prepared | Physical A5 invoice print check |
| 58mm / 80mm Thermal Printer | Receipt snapshot API live | Physical thermal ESC/POS & alignment check |
| USB / Bluetooth Barcode Scanner | Keyboard-wedge text input compatible | Live hardware scan speed & Enter-submit check |
| Barcode Label Printer | Deferred | Label dimensions & barcode scan verify |
| Cash Drawer | Cashier session open/close math verified (`variance=0`) | Physical RJ11 kick-out test |
