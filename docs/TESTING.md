# Testing

## Visual guide download · 2026-12-24

Verified the HTML download target and filename match the existing 77-page PDF with pdfinfo and a file check.

## Visual workflow guide · 2026-12-23

Node 24.19.0 and headed Chromium 161.0.8219.4 ran the demo and simulated-provider builds on loopback. [Visual workflow coverage](../QA_REPORTS/complete-pos-visual-guide/FUNCTIONAL_COVERAGE_REPORT.md) records 76 local walkthrough checks, 0 unresolved functional failures in those checks, 6 blocked external checks and 10 missing controls or dedicated outputs. Verified 249 states in English and Tamil at 1920 × 1080 and 390 × 844, for 996 PNGs. Tested guide navigation and language switching at 1440 and 390 px. Inspected PDF page layouts and Tamil rendering. Keyboard scan, print simulation and fresh-profile JSON recovery are local evidence only. No physical device, provider or production testing. This documentation run did not rerun the unit suite.

## Barcode label verification · 2026-12-23

Re-audited the existing label workflow; no code changes were needed. The current Node 24.13.0 run passed 295 tests across 24 files and the TypeScript plus production Vite build. Vite reported the existing large-chunk warning. The headed rerun could not start because `playwright-core` is not installed; do not treat the earlier headed Chromium/PDF evidence in the [label report](../QA_REPORTS/barcode-label-printing/README.md) as a result of this rerun. Physical printer, scanner, and hosted employee acceptance remain open.

## Small barcode stickers · 2026-12-23

[Small sticker QA](../QA_REPORTS/small-stickers/README.md) passed 286 tests across 24 files, TypeScript and the production build with the Vite chunk warning. Headed Chromium exported seven PDFs. All 24 sticker pages decoded at 300 dpi. Synthetic 15 × 10 mm output used the short Code 128 value 12. The longer demo code was blocked at that width. Hardware acceptance remains open.

## Printer settings · 2026-12-23

Node 24.19.0 passed 282 tests across 24 files and the TypeScript production build. Vite reported a large chunk. Headed Chromium exercised nine test actions, scanner input, saved defaults and English and Tamil layouts. ZXing decoded nine sticker pages. The corrected 58 mm invoice reprint fit one 180 mm page. [Evidence and physical checks](../QA_REPORTS/printer-settings/README.md).

## Barcode and price labels · 2026-12-23

Node 24.19.0 passed 274 tests across 23 files and the TypeScript production build with a Vite chunk warning. Headed Chromium generated six synthetic PDFs. ZXing decoded all ten pages at 203 dpi. Purchase UI and employee authorization used simulated providers. See [label QA](../QA_REPORTS/barcode-label-printing/README.md) for evidence and limitations.

## Sample bill printing · 2026-12-23

Node 24 TypeScript build and all 21 app acceptance tests passed, including a print spy and unchanged database check. Local Chromium at 390 px and 130% display size invoked the stubbed print action in English and Tamil. Separate Chromium PDFs at 58 and 80 mm each fit one 160 mm page with the draft footer. Physical printing and hosted behavior remain untested.

## Purchasing release candidate · 2026-12-23

261 tests in 22 files passed on Node 24.19.0, plus forced TypeScript and production and synthetic builds. Vite chunk warning remains. Eleven headed Chromium 149 cases passed across purchasing, LKR display, English and Tamil receipts, reports, repairs and leases. Browser download verified encrypted payload. A separate MongoDB 7.0.29 loopback replica set verified races, failed writes, rollback, replay and restoration of 51 documents in 31 collections. Hosted providers and devices remain unverified. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)

## Purchasing production review · 2026-12-23

Node 24.19.0 passed 256 Vitest tests across 22 files, tsc -b --force, npm run build and a synthetic Firebase build. Vite warned about chunk size. All eight headed Chromium 149 purchase-browser cases passed with simulated Firebase and in-memory transactions, including 42 route/language checks across six widths and five PDF outputs. Hosted and hardware evidence remains outstanding. [Purchasing release review](../QA_REPORTS/purchase-management/15_PRODUCTION_ENABLEMENT.md)

## Warranty Claims verification

Node 24 verification passed 190 automated tests, forced TypeScript, the Firebase-mode build, headed warranty acceptance, 10 existing browser regression cases and a disposable MongoDB 7.0.29 replica-set run. [Execution matrix](../QA_REPORTS/warranty-claims/08_REGRESSION_RESULTS.md)

## Phone Leasing verification

Run the Node 24 suite, TypeScript and a Firebase-mode production build. `qa/lease-browser.cjs` runs one headed Chromium browser against a disposable credential-free localhost fixture. `qa/lease-local-mongo.mjs` uses a fresh loopback MongoDB replica set, seeds synthetic records and removes its temporary data directory after the run. The test handler verifies authenticated API behavior with simulated identities separately. The final run passed 180 automated tests, forced TypeScript verification, the production build, headed browser lease acceptance, seven existing browser cases, and a disposable MongoDB 7.0.29 replica-set run. [Execution and evidence](../QA_REPORTS/phone-leasing/README.md)

## Finance transaction ledger QA

Run the Node 24 automated suite, forced TypeScript checks and Firebase-mode production build. `qa/finance-browser.cjs` tests the demo against local fixtures. `qa/counter-acceptance.mjs finance-browser` exercises the authenticated UI and Atlas handler loopback with simulated providers. The final local run passed 175 automated tests, the production build, the focused demo and simulated-Atlas suites and six existing browser regression cases. Record hosted acceptance separately. [Screenshots and executed results](../QA_REPORTS/finance-enhancement/README.md)

## Client business enhancement regression

Run `npm test -- --run`, `npx tsc -b --force`, and the Firebase-mode build. The focused headed harness `qa/client-business-browser.cjs` requires a credential-free Vite preview and a supplied Playwright installation. It records evidence separately for pricing, reloads, repair intake, repair inventory, backup reimport and installment preview. Simulated Atlas and identity tests use an in-memory transaction adapter. The latest run passed 171 automated tests, the TypeScript check, the Firebase-mode build, five focused headed browser stages and 12 existing selected browser cases. See the [evidence and rerun commands](../QA_REPORTS/client-business-enhancements/README.md) for exact outcomes.

## CRUD audit and safe removal

The local audit covered 29 surfaces and 290 matrix slots. Headed Chromium passed seven focused workflows, ten confirmation layout checks and 42 distinct regression cases. The Firebase-style Accounts browser used simulated lifecycle responses. The complete Vitest suite, forced TypeScript and the production build passed. [Verification results](../QA_REPORTS/crud-audit/05_TEST_RESULTS.md)

## Product image viewer

Headed Chromium covered five focused image workflows and ten responsive checks in English and Tamil at 130%. Tested the real file control, IndexedDB replacement, barcode input after closing the viewer, and simulated Cloudinary sizing, slow delivery and missing-image responses. Six existing browser regressions and 157 Vitest tests passed. TypeScript and the production build passed. [QA evidence](../QA_REPORTS/product-image-viewer/README.md)

## Parent categories and subcategories

Headed Chromium passed six focused category workflows, 30 layout checks, a long Tamil picker check, and seven existing demo regressions. Portable JSON round-tripped hierarchical and older flat records in disposable browser profiles. The full suite passed 155 Vitest checks, including authenticated catalog writes and cashier denials with the simulated transactional adapter. TypeScript and the production build passed. [Evidence](../QA_REPORTS/category-hierarchy/README.md)

## Global form visibility follow-up

Headed Chromium checked 180 combinations across Employee login accounts, Business profile and Firebase sign-in with local simulated providers. Account creation, editing and Settings persistence used synthetic data. A separate credential-free demo audit covered 67 controls and 12 workflow regressions. All 152 Vitest tests, forced TypeScript and the production build passed. [Evidence](../QA_REPORTS/global-form-visibility/README.md)

## Form input visibility

Headed Chromium compared computed styles for 67 controls across 14 areas and passed 36 Settings layout checks across English, Tamil, all existing display scales, default and high contrast. Verified native validation and saved synthetic edits to all six business profile fields through refresh. Ten existing Playwright workflow cases, all 152 Vitest tests, forced TypeScript and the production build passed. [Browser evidence](../QA_REPORTS/form-input-visibility/README.md)

## Dashboard and category colors

Node 24 passed 152 Vitest tests across 11 files, forced TypeScript checking and the production-mode Vite build. Six headed Chromium workflow regressions passed. A separate headed Chromium visual run verified the dashboard, Products and POS at 320, 375, 768, 1024 and 1440 px in English and in Tamil at 130%. Used synthetic localhost data. [Visual results and screenshots](../QA_REPORTS/dashboard-category-colors/README.md)

## Phase 09B Stage B

Stage B passed 152 Vitest checks, eight headed Stage B cases, eight Stage A cases and five targeted demo cases. TypeScript and Vite passed. Local MongoDB verified query behavior and browser receipt PDFs were checked. Atlas, hosted and physical device results remain unverified for Stage B. [Evidence](../QA_REPORTS/bounded-workspace/stage-b/08_REGRESSION_RESULTS.md)

## Phase 09B Stage A

Stage A passed 137 Vitest tests, eight headed connected-mode simulated cases, 16 headed demo cases, TypeScript and Vite. Physical scanner and printer and live provider operations were untested. Benchmarks used synthetic loopback data. [Evidence](../QA_REPORTS/bounded-workspace/10_REGRESSION_RESULTS.md)

## Phase 09A local validation and capacity

Phase 09A passed 124 Vitest checks, ten headed Chromium cases, forced TypeScript and the production build. Biome remained red with the same counts in baseline and working tree. The capacity matrix used real local HTTP with simulated providers and a credential-free browser. Full invoice history above 10,000 added sales was guarded. [Phase 09A evidence](../QA_REPORTS/capacity-remediation/02_REGRESSION_RESULTS.md)

## Phase 09 commercial review · 2026-12-16

Phase 09 used existing regression results. New checks covered redacted historical Git patterns, cached dependency advisories and synthetic JSON byte sizes. No connected or hosted acceptance ran. The previous matrix remains 3 historical PASS and 15 BLOCKED. [Phase 09 evidence](../QA_REPORTS/commercial-review/07_TECHNICAL_DEBT_REVIEW.md)

## Phase 08 connected QA · 2026-12-16

The changed `src/App.acceptance.test.tsx` suite passed 20 tests under Node 24.19.0 in a clean archive of `68b16c2`. Prior independent full-suite and browser results are retained by revision. No connected Playwright, live provider or physical device checks ran in this phase.

[Phase 08 progress and evidence](../QA_REPORTS/connected-acceptance/00_PROGRESS.md)

## Approved defect verification follow-up

The approved follow-up covered 63 payroll combinations, a same-day repayment sequence with refresh, and masked synthetic token entry by keyboard. The full 93-test suite, 66 Playwright cases, TypeScript and Vite builds passed. [Regression report](../QA_REPORTS/post-fix/approved-implementation/03_REGRESSION_REPORT.md)

## Independent release verification · 2026-12-16

The independent release run checked a clean export of a3915eb. Vitest passed all 93 tests, all 66 scripted Playwright cases passed, and the default build and forced TypeScript check passed. The [NO-GO decision and evidence](../QA_REPORTS/release-verification/RELEASE_READINESS.md) record the remaining release-target gates.

## Approved defect fixes · 2026-12-16

Reproduced and verified all four fixes in Playwright. The 93-test Vitest suite, forced TypeScript check and production build passed. The project has no npm lint script. Cached Biome reported the baseline 138 errors and 83 warnings with no added diagnostics. [Post-fix evidence](../QA_REPORTS/post-fix/QUALITY_ASSESSMENT.md)

## Checkpoint QA continuation · 2026-12-16

The resumed headed pass recorded 14 PASS and two FAIL across 16 new browser cases. See the [continuation matrix](../QA_REPORTS/resume/EXECUTION_SUMMARY.md) for local evidence and remaining provider, browser engine, device and accessibility dependencies.

## Headed browser follow-up · 2026-12-16

The headed serial follow-up covered 722 individual control states and 49 scripted workflow/API cases. Existing payroll and Tamil invoice preview failures reproduced. [Execution summary](../QA_REPORTS/headed/EXECUTION_SUMMARY.md).

## Real-browser QA audit · 2026-12-16

Playwright Chromium tested core workflows, local media and recovery, and 140 responsive route/width combinations. Chrome passed desktop navigation and cash-sale smoke. The external audit recorded 34 PASS and two FAIL. QA-01 covers payroll clipping at 320 px and QA-02 covers enlarged Tamil invoice preview overflow. The clean production build and 92 existing automated tests passed separately. Production acceptance remains 3 PASS and 15 BLOCKED. See the [QA summary](../QA_REPORTS/12_FINAL_QA_SUMMARY.md), [matrix](../QA_REPORTS/03_TEST_EXECUTION_MATRIX.md) and [automation guide](../QA_REPORTS/14_AUTOMATION_GUIDE.md).

## Practical QA fixtures and hardware · 2026-12-15

**Local demo:** [http://127.0.0.1:4188/](http://127.0.0.1:4188/). Open a disposable browser profile, choose **QA Owner** after restoring the backup, and keep the live site closed for these exercises.

1. Save [practical-qa.json](fixtures/practical-qa.json) locally. In the localhost demo, enter with the demo administrator, open **Backup & restore → Restore from JSON**, and choose the file. Import replaces records only in that demo origin and browser profile. Confirm the shop title is **Gunam Mobile QA ONLY**. Re-import the same fixture to reset tests.
2. Use **QA-CAB-01** (barcode `2026121500012`, eight in stock), **QA-PHN-01** (`2026121500029`, two available IMEIs), and **QA-ZERO-01** (`2026121500036`, zero in stock). Use **QA Cash Customer** and **QA Credit Customer**. For the credit customer, the fixture starts at LKR 1,000 outstanding.
3. The disposable cash invoice `INV-20261215-001` is LKR 2,900 paid. The credit invoice `INV-20261215-002` has LKR 26,000 total, LKR 25,000 received and LKR 1,000 outstanding. Use it for English and Tamil print tests. Select 2026-12-15 in reports for the seeded transactions. A QA repair, operating expense, income entry, and training staff profiles are also included.
4. Export a local backup after a test sale. Restore it in another disposable profile and compare customer credit, invoices, payments and stock. Use the starting fixture to repeat the same checks. Record the connected recovery case separately after approval.

| Scope | Result |
|---|---|
| Local automated | PASS. Node 24.19.0, 92 tests across nine files. New UI regression imports the disposable fixture, checks receipt dates and grouped numeric line amounts, adds one item via digit-by-digit barcode input and Enter, and rejects an unknown scan without changing the cart. |
| Local PDF | PASS after correction. English and Tamil at 58 mm and 80 mm were rendered from the real invoice component, production print CSS and bundled fonts. Verified the widths, receipt number, IMEI, complete amounts, footer and removal of app chrome. Each sample fit one 160 mm test page. Physical printer, driver and cutter remain unverified. |
| Local builds | PASS for the clean default production build and demo build on Node 24. The default entry was 663.11 kB minified and retained the Vite chunk warning. The isolated splitting prototype moved six management pages into lazy chunks and remains outside the app. [Bundle investigation](DEPLOYMENT.md#practical-qa-bundle-investigation) |
| Simulated providers and backup | Existing passing tests cover media validation, owner-scoped recovery, failure and rollback. The new fixture restores through the actual Backup controls. |
| Live production and connected QA | No new live verification or writes. The production acceptance matrix remains three PASS and 15 BLOCKED. |

Use the [hardware checklist](HARDWARE_QA.md) and [feature review](FEATURE_REVIEW.md) to record actual device and live connected results separately.

## Final local acceptance · 2026-12-15

**PASS:** 91 automated tests in nine files using Node 24.19.0. Eighteen POS workflow tests cover seeded cash/card/credit billing, keyboard barcode entry, IMEI sale and quantity adjustment, customer create and repayment, income/expenses, profit by Colombo day and month, invoice print invocation, repairs and save-error feedback, salary, demo role navigation, reload records, profile/display controls, all four mocked media staging controls and replacement, offline behavior, and demo JSON backup/restore. Provider calls were blocked in the demo fixtures.

**PASS:** Clean production build, with a 663 kB main-chunk warning. The updated credential-free demo at `http://127.0.0.1:4188` returned HTTP 200 for Dashboard, POS and Backup. Empty localhost provider probes returned the expected Atlas 503 `configuration` and Cloudinary 503 `unconfigured`.

**BLOCKED:** Actual visual browser, physical scanner and thermal printer checks. Cloudinary upload and Atlas persistence, isolated Firebase role acceptance, clean-device cloud backup and Atlas restore remain pending approved targets and cleanup. The new local tests do not change the hosted acceptance matrix. [20-feature and UI review](FEATURE_REVIEW.md)

## Localhost-first testing

Use a clean checkout of the approved candidate in a separate directory with Node 24 and a disposable browser profile. Do not copy ignored environment files, Vercel project files or provider tokens from the working production-linked checkout. Use the bundled fictional shop and explicit demo mode.

```sh
env -i PATH="$PATH" VITE_POS_AUTH_MODE=demo POS_AUTH_MODE=demo \
  npm run dev -- --host 127.0.0.1 --port 4188 --strictPort
```

Open localhost in the disposable profile and choose a demo administrator or cashier. Demo roles simulate the interface. Use that profile for billing, reports, local image staging and the browser backup rehearsal. Preserve the actual shop's devices and browser storage. Local demo writes affect only the isolated fixture.

**Evidence on 2026-12-15.** A clean archive of `qa-acceptance` at `d040072` ran on loopback without local environment files, a Vercel link or inherited provider credentials. Dashboard, POS and Backup returned HTTP 200. Atlas returned HTTP 503 `configuration` and Cloudinary returned HTTP 503 `unconfigured` for empty localhost API probes. The browser host was unavailable. Nine new jsdom tests exercised cash and credit checkout, selected IMEI sale, product and category setup, shop and language settings, expense entry, simulated reload, portable JSON download/restore and rendering of the remaining management routes. Tests rejected any attempted fetch. All 82 tests passed. Both the demo build and the clean default production build passed. Vite reported a large main chunk of about 663 kB in the production build. The previous mock-media tests cover cloud recovery, rejection and restore rollback. This evidence does not exercise a real browser, physical printer, Firebase, Atlas or Cloudinary.

### Client acceptance checklist

Use the [English and Tamil visual guide](../QA_REPORTS/complete-pos-visual-guide/00_SCREENSHOT_INDEX.md) for supervised rehearsal. Leave client acceptance open until the named operator and target environment are verified.

- [ ] **Daily review.** Match the Colombo report date and Finance filters. Document the shop’s separate cash count and discrepancy process. The POS has no opening float, drawer reconciliation or day lock.

Record PASS, FAIL, BLOCKED or NOT TESTED beside each line with the device or environment and one piece of evidence. Run the steps with a disposable product, customer, repair, employee and images. Use actual business data only for previously authorized read-only checks.

- [ ] **Sign-in and access.** Owner opens the correct workspace and reload preserves the session. Verify logout and re-login on the isolated Firebase project, and confirm Manager and Cashier see only the modules they need. Confirm direct unauthorized requests are refused.
- [ ] **Printer settings.** Save till defaults, verify receipt and A4 tests, scan DEMO-0001, check mismatch and retry, and confirm employee test access without configuration or posting.
- [ ] **Small stickers.** Measure the printed face and feed pitch, verify the short code and blocked oversize warning, then confirm actual scanner input and a multi-copy run.
- [ ] **Price labels.** Verify an authorized reprint and revocation, physical alignment and scans of a manufacturer code, an internal code and a used phone. Compare POS pricing after a price change.
- [ ] **Counter.** Scan an accessory, sell one serialized phone, and complete simulated cash, card and credit checkouts. Compare the payment, credit balance, stock movement and invoice. Reprint a receipt on the shop's thermal printer and check totals, text fit and logo.
- [ ] **Shop operations.** Edit the shop contact details, add a product and category, record and repay customer credit, update a repair, record a simulated reload, and check income, expense, salary and daily/monthly reports. Compare the tested totals rather than relying on screens opening.
- [ ] **Display.** Verify Tamil and English at 100%, 115% and 130%, on phone and desktop widths. Check icon sizes, menu and cart navigation, checkout speed, loading and messages after an error. Confirm preferences remain after reloading.
- [ ] **Images**, after connected write approval. Use all four actual controls for shop logo, background, product image and invoice logo. Replace a test image, check the Cloudinary asset and Atlas record together, reload, and verify the image in a second profile. Record cleanup of the exact assets, receipts and references.
- [ ] **Recovery.** Export and open a portable JSON file. Restore it in a fresh demo profile and compare totals, products and invoice history. In the approved connected environment, test Owner export with an empty image cache, a missing/offline image failure, and the separate Atlas restore drill. Confirm recovery results before handover.
- [ ] **Handover.** The shop owner records the commercial hosting decision, reviews the remaining Atlas exposure, and signs off on the expected counter, staff, image and recovery workflows.

Connected tests use localhost with test-only Firebase, Atlas and Cloudinary bindings once approved. A production sign-in or Owner backup can record an audit event. Confirm scope before attempting either. [Exact fixture resources and cleanup](ACCEPTANCE_ENVIRONMENT.md)

## Cost-optimized acceptance preparation · 2026-12-15

- **PASS** Node 24.19.0. All 73 automated tests in eight files and the production build passed on the clean local `qa-acceptance` source. The backup regressions used local storage and simulated provider fixtures. Vite reported a main chunk of about 663 kB. The clean source excluded local environment files and the Vercel project link. The local asset scan found no credential matches among 12 checked configured values. The public project slug matched only as part of four known folder paths.
- **PASS** Read-only Vercel metadata confirmed Hobby, absence of the named acceptance project in scope, and the currently assigned production deployment at `d040072`. This checked metadata only.
- **BLOCKED** Hosted acceptance, provider cleanup readback, clean-browser backup recovery, and real restore. The browser host and isolated provider management access were unavailable. No acceptance write was attempted. [Acceptance environment](ACCEPTANCE_ENVIRONMENT.md)

## Backup recovery regression · 2026-12-15

| Evidence type | Result |
|---|---|
| Automated suite | PASS. Node 24.19.0, 73 tests across eight files. Twenty-two portable media tests exercise local, offline and missing bytes, simulated provider success and failure, URL scope, invalid and oversized media, deduplication, credential-field exclusion, successful restore, rollback and historical record preservation. A server fixture verifies Owner snapshot scope and audit issuance. |
| Production build | PASS. TypeScript and Vite build to an isolated temporary directory. Vite reported its large-main-chunk warning. |
| Local and production browser | BLOCKED. Browser host unavailable. Visual display scaling and provider delivery from a clean browser remain unverified. |
| Live read-only and live writes | NOT TESTED in this follow-up. Application behavior was tested with local and simulated provider fixtures. Earlier live read-only results remain in the production matrix. |

## Final production acceptance follow-up · 2026-12-15

| Evidence type | Result |
|---|---|
| Automated suite, build and audit | PASS. Node 24.19.0, 50 tests across seven files, production build succeeded with a 658 kB chunk warning, zero production dependency vulnerabilities reported. |
| Simulated-provider and local fixtures | PASS for Firebase and Atlas authorization fixtures, Cloudinary upload signing and receipt retry, and profit and checkout rules covered by the suite. Reproduced the historical Firebase credential warning with a generated local key. |
| Backup and restore fixtures | PASS for seed migration dry run, with no writes. PASS for JSON packaging and mock browser-storage restore, including reference remapping, Cloudinary metadata retention and rollback for invalid media. FAIL for portable export with only the synced reference and no cached image bytes. No live app backup file was created. |
| Live provider reads | PASS for local Atlas connect/ping at 1,056 ms, pooled ping at 74 ms, and Cloudinary authenticated read at 1,689 ms. Cleanup readback did not establish authority for an upload. |
| Live production HTTP and telemetry | PASS for five guard checks on Ready production deployment `d01e4f0`. Both paths ran Node 24. Recovered both warnings on `cee70fd` and traced them to the same Google Auth deprecation. |
| Actual production browser | Initial Owner sign-in remains developer-confirmed. Independent authenticated browser checks were BLOCKED by unavailable browser access. The owner explicitly excluded production writes. |

The [18-workflow matrix](CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15) retains the business and recovery acceptance checks.

## Production cloud verification · 2026-12-15

| Evidence type | Result |
|---|---|
| Automated suite | `npm test -- --run` passed 50 tests in seven files on Node 24.19.0. Firebase and Atlas permission fixtures and Cloudinary fetch stubs test application behavior with mocks. |
| Production build | `npm run build` passed TypeScript and Vite. The 658 kB minified main chunk exceeded the default 500 kB warning threshold. |
| Production dependency audit | `npm audit --omit=dev` reported zero vulnerabilities. |
| Live provider read-only tests | `npm run test:cloud` passed authenticated Cloudinary access and Atlas ping with the local provider configuration. A direct read found the development shop root at schema v4. Cleanup authority for the diagnostic folder was unverified. |
| Production HTTP and Vercel telemetry | Homepage 200. Both API routes returned 401 for missing and invalid credentials. Wrong-origin Atlas POST returned 403. Runtime and Node 24 function invocation records were inspected. |
| Actual production browser tests | Initial Owner sign-in developer-confirmed. The browser host was unavailable for independent refresh, device, sync or permissions checks. Production write tests were deferred pending isolated cleanup. |

See the [production workflow matrix](CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15) for coverage of all requested workflows.

## Production Firebase credential repair · 2026-12-14

- **PASS** Vercel account access and repository link matched the active production project. The deployed commit was `7685873`, with the MongoDB 7.10.0 lockfile and Node 24 loader fix. Vercel function invocation logs reported `nodejs24.x`; production `NODE_OPTIONS` included the ESM option.
- **REPRODUCED** The live login page returned 200 and the Atlas session route returned 401 without a token, then 503 `unavailable` with a fixed invalid bearer. The runtime-log query returned no application exception for the path in the available window. A local malformed-PEM fixture reproduced the 503 and Firebase Admin `app/invalid-credential`.
- **PASS** The approved production-only sensitive Firebase binding was repaired using the existing verified key and the same revision redeployed. The production alias switched to the Ready deployment. The same invalid bearer then returned 401 on Atlas and Cloudinary. Atlas rejected a wrong origin with 403.
- **PENDING** Hosted Owner sign-in and dashboard refresh. The linked Owner was active in the read-only Atlas check and the configured production database name matched. The post-repair audit check did not yet show a newer Owner sign-in. Browser access was unavailable, so the current Owner was asked to sign in privately and refresh.

## Patched MongoDB driver Preview readiness · 2026-12-14

- **PASS** Reviewed `package.json`, `package-lock.json`, `.nvmrc` and `vercel.json`. Clean `npm ci --engine-strict` installed MongoDB 7.10.0 on Node 24.19.0. Online `npm audit --omit=dev` found zero vulnerabilities. The Firebase Admin chain and Vercel loader setting stayed pinned.
- **PASS** All 50 automated tests and the TypeScript/Vite build passed. Vite reported its existing bundle-size warning.
- **PASS** The Vercel builder produced a `nodejs24.x` Atlas function with MongoDB 7.10.0. It rejected a missing bearer token with HTTP 401 and a mismatched origin with HTTP 403. The disabled-loader negative control reproduced `ERR_REQUIRE_ESM`. The signed RSA/JWKS authentication fixture passed.
- **PASS** Using the patched driver, the read-only live check reached Atlas, found the active verified Firebase Owner and prior session, and loaded the v4 workspace. A disposable replica set verified settings save and reload, denied a Manager write, and preserved existing data on repeated initialization.
- **PASS** Isolated Chromium on the patched checkout rendered the Owner dashboard after signing in and after a full page refresh with simulated Firebase and Atlas responses.
- **BLOCKED** The available Vercel credential returned HTTP 403 and the CLI rejected it as invalid. No Preview deployment, hosted Owner session, hosted database check or runtime log inspection was possible.
- **BLOCKED** The Cloudinary diagnostic folder cleanup check did not verify authority. No live uploads or image-reference writes were attempted.

## Vercel Firebase Admin loader · 2026-12-14

- **PASS** Clean `npm ci --engine-strict` on Node 24.19.0, all 50 automated tests, and the TypeScript/Vite production build. Vite reported its existing chunk-size warning.
- **PASS** The Vercel Node builder packaged `api/atlas.mjs` as `nodejs24.x` and traced JWKS and JOSE. The packaged cold start reproduced `ERR_REQUIRE_ESM` with `require(ESM)` disabled. With the configured opt-in, the handler returned HTTP 401 `unauthorized` to an origin-matched request without credentials.
- **PASS** An isolated RSA/JWKS fixture exercised Firebase Admin signature, audience, expiry and revocation checks. A verified signed Owner session succeeded and an unverified email was rejected before Atlas access. A live read-only check initialized Firebase Admin, confirmed the existing verified Owner and recorded session, and pinged Atlas.
- **OPEN** Online `npm audit --omit=dev` reported a critical finding in the existing MongoDB driver 6.20.0 and proposed 7.10.0. The audit reported no Firebase Admin, JWKS or JOSE advisory.
- **PENDING** Authorized Vercel deployment, live function logs, and hosted Owner browser sign-in.

## Empty Atlas workspace initialization · 2026-12-14

- **PASS** The local dry run pinged Atlas and detected the empty workspace. Atlas privilege readback showed find, insert, create collection and create index. Firebase Admin reconfirmed the existing Owner email is verified.
- **PASS** The approved apply committed and read back Gunam Mobile settings. Atlas inspection found all 25 expected collections, validators on all 18 business collections, 11 additional indexes including seven unique indexes, and no business records or upload receipts. A repeated apply reported that the workspace already existed. The workspace remained at revision 0 and settings matched across independent reads.
- **PASS** Atlas readback showed exactly one active Owner with the verified UID and a recorded POS session. The repository loaded the Owner workspace, and the role rules grant Owner shop/branding access and deny cashier shop settings. A disposable replica set verified an actual Owner settings edit and reload, a denied manager edit, repeated setup preserving edits, and refusal to initialize over existing business data.
- **PASS** Node 24.19.0. All 50 Vitest tests passed. TypeScript and the Vite production build passed with a chunk-size warning.
- **PASS** Isolated Chromium rendered the empty Owner dashboard and reloaded it after a full page refresh with simulated Firebase and Atlas responses. The mobile check also exercised bilingual connection feedback and Retry at 130% display size.
- **FAIL** Vercel `/pos` returned 200, but both hosted API routes still returned 500 with `FUNCTION_INVOCATION_FAILED`. Hosted Atlas connectivity remains unverified.
- **PENDING** Direct browser observation of the live Owner dashboard and live Cloudinary file-control tests. Atlas had no image references after setup. The read-only Cloudinary cleanup check could not verify authority on the diagnostic folder, so no live test images were uploaded.

## Atlas Owner session · 2026-12-14

- **PASS** Local `npm run test:mongodb` connected in 2,580 ms. Isolated insert, read, update and cleanup all passed. `npm run test:cloud` connected to Atlas in 837 ms and passed the Cloudinary authenticated read in 1,904 ms. Three SRV targets resolved and passed TCP and TLS 1.2/1.3 probes. URI and explicit development database validation passed without printing values.
- **PASS** Firebase Admin confirmed the existing Owner was enabled, verified and had the password provider. The trusted link command succeeded. Atlas readback confirmed the active profile uses the exact verified UID and has an initialization audit entry.
- **PASS** All 48 Vitest tests and the TypeScript/Vite build on Node 24.19.0. Vite reported its bundle-size warning. Chromium with intercepted services verified session `503 atlas_unavailable`, a hosted-style non-JSON HTTP 500, an 18-second check deadline, a single in-flight session check, explicit Retry, localized feedback at 130% on a 360-pixel viewport and an isolated successful workspace entry.
- **PASS** The live loopback login page returned HTTP 200. Unauthenticated POSTs to both API routes returned HTTP 401 with `unauthorized`.
- **BLOCKED** The live Atlas repository returned `uninitialized` after the Owner link. The approved target had no shop settings root or business collections. Full live Owner browser login awaits workspace setup. Manual Cloudinary uploads, durable Atlas image references and the combined integration test await an authenticated workspace and verified cleanup prerequisites.
- **FAIL** Vercel `/pos` returned 200, but both function routes returned 500 with `FUNCTION_INVOCATION_FAILED`. The account API rejected the available session with 403. The hosted function cause and hosted Atlas connectivity require authorized project logs and runtime access.

## Firebase email verification · 2026-12-14

- **PASS** Node 24.19.0. All 47 tests passed across seven files. The authenticated Atlas and Cloudinary handlers rejected missing and false email verification claims before connecting to Atlas. Invalid mode configuration was rejected. The TypeScript and production build passed with a bundle-size warning.
- **PASS** Chromium against live localhost Vite with intercepted Firebase and Atlas responses. The protected route showed verification, a failed send could be retried, the 60-second resend cooldown survived a page reload, and a 360-pixel viewport fit bilingual controls at 130% display size. Rechecking after verification reloaded the identity and refreshed the token before the first Atlas session request. The unlinked account received the linking message.
- **PASS** Live read-only Firebase Admin lookup. The original configuration returned `invalid_grant` with an account-not-found reason. The existing downloaded credential matched the configured project and private key but supplied a different service account email. With that email and `POS_AUTH_MODE=firebase`, Admin confirmed the existing Owner is enabled, has the password provider and remains unverified.
- **BLOCKED** Live browser sign-in and email receipt require the Owner to enter the existing password privately and confirm the link in their inbox. The Atlas development connection timed out in 5,284 ms. A second, ping-only attempt timed out in 12,112 ms and reported a TLS internal-error alert. The Owner linking transaction and authorized workspace access have yet to run.

## Owner onboarding · 2026-12-10

- Firebase Admin readback confirmed the intended account exists, is enabled, has the password provider, and has an unverified email. A process-only service account email override was used because the configured email differs from the key’s service account.
- On Node 24.19.0, all 44 tests passed, including the server-side owner bootstrap and role guards with test doubles. Live Owner authorization remains unverified.
- Cloudinary authenticated read passed in 1,268 ms. Atlas server selection timed out in 5,113 ms. Owner linking, live uploads and Atlas image reference readback were not attempted.

## Firebase Admin key · 2026-12-10

- Matched the service account project to the configured web project, parsed the PEM key with Node, and verified that environment parsing preserves the key. No live Firebase requests were made.

## Firebase web configuration · 2026-12-10

- Vite loaded all seven Firebase web settings for Gunam Mobile from the local environment. TypeScript and the Vite production build passed, with a bundle-size warning. Live sign-in was outside this check.

## Default language · 2026-12-07

- TypeScript and Vite production build passed on Node 20.20.0.
- Built-app jsdom smoke checks passed on Node 24.19.0 for first-run English, fallback to English for an invalid language, and saved Tamil and bilingual modes. The checks covered HTML language metadata and the 100%, 115% and 130% scale settings. Visual layout was outside this check.

## Deployment investigation · 2026-12-07

- Remote GitHub `main` and local `main` matched at `e439db2be1d4e158b86de983f800c538c3b340b5`. The public GitHub API returned zero deployment records, commit statuses, check runs and GitHub Actions runs.
- A fresh copy from `git archive HEAD` passed `npm ci --offline --engine-strict` and `npm run build` on Node 24.19.0. TypeScript passed and Vite transformed 2,250 modules into `dist`. A separate Node 20.20.0 build emitted identical HTML, JS and CSS hashes, with npm engine warnings for test dependencies.
- Vitest found no test files. An isolated jsdom smoke check executed the built bundle at `/` and `/pos` in Tamil, English and bilingual modes. It verified localized headings, HTML language, display scale, contrast and reduced-motion settings, and Lucide SVG output. Static checks verified font assets, their CSS references and accessibility rules. Real-browser font rendering and Vercel's SPA rewrite were outside this check.
- The [supplied Vercel URL](https://project-hello-93307407.vercel.app/) returned HTTP 302 to Vercel SSO on both routes, including on cache-busting requests. The redirects had `Cache-Control: no-store, max-age=0`. The Vercel API rejected the existing CLI session as invalid. Hosted HTML, asset caching and deployment metadata remain unverified.

## Client usability update · 2026-12-07

- Production TypeScript and Vite build passed with Node 24.19.0. Vitest found no test files.
- Playwright/Chrome passed 405 route and layout combinations across 15 routes, three languages, three sizes and 360, 768 and 1440 px widths. The Extra Large combinations used high contrast. No page-wide horizontal overflow or browser runtime errors occurred.
- Verified first-run defaults, preference persistence, reduced-motion setting, bilingual mobile navigation, and keyboard focus and Escape for checkout. Preference switching left the stored database snapshot byte-for-byte unchanged.
- Verified English barcode cash checkout with a discount, Tamil barcode credit checkout with a localized missing-customer message, persisted sale totals and credit, English and Tamil one-page 80 mm invoice PDFs, expense entry, credit display, repair registration and Tamil repair-status update, simulated reload, profit view and CSV download. Tested browser flows made no external requests.
- Checked both locale files have matching keys and all 625 literal translation calls resolve. Spot contrast checks on body text, primary buttons and navigation labels ranged from 6.32:1 to 15.06:1. High-contrast borders against white measured 5.19:1.
- Captured comparison screenshots for demo entry, dashboard, billing, repairs and reporting. Physical printer output, client terminology and default preferences, and full accessibility conformance remain to be verified.

## Gunam Mobile redesign · 2026-12-07

- `npm run build` passed with Node 24.19.0 and locked dependencies. TypeScript and Vite compiled 2,244 modules. The three photographic assets total about 114 kB before bundling.
- `npm test -- --run --passWithNoTests` completed. Vitest found no test files.
- Playwright with headless Chrome verified profile selection, desktop collapse, mobile drawer focus and Escape, and all module routes at 320, 390, 768, 1024 and 1440px. There was no page-wide horizontal overflow.
- The operational smoke check scanned an accessory barcode, applied a discount, recorded a cash sale, verified its persisted invoice and stock decrement, opened the IMEI inventory, recorded a simulated Hutch reload, and checked monthly report tables and CSV export. The tested desktop flows made no external requests.
- Browser PDF output on an 80 mm page produced one branded invoice with its line item, discount, total and cash payment. The physical printer, other tender flows, legacy migration and full accessibility conformance were outside this smoke check.

## Earlier results
- `npm.cmd run build` passed on 2026-12-06. TypeScript compilation succeeded; Vite transformed 2,234 modules and generated the production bundle.
- The Vercel build configuration was added on 2026-12-06 and the local production build passed that day.
- Browser interaction checks were not available because the browser automation host was unavailable.
- No automated unit or end-to-end tests were run.

## Manual/automated checks still needed
- Validate v1/v2 LocalStorage migration and JSON import/export without losing saved data.
- Exercise cash/card/credit checkout, IMEI uniqueness and stock movements.
- Verify reload credit limits, financial formulas, report period boundaries and CSV content.
- Exercise repair edits, customer repayments, salary entries, invoice reprint and responsive layouts.
- Confirm invoice print output in a browser.

## Client self-management · 2026-12-08

- TypeScript and Vite production build succeeded. Vite reported a 599 kB minified JavaScript chunk advisory.
- Vitest passed eight tests covering v1/v2/v3 migration, revision conflicts, backup payload separation and validation, invoice snapshots, role checks, phone validation and brand contrast.
- Headless Chrome exercised the production build with an isolated profile. Verified business name and contacts, invalid image rejection and injected IndexedDB failure feedback, shop logo upload and replacement, background gallery selection, preset colors, image and settings persistence across a full browser restart, and default restoration.
- Verified bilingual Extra Large settings at 360 px with no page-wide horizontal overflow. Captured desktop and mobile settings screenshots.
- Verified category creation, product upload and price editing, duplicate barcode rejection, accessory stock movement, POS image rendering and cash checkout. The saved sale retained its purchase-cost and price snapshots.
- Verified invoice preview branding, an 80 mm PDF with customer, line item, payment and footer text, and historical reprint after updating the footer. Physical printer testing remains pending.
- Verified employee creation, linked Manager account, last-admin demotion protection, Cashier admin-route denial, JSON export including images, and successful restore with new media IDs. Verified embedded backup images were excluded from LocalStorage runtime records.

## Cloudinary development integration · 2026-12-08

- Production TypeScript and Vite build passed. Vite reported a 607 kB minified JavaScript chunk advisory.
- Vitest passed 12 tests. The Cloudinary handler tests checked public-mode rejection, loopback and token authorization, origin, folder, size and file validation, the remote deletion guard, signed server-side upload parameters, duplicate public IDs on retry, and rejection of unexpected delivery origins. Provider requests were mocked.
- Headless Chrome exercised the loopback Vite endpoint with a mocked Cloudinary provider. Verified rejected and accepted development tokens, local preview while offline, pending state, provider failure, retry to Synced, persistence after refresh, image-inclusive backup and restore with cloud metadata, and the mobile layout.
- A separate production-build Chrome run passed the existing POS workflow, including shop and product images, browser restart, cash checkout, historical invoice reprint, demo role gating, backup restore, and bilingual Extra Large settings.
- Verified the built frontend excludes Cloudinary secret variable names and mock secrets. Verified Git ignores local and production env files and the SPA fallback excludes the API path. Live Cloudinary and a Vercel-hosted function were outside this test run.

## Atlas development · 2026-12-08

- The supplied MongoDB Atlas URI passed a read-only ping. No Atlas collections or data were written.
- The production build passed with a 620 kB minified JavaScript chunk advisory. Sixteen Vitest tests passed across browser persistence, Cloudinary, Atlas validation and checkout, and exact profit calculations.
- A disposable loopback MongoDB replica set verified schema and index creation, Decimal128 persistence, source round-trip verification, idempotent migration, confirmed updates, concurrent checkout for the same stock, idempotent receipt recovery, and full rollback after a deliberately triggered unique-index write error.
- The bundled source passed migration dry-run validation with two sales totaling LKR 26,800, LKR 20,400 outstanding credit and 54 units on hand. These are fictional seed figures. No production data set was selected or imported.
- Chrome connected to the isolated replica set through the development API. It verified unauthorized entry rejection, saving shop settings, offline checkout blocking, checkout and invoice rendering, persisted settings after refresh, and 360 px layout.
- The production-build browser demo also passed its existing v3 migration, product and image management, cash checkout, receipt PDF, roles, image-inclusive backups, and bilingual display checks. No Atlas URI or driver code appeared in the frontend bundle. The Vercel endpoint was verified to fail closed in tests. A hosted Vercel deployment and live Atlas CRUD remain outside this test run.

## Cloud integration audit · 2026-12-08

Atlas live CRUD and verified cleanup passed. Cloudinary returned HTTP 401 and blocked live image and combined tests. The production build, 17 tests, mocked Cloudinary Chrome recovery and production POS Chrome regression passed. See [the measured report](CLOUD_INTEGRATION_TEST.md).

## Final cloud verification · 2026-12-08

The production build, 18 automated tests and isolated Chrome POS and mocked image-recovery regressions passed. Live Atlas CRUD and cleanup passed. Live Cloudinary authentication passed, signed upload returned HTTP 403, and Admin API verified absence of the attempted test IDs. Hosted frontend and disabled API routing were verified on the active URL. See [measured results](CLOUD_INTEGRATION_TEST.md#final-verification-on-2026-12-08).

## Rotated credentials retest · 2026-12-08

Live Cloudinary authentication, independent Atlas CRUD, temporary-ID cleanup, the production build, 18 automated tests, and isolated Chrome regressions passed. Cloudinary rejected signed asset creation with HTTP 403 and explicitly identified missing Create permission. The live combined lifecycle remains blocked. See the [measured report](CLOUD_INTEGRATION_TEST.md#rotated-credentials-retest-on-2026-12-08).

## Cloudinary folder authorization follow-up

Read-only Cloudinary API checks confirmed authentication, dynamic folders, and preset-list access. POS root and branding folder queries returned 404. Public Vercel routes returned 200 and both cloud API POSTs returned disabled 403 responses. The post-permission write tests and build are pending administrator confirmation. See [audit results](CLOUD_INTEGRATION_TEST.md#folder-authorization-follow-up).

## Administrator folder script

The live application-key audit listed two visible root folders and made no writes. The documented role-response fixture covers dry run, administrator validation, scoped grants and idempotence. Production build and 20 tests passed. Administrator inspection, grants and combined lifecycle await protected credentials and approval.

## Existing Cloudinary folder correction

Read-only Cloudinary calls confirmed the five destination paths and external IDs. The application key had no visible assignment in the returned folder role lists. The provider health check, production build and 23 automated tests passed. Live uploads and combined Atlas linking were not tested pending diagnostic credentials and approved permissions.

## Final upload safety check · 2026-12-08

Live health, read-only folder listing, all 23 tests and the production build passed. Chrome rendered the POS catalog both locally and on Vercel, which rejected unauthorized cloud writes. The live integration command blocked before uploading because the protected diagnostic key was unavailable.

The protected administrator preview stopped at local credential validation. The read-only application preview, live health, 23 automated tests and production build passed. The post-approval combined lifecycle was not run.

The single-file workflow passed 24 tests and the production build. Live provider health passed. Unverified test-folder cleanup authority blocked integration writes. Vercel POS and protected API checks passed.

Post-apply role verification returned HTTP 200 with zero visible entries on the five target folders. The production build and 24 tests passed. No live write test ran because cleanup authority could not be verified.

Folder authorization tests cover inherited equivalent grants and an HTTP 200 assignment response with `success: false`. The latter logs sanitized status and stops without further writes. No live role changes or upload tests were performed during this investigation.

All 26 tests passed. The live application-key preview confirmed that the effective key fingerprint matched the project configuration. The role endpoint returned HTTP 200 with zero visible principals on all five target folders. No administrator-authenticated readback was available.

## Post-grant verification on 2026-12-08

All 26 automated tests and the production build passed. Local Chrome rendered the catalog and cart. Both cloud APIs rejected unauthenticated requests locally and hosted. Live CRUD and the signed image lifecycle were blocked. See the [measured results](CLOUD_INTEGRATION_TEST.md#post-grant-verification-on-2026-12-08).

## Manual POS image upload verification on 2026-12-09

29 automated tests and the production build passed. Chrome exercised the four file inputs, browser persistence after reload and the 130% display setting locally and hosted. Atlas CRUD passed. Live Cloudinary upload and cross-device verification were blocked. See [manual upload verification](CLOUD_INTEGRATION_TEST.md#manual-pos-image-upload-verification-on-2026-12-09).

## Firebase and RBAC verification on 2026-12-09

- **PASS** Node 24.19.0, `npm test -- --run`. All 44 tests passed across seven files. New isolated tests cover missing, invalid, expired and revoked tokens, disabled or missing profiles, role-claim rejection, cashier data redaction, denied changes, scoped image requests, owner bootstrap and employee create/disable/reactivate transitions.
- **PASS** TypeScript and Firebase-mode Vite build, plus standalone demo build. Both Vite builds reported a main JavaScript chunk over 500 kB before gzip. The Firebase build used a synthetic server-only private-key marker. The frontend bundle contained neither that marker nor the Admin credential field or SDK import.
- **PASS** Headless Chromium with intercepted Firebase and Atlas responses. Verified protected direct URL redirect, invalid sign-in feedback, password visibility, reset request feedback, successful sign-in, session persistence across page navigation, cashier route and navigation filtering, logout, and the Tamil login at 130% display size on a 360 px viewport without horizontal overflow.
- **PASS** Standalone demo browser smoke test. Completed a cash sale, verified persisted stock and invoice history, and observed zero calls to cloud API routes.
- **PASS** `npm audit --omit=dev` reported zero known runtime dependency vulnerabilities for the final lockfile. The umbrella Firebase web SDK and older Admin package initially introduced advisories. The final build uses the web Auth/App packages and updated Admin SDK.
- **BLOCKED** Live Firebase sign-in, password-reset delivery, owner bootstrap, employee lifecycle, authenticated Atlas transactions and authorized hosted requests. Firebase configuration and credentials for an approved target were unavailable. The existing Atlas timeout was not retested.
- **NOT TESTED** Cloudinary live image lifecycle, Atlas reference persistence from the four file controls, hosted Vercel request handling, and physical invoice printing. The diagnostic-folder cleanup issue remains open. Hosted restore is disabled pending separate import approval.

## Individual employee access QA

- **PASS** 203 automated tests across 17 files on Node 24.19.0. The 11 new employee access tests exercised the real handlers against a synthetic transaction adapter, and two simulated DOM tests exercised English and Tamil Owner controls.
- **PASS** TypeScript and Firebase-mode production bundle using synthetic build identifiers. Vite reported a bundle-size warning.
- **BLOCKED** Headed Chromium. Automatic approval review reported exhausted workspace credits before execution. The prepared harness records local browser actions, API responses, screenshots and failure traces.
- **BLOCKED** Hosted sign-in, real Atlas transactions and connected cloud workflows require separately approved isolated targets and credentials. The production acceptance matrix retains its prior 3 PASS and 15 BLOCKED.

See the [employee access QA index](../QA_REPORTS/employee-access-control/00_PROGRESS.md) and [readiness assessment](../QA_REPORTS/employee-access-control/11_FINAL_READINESS.md).

## Minimum selling price and decimal discounts

- PASS 216 automated tests across 18 files and the Firebase-mode production build including TypeScript. The Vite bundle-size warning remains.
- PASS headed Chromium with the built app and synthetic Firebase and database fixtures. Owner and Cashier flows ran on desktop and Tamil checkout at 390 CSS pixels. English 80 mm and Tamil 58 mm browser receipts were generated and visually checked. A Cashier session picked up a lower employee cap on focus and rejected the previous discount.
- Pending physical thermal printers and separately authorized isolated hosted acceptance. See [discount QA evidence](../QA_REPORTS/checkout-discounts/00_READINESS.md).

## Products catalogue filtering and views

- PASS 221 automated tests across 19 files on Node 24.19.0. TypeScript and the Firebase-mode production build passed with Vite’s bundle-size warning.
- PASS headed before/after checks using the actual built app and a synthetic Firebase and Atlas fixture. Checked relation-aware filtering, selected-category creation, reassignment, search, pagination, details, list/grid, image zoom, permission boundaries, Tamil layouts and the POS scanner path. The three headed pricing regression scenarios passed on the same build.
- NOT TESTED Live product assignments, live provider delivery and hosted performance. See [catalogue QA](../QA_REPORTS/product-catalogue-improvements/00_READINESS.md).

## Supplier purchasing and bulk inward

- **PASS** 231 automated tests across 20 files, including 10 purchasing regression cases.
- **PASS** TypeScript and the Vite production build on Node 24.19.0. Vite reported its existing bundle-size warning.
- **PASS** Three headed Playwright cases in Chromium 149 with one worker. The built app ran against synthetic Firebase identities and an in-memory transaction adapter on loopback. The cases verified mixed receipt and payable, used-device inspection and checkout, a supplier credit, Cashier denial and Tamil at 390 CSS pixels.
- **PASS** Chromium rendered A4, 58 mm and 80 mm supplier voucher PDFs and an A4 supplier statement. Extracted PDF text confirmed amounts and signature fields.
- **BLOCKED** Connected Atlas acceptance, production posting, supplier-ledger recovery and physical scanning/printing are separate release gates. The live production acceptance matrix remains 3 PASS and 15 BLOCKED.

See the [purchase QA index](../QA_REPORTS/purchase-management/00_PROGRESS.md) and [browser execution results](../QA_REPORTS/purchase-management/test-results/purchase-browser.json).

## System-wide action audit

- **PASS** 234 automated tests across 20 files, TypeScript, production build and Git diff validation. No lint script is configured.
- **PASS** Eight headed Chromium scenarios on the synthetic Firebase/Atlas fixture. The audit visited 21 routes at all six requested widths in English and Tamil at 130% scale. Selected existing dialogs opened and closed successfully. Individual unrelated actions are marked separately in the matrix.
- **PASS** Supplier, mixed purchase, initial and subsequent payments, return credit, statement, used-phone checkout, refresh and repeat sign-in. Validated simulated ledger readback, role denials and voucher reprints.
- **PASS** English and Tamil statement PDFs and A4, 58 mm and 80 mm payment voucher PDFs. Physical printers remain unverified.
- **BLOCKED** Live provider acceptance, installed-app version and hosted financial posting. See the [action audit](../QA_REPORTS/system-wide-action-audit/00_PROGRESS.md).

The final synthetic recheck also rendered all 21 routes with empty business collections and verified the create controls and statement prerequisite. [Final action audit evidence](../QA_REPORTS/system-wide-action-audit/test-results/final-recheck-88d0fa6.json).

## LKR presentation

- **PASS** 251 automated tests, TypeScript, production build and Git diff validation.
- **PASS** 14 headed local cases spanning currency and document checks, pricing regression and purchasing regression. English/Tamil historical invoice PDFs preserved complete large amounts on 58 mm, 80 mm and A4. Verified repair, installment schedule, supplier documents and financial report output.
- **Pending** Physical printer output and any hosted acceptance. [Currency verification and evidence](../QA_REPORTS/currency-formatting/03_VERIFICATION.md)
