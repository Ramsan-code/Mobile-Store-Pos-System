# Client business enhancements · local acceptance

## Scope and workflow

| Stage | Implementation | Evidence |
| --- | --- | --- |
| A · Selling prices | Existing selling price stays as cash. Optional credit and discount prices are selected per cart line independently of cash, card or credit payment. The server resolves current preset prices and records the actual transaction values. Choosing a discount preset disables the separate order discount. | [Browser results](A-browser.json), [catalog editor](screenshots/price-editor.png), [cart](screenshots/price-cart.png), [Owner confirmation](screenshots/price-loss-approval.png) |
| B · Reload commissions | All rates and settlement methods start unset. The Owner configures each of Dialog, Mobitel, Airtel and Hutch. An incomplete setting retains manual cost entry. A complete setting calculates expected commission at the configured rate and rounds half up to whole LKR. Upfront discount reduces provider cost. Deferred and Manual / Other retain actual provider cost. Manual / Other accepts applicable commission details. | [Browser results](B-browser.json), [upfront calculation](screenshots/reload-upfront.png) |
| C · Repair intake | Existing tickets keep their dates. New tickets default to 15 calendar days after receipt in Asia/Colombo. Intake captures battery, memory card and other accessories. Staff can see the collection countdown or overdue state and capture the actual collection date. A repair-specific receipt reuses the existing print styles. | [Browser results](C-browser.json), [intake](screenshots/repair-intake.png), [58 mm PDF](repair-58mm.pdf), [80 mm PDF](repair-80mm.pdf) |
| D · Repair parts | Owner and Manager can confirm consumption from quantity-based inventory. The workspace save checks the revision, stock, unit cost and matched movement before writing. For a part billed on an existing customer invoice, link that invoice to the repair instead of consuming stock again. | [Browser results](D-browser.json), [consumption confirmation](screenshots/repair-stock-confirm.png) |
| E · Installment calculator | Standalone monthly-flat preview supports a service charge, amount or percentage down payment, 6 or 12 months, adjustable interest and dated installments. Interest starts blank. | [Open calculator](installment-preview.html), [browser results](E-browser.json), [example](screenshots/installment-example.png) |

## Financial controls

- The checkout allocates order discounts across lines in cents before comparing the resulting amounts with product or serialized-unit cost. Zero gross profit is allowed. A losing line requires an Owner to confirm the sale and give a reason. An Owner completes the checkout from their own session when a cashier encounters this block. The signed-in role is checked by the server. The sale snapshot and authenticated audit retain the approving identity, timestamp, reason, quantities, net selling amounts, applicable costs and losses.
- Reload base profit is the customer charge less the actual provider cost. An upfront discount is already reflected in provider cost. Deferred expected commission stays outside income until the Owner records separately received cash or bank transfer. Partial receipts can total up to the recorded expectation. Settled receipts enter the existing income ledger once.
- Stock-backed repair parts record cost on the consumption date for daily and monthly reporting. A linked existing POS sale keeps its original stock movement, cost and revenue. Eligible links are customer-matched quantity-based sale lines, with total linked quantity capped across all repairs. For identical untracked units, the operator identifies the physical part before selecting the source. For linked invoice parts, enter only the service and unbilled charges on the repair.
- The installment example uses LKR 58,500 plus LKR 2,900, with LKR 18,420 down. At the illustrative 4% monthly rate over six months, LKR 42,980 principal yields LKR 10,315.20 interest and a LKR 53,295.20 installment balance. Five installments of LKR 8,882.53 and one of LKR 8,882.55 reconcile the balance. The standalone tool has no posting or provider integration.

## Compatibility and rollback

The implementation adds optional v4 fields, without a database migration or seed rewrite. Older catalog rows retain their cash price. Legacy sales, reloads and repairs retain their recorded values. Validate a portable backup on an isolated profile before a release and retain the revision and image-inclusive file. Deploying an older server after new fields have been used can cause writes against new snapshots to fail its stricter legacy field allowlist. Keep the new validation and read compatibility when disabling the new UI, or rehearse an owner-approved pre-change restore in isolation. Preserve new financial events and stock movements before deciding on production recovery. Do not discard them to make a legacy build accept a backup.

## Testing and release decision

| Check | Result |
| --- | --- |
| Node 24 automated suite | **PASS** · 171 tests across 12 files |
| Forced TypeScript build check | **PASS** |
| Firebase-mode Vite production build | **PASS** · Vite reported the 745 kB main bundle above its 500 kB warning threshold |
| Focused headed Chromium | **PASS** · all five stages using disposable inputs |
| Existing headed browser regression | **PASS** · all 12 selected cases covering role routes, checkout, IMEI, credit, catalog, repairs, reports, reloads, backup and offline demo checkout. [Case evidence](regression/test-results/chromium-workflows.json) |
| Repair receipts | **PASS** · each browser-rendered PDF is one page at its selected width. [58 mm](repair-58mm.pdf) · [80 mm](repair-80mm.pdf) |
| Installed printers and isolated hosted writes | **PENDING** |

Headed testing exposed an overlapping reload receipt button. Wrapping the commission cell fixed the overlap and the click passed on rerun. The first calculator run was blocked by the harness's local-file routing rule. Loading the standalone HTML directly into the browser page corrected the test setup. [Reload failure trace](B-failure.zip) · [Calculator harness failure trace](E-failure.zip)

- Automated tests cover actual backend handler guards using simulated identity and an in-memory Atlas transaction adapter. Local browser evidence uses disposable fixtures and real Chromium. Browser evidence includes JSON backup download and reimport. Receipt PDFs verify browser output at the configured page widths. Physical printers remain untested.
- The focused browser suite runs with one browser and serial cases. Start a demo-mode Vite preview on localhost, set `POS_QA_ORIGIN` to that URL and `POS_QA_PLAYWRIGHT` to an installed Playwright package, then run `node qa/client-business-browser.cjs`. Pass A through E as arguments to rerun individual stages. Use `POS_QA_OUT` for a separate evidence directory.
- Production promotion and client handover remain **NO-GO**. No hosted or live provider writes were performed. The recorded production acceptance matrix is 3 PASS and 15 BLOCKED. Isolated hosted acceptance and physical printer checks are pending.
- The Owner must confirm the installment terms, customer disclosures, accounting treatment and repayment/adjustment rules before approving any posting. Confirm consumed-part corrections and unused returns before enabling stock reversals. A future correction should keep the original event and post a linked adjustment only when staff verify that the part has physically returned to usable stock.

## Modified files

- `docs/CHANGELOG.md`
- `docs/DATABASE.md`
- `docs/FEATURE_REVIEW.md`
- `docs/PROGRESS.md`
- `docs/ROADMAP.md`
- `docs/TASKS.md`
- `docs/TESTING.md`
- `qa/browser-audit.mjs`
- `qa/client-business-browser.cjs`
- `server/atlas/checkout.mjs`
- `server/atlas/counter.test.mjs`
- `server/atlas/repository.mjs`
- `server/atlas/schema.mjs`
- `server/auth/access.mjs`
- `server/auth/accounts.mjs`
- `shared/pos-pricing.d.mts`
- `shared/pos-pricing.mjs`
- `shared/reload-commission.d.mts`
- `shared/reload-commission.mjs`
- `shared/repair-dates.d.mts`
- `shared/repair-dates.mjs`
- `src/App.acceptance.test.tsx`
- `src/App.tsx`
- `src/locales/en.json`
- `src/locales/ta.json`
- `src/modules.css`
- `src/pages/Accounts.tsx`
- `src/pages/CatalogAdmin.tsx`
- `src/pages/Finance.tsx`
- `src/pages/Pos.tsx`
- `src/pages/Reloads.tsx`
- `src/pages/RepairParts.tsx`
- `src/pages/Reports.tsx`
- `src/pos.css`
- `src/repositories/atlasRepository.ts`
- `src/repositories/databaseRepository.ts`
- `src/types/database.ts`
- `src/utils/finance.test.ts`
- `src/utils/finance.ts`
- Evidence and standalone calculator under `QA_REPORTS/client-business-enhancements/`.
