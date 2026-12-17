# Checkout discount QA

**Local verification passed. Production deployment remains NO-GO.** All testing used synthetic identities and records. The hosted acceptance matrix remains 3 PASS and 15 BLOCKED.

## Actual results

- 216 automated tests across 18 files passed, including 13 pricing-specific API cases. TypeScript and the Firebase-mode production build passed. The Vite bundle-size warning remains.
- The Owner set a LKR 1,425 minimum for the fixture cable and assigned the Cashier a 7.5% cap. The Cashier was blocked when the 7.5% discount violated the minimum despite meeting the employee limit.
- English desktop checkout accepted a manually entered 3.75% rate. LKR 3,000 less LKR 112.50 reconciled to LKR 2,887.50. Tamil mobile checkout accepted 2.5%, produced LKR 1,462.50 and had no document-level horizontal overflow.
- An open Cashier session refreshed on focus after the Owner lowered the cap to 2%. The older cart cleared and the next 3.75% attempt was blocked.
- Synthetic API tests verified percentage and fixed adjustments, combined caps, totals after allocation, cash, card and credit, lease principal, unauthorized callers, stale edits, serialized stock and idempotent replay.
- Chromium rendered English at 80 mm and Tamil at 58 mm. Inspection of the single-page rasterized PDFs showed the discount percentages, payable amounts and no internal pricing fields. Physical thermal printers remain untested.

## Evidence

| Evidence | File |
|---|---|
| Owner product editor | [Screenshot](screenshots/owner-minimum-editor.png) |
| Cashier minimum warning | [Screenshot](screenshots/cashier-minimum-block.png) |
| Tamil mobile checkout | [Screenshot](screenshots/cashier-tamil-mobile.png) |
| English 80 mm receipt | [PDF](receipts/discount-en-80mm.pdf) and [raster](screenshots/receipt-en-80mm.png) |
| Tamil 58 mm receipt | [PDF](receipts/discount-ta-58mm.pdf) and [raster](screenshots/receipt-ta-58mm.png) |
| Executed browser events and network results | [Final browser log](test-results/pricing-browser.json) |
| First selector failure | [First run](test-results/first-run/pricing-browser.json) and [trace](traces/first-run-owner-selector.zip) |

## Main files

- [Checkout calculations](../../shared/checkout-pricing.mjs), [server checkout](../../server/atlas/checkout.mjs), [repository and transactions](../../server/atlas/repository.mjs), [schema](../../server/atlas/schema.mjs).
- [Product editor](../../src/pages/CatalogAdmin.tsx), [POS and receipt](../../src/pages/Pos.tsx), [permission editor](../../src/pages/PermissionManagement.tsx), [employee grants](../../shared/employee-access.mjs).
- [Lease pricing](../../shared/phone-leasing.mjs), [protected account policy](../../server/auth/accounts.mjs), [API tests](../../server/atlas/checkout-pricing.test.mjs), [Playwright harness](../../qa/counter-acceptance.mjs).
- See the [exact source and documentation file inventory](01_MODIFIED_FILES.md) and [operator guide](../../docs/PRICING.md).
