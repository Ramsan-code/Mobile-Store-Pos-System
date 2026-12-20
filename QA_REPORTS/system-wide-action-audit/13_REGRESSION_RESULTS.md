# Final local verification

| Command or evidence | Result |
|---|---|
| `npx vitest run` | 234 passed, 20 files, Node 24.19.0 |
| `npx tsc -b` | PASS |
| `npm run build -- --outDir /tmp/gunam-action-audit-production --emptyOutDir` | PASS; existing main bundle size warning |
| Synthetic Firebase build via `npm run build` | PASS; used by Chromium |
| `npm run lint --if-present` | No configured lint script |
| `git diff --check` | PASS |
| `POS_QA_HEADED=1 node qa/counter-acceptance.mjs purchase-browser` with synthetic build and Playwright paths | 8 PASS in headed Chromium, one worker. Known React Router hydration fallback warning. |
| Printed output | English A4, 58 mm and 80 mm vouchers; English and Tamil A4 statements. Physical devices unverified. |

The captured browser run is in [execution JSON](test-results/purchase-browser.json). PDF evidence is in [payment voucher](receipts/supplier-voucher-80mm.pdf), the [English statement](receipts/supplier-statement-A4.pdf) and the [Tamil statement](receipts/supplier-statement-tamil-A4.pdf).

The follow-up reran all eight cases against the build from `88d0fa6` with the corrected test assertion. All 21 routes also rendered with empty business collections. Setup and permission prerequisites remained visible. The active navigation assertion now waits for the sidebar link to become current while allowing the mobile sidebar to close. [Final recheck](test-results/final-recheck-88d0fa6.json) · [Earlier assertion attempt](test-results/mobile-assertion-retest.json).
