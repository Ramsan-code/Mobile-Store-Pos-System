# Finance management · local QA

## Findings

| Finding | Root cause and change |
| --- | --- |
| Transactions were difficult to find | Income and expenses rendered as compact separate lists with no search, paging or row actions. They now share a full-width table with tabs, combined filters, details and accessible paging. |
| Individual history was unavailable | Manual records had no stable person relationship. New records optionally link a customer, employee or supplier by type and ID. Historical rows without an ID remain unassigned. Source-linked sale, reload, repair and payroll records retain their existing IDs. |
| The selected dates disagreed with profit | The receipt and outflow cards used the date picker, while the profit cards and breakdown read all records. All four cards now use a common selected period. Person and transaction filters affect the table and statement, and shop summary labels state that those totals use the dates only. |
| Profit was hard to interpret | Profit icons used mixed tones and amounts inherited the same text style. Positive profit is green, loss red and zero slate. Recorded outflow and cost amounts use orange. |
| Authenticated Finance appeared to be a demo | The old badge and demo description were unconditional. The page now distinguishes demo, development Atlas and authenticated Atlas contexts. |
| No safe correction surface | The original snapshot write deliberately protected posted ledgers. The Finance command permits Owner corrections to category, description, reference and notes and records old and new values in the authenticated audit. Amount, date, method, person and commission linkage remain immutable. The form can be cancelled before a write. |

## Individual ledger and pagination

- Select a person by name plus an identifying number or open their statement from a transaction row. IDs distinguish people even when names and phone numbers match.
- Shop totals and individual statement totals cover the full selected period or the complete matching statement. Page size affects the table only. Rows sort by date descending and then by stable source key. Every filter change starts at page one.
- Date presets use Colombo days. This week runs Monday through Sunday.
- Firebase-mode Finance opens a dedicated read scope. Server queries take dated candidates from the existing finance collections and send only the requested 10, 25 or 50 rows plus counts and totals. UTC and offset-based historical timestamps are filtered to the exact Colombo day after the indexed candidate query. Each request still examines the selected date window to compute totals and the exact count. Very broad date ranges and index effectiveness need isolated Atlas verification.
- The CSV reads all matching pages at one workspace revision. It contains the shop, distinct person ID, selected period, generation date, transaction details and totals. Formula-leading text is escaped for spreadsheet export. The displayed current customer receivable or employee advance balance is separate from selected-period cash movement.
- The system has no general opening and closing balance, account-transfer or supplier payable ledger. Individual cash totals exclude credit issuance and internal repair or reload cost estimates.

## Financial calculation audit

| Component | Verified treatment |
| --- | --- |
| Product sales and COGS | Sales use recorded transaction totals for the selected period. COGS uses historical line quantity and cost. Legacy invoices missing costs do not gain a fabricated value. Gross profit retains its sign. |
| Cash received and credit | Recorded payments are counted once. A credit repayment appears as money received and never increases sales or profit. Credit sales and credit reloads display their credit-issued amount separately from cash. |
| Repair payments and costs | The saved total received uses the recorded payment date or intake date for older entries. Posted part costs use their logged usage date. Other actual costs retain existing date assignment. Repair records do not reconstruct separate instalments from one cumulative receipt. |
| Reloads | Completed reload margin is the recorded charge less provider cost. Credit reloads do not add cash. Deferred commission creates income only when an existing receipt was posted. |
| Payroll, other income and expense | Salary is a profit expense. Advances are recorded outflows and repayments are recorded inflows under the existing business rules. Both are distinct from salary expense. Manual income and expense enter their existing profit categories. |
| Cash movement and shop outflow | The individual statement adds actual recorded receipt and payout entries. The shop outflow card includes recorded costs, with no assumed cash method for repair or provider costs. No inventory purchase cost is added a second time to gross profit. |
| Transfers and corrections | Bank transfer is the recorded payment method. The owner must confirm a separate policy for internal account transfers, posted-entry reversals and adjustments before those are added. Older aggregate repair payments cannot produce a multi-payment timeline. |

## Database and API compatibility

Optional v4 fields `party`, `reference` and `notes` preserve older backups. A saved party contains a type, ID and display name snapshot. Creation resolves active people on the server. Hard deletion of a finance-linked customer is blocked. The generic save path continues to protect posted ledger history.

Owner-only `finance:v1:session`, `page`, `create` and `edit` actions use the existing origin and identity guards. Create and edit serialize with the existing workspace revision. Create retries reuse the stable row ID. Dedicated finance actions do not fall back to fetching or rewriting the entire workspace. Finance indexes are declared in existing setup code. An isolated deployment should apply and verify them before hosted load testing.

There is no schema rewrite. Once new fields have been written, preserve backwards read and validation support if rolling back the Finance UI. Rehearse an isolated backup restore before a hosted release. Retain all posted records and audit history.

## Executed evidence

| Check | Result |
| --- | --- |
| Node 24 automated tests | Passed · 175 across 13 files |
| Forced TypeScript check and Firebase-mode build | Passed in local verification. Vite reports the 772 kB main chunk exceeds its 500 kB warning threshold. |
| Headed Chromium demo | [Passing results](browser.json). Verified entry, details, metadata edit, duplicate names, paging, totals across pages, combined filters, CSV export, periods, color states and 130% Tamil mobile layout. |
| Headed Chromium with real loopback handlers | [Passing results](atlas-simulated/test-results/finance-browser.json). Simulated Firebase identity and transactional Atlas adapter. Verified Owner session, paginated API, create/edit/readback, Manager denial and no full workspace request during Owner Finance use. |
| Existing headed regression | Six selected cases passed for checkout, credit, repairs, Finance and reports, reload validation and portable backup. [Execution results](regression/test-results/chromium-workflows.json) |
| Local screenshots | [Before](before.png), [after desktop](after-desktop.png), [individual statement](after-statement.png), [Tamil mobile](after-mobile-tamil.png). |
| Hosted and production | Blocked pending approval for isolated acceptance. No live business records were used. Production acceptance remains 3 PASS and 15 BLOCKED. |

The attachment supplied the written issue. The before screenshot was captured from the original local app. The first headed run exposed ambiguous select labels, corrected with explicit accessible names. The second stopped because the harness expected one green card when both received and net metrics correctly showed the same positive amount. Both traces are retained. [Label trace](first-run-failure.zip) · [Assertion trace](second-run-failure.zip)

## Release decision

**Local owner review ready. Production promotion and client handover remain NO-GO.** Approval is needed for connected Atlas verification and any policy for irreversible changes to posted amounts, account transfers or supplier payables. The work has no commit, push or deployment.

## Modified files

- `docs/API.md`
- `docs/BUSINESS_RULES.md`
- `docs/CHANGELOG.md`
- `docs/DATABASE.md`
- `docs/PROGRESS.md`
- `docs/TASKS.md`
- `docs/TESTING.md`
- `qa/counter-acceptance.mjs`
- `qa/finance-browser.cjs`
- `server/atlas/finance.mjs`
- `server/atlas/finance.test.mjs`
- `server/atlas/handler.mjs`
- `server/atlas/repository.mjs`
- `server/atlas/schema.mjs`
- `shared/finance-ledger.d.mts`
- `shared/finance-ledger.mjs`
- `shared/record-removal.mjs`
- `src/App.tsx`
- `src/components/FirebaseGate.tsx`
- `src/locales/en.json`
- `src/locales/ta.json`
- `src/pages/Accounts.tsx`
- `src/pages/Employees.tsx`
- `src/pages/Finance.tsx`
- `src/pages/FinanceEntry.tsx`
- `src/pages/finance.css`
- `src/repositories/atlasRepository.ts`
- `src/repositories/databaseRepository.test.ts`
- `src/repositories/databaseRepository.ts`
- `src/types/database.ts`
- `src/utils/finance.ts`
- Report and captured evidence under `QA_REPORTS/finance-enhancement/`.
