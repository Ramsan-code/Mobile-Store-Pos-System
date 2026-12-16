# Executed acceptance matrix

| User cases | Evidence |
| --- | --- |
| 1–7 · valid and expired phones, charger, earphone, bulk accessory, recorded No and invalid invoice | Automated checkout and authorized API regression |
| 8–10 · previous ERP, IMEI mismatch and duplicate active claim | Authorized API regression with synthetic profiles and concurrent intake |
| 11–13 · supplier and service-centre dispatch and return, successful covered repair | Automated custody and repair cases. Headed service-centre sequence |
| 14–17 · supplier replacement, shop replacement, insufficient stock and duplicates | Automated API, headed shop-stock exchange and actual loopback MongoDB transaction |
| 18–20 · financial history, lease balance and unauthorized replacement | Automated intact sale, credit and lease tests and role controls |
| 21–22 · rejected return and completed collection | Automated rejected return and headed collection |
| 23 · search, filters and pagination | Headed UI and API regression with 61 matching claims at 10, 25 and 50 rows |
| 24–25 · bilingual printing and both thermal widths | [Receipt verification](07_RECEIPT_VERIFICATION.md) |
| 26–27 · standard checkout and historical terms | Full automated and headed existing regression plus saved invoice snapshot tests |
| 28–30 · race, invalid transition and retry | Simulated rollback, repeat-request readback, and actual MongoDB concurrent approval |

Historical verification also covered missing terms, verified pre-extension checkout proof, rejected evidence, Manager approval denial, historical expiry, Owner correction and an auditable original invoice. The local browser exercised the provisional intake and Owner evidence-decision sequence.

- 190 automated tests passed across 15 files.
- Forced TypeScript and the Firebase-mode production build passed. Vite reported the 928 kB main chunk above its 500 kB warning threshold.
- [10 existing headed regression cases](regression/test-results/chromium-workflows.json) passed.
- [Actual local MongoDB 7.0.29](local-mongo.json) verified one serialized stock movement under concurrent approvals, retry results, sale and payment preservation, protected backup and replacement readback.
- Hosted authentication, index effectiveness and physical printers remain pending.
