# Defect register · 2026-12-25

| ID | Reproduction and impact | Status and evidence |
|---|---|---|
| POS-01a | Local credit checkout accepted 1499.811 on a 1500 sale. Adding 0.10 and 0.20 directly can exceed a 0.30 limit. | VERIFIED locally. App.acceptance.test.tsx checks unchanged sale, payment and movement lists on rejection and exact-limit persistence. |
| POS-01b | A repayment with an invalid timestamp previously passed validateUpdate and could disappear from period reports. | VERIFIED in atlas.test.mjs and leases.test.mjs. Scoped rejection leaves revision and payment storage unchanged. |
| INV-01 | Reserve device 1 but identify device 2 in the matching movement. Simulated save previously returned 200. | VERIFIED in removal.test.mjs. Mismatch now returns 422. Correct movement survives readback. |
| CAP-01 | Large Owner snapshot and large Vite bundle | BLOCKED for Stage C. Separate payload measurement from the 1,196.92 kB minified main JS chunk. |

Product gaps are tracked in the [workflow audit](WORKFLOW_MATRIX.md). No automatic repair of existing records.
