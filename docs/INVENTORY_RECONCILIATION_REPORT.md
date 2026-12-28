# Neha Enterprises — Inventory Reconciliation Report (Phase 2C)

Re-verified against **live MySQL 9.1.0** (`neha_enterprises_test`) inside `backend/tests/phase2c.test.js`!

## Mandatory Reconciliation Scenario Results
| Step | Action | Qty |
| --- | --- | --- |
| 1 | Opening stock (Source WH) | `+10` |
| 2 | PO (`20`) → Approve → Partial GRN (`12`) + GRN (`8`) | `+20` |
| 3 | Reserve (`5`) → Release (`2`) | Net reserved `3` |
| 4 | Transfer dispatch (`4`) → Receive at Dest WH (`4`) | Source `-4`, Dest `+4`, In-Transit `0` |
| 5 | Purchase return (Source WH) | `-3` |
| 6 | Damage reclassification (Source WH) | Sellable `-2`, Damaged `+2` |

| Final Metric | Expected | Verified MySQL Result | Status |
| --- | --- | --- | --- |
| Source Physical Stock | `23` | **`23`** | PASS |
| Destination Physical Stock | `4` | **`4`** | PASS |
| Total Physical Stock | `27` | **`27`** | PASS |
| Total Reserved Stock | `3` | **`3`** | PASS |
| Total Damaged Stock | `2` | **`2`** | PASS |
| Total Available Stock | `22` | **`22`** | PASS |
| Total In-Transit Stock | `0` | **`0`** | PASS |
