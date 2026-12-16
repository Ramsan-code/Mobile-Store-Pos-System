# Phone Leasing · local implementation and acceptance

## Operator entry points

- **Workspace → Phone Leasing** follows **Customers**. Open `/leases` or a saved lease at `/leases/:saleId`.
- Choose **New lease**, a customer and an in-stock serialized phone. Review the quote before confirming handover. Rate and down payment are entered explicitly. The form supports 6 or 12 months, adjustable service and price, and a separate first payment date.
- Find posted leases by number, customer, phone, IMEI or serial. Filter by customer, date and status and choose 10, 25 or 50 rows. A detail view shows the agreement, upcoming and overdue installments, component balances, repayments and documents. Owners can also open leases from Customers and Invoices.
- **Record payment** accepts partial, multi-installment and early payments. A posted repayment can be fully reversed by the Owner with a reason and an explicit confirmation. Staff distinguish data correction from a recorded customer refund. Any actual return of money is separately handled by staff.

## Financial reconciliation

| Client example | LKR |
| --- | ---: |
| Phone selling price recorded once at handover | 58,500.00 |
| Service charge | 2,900.00 |
| Combined amount before interest | 61,400.00 |
| Down payment at 30% | 18,420.00 |
| Combined financed principal | 42,980.00 |
| Interest at 4% per month for six months | 10,315.20 |
| Remaining installment balance | 53,295.20 |
| Total payable including down payment | 71,715.20 |

The schedule has five installments of LKR 8,882.53 and one of LKR 8,882.55. The 4% rate is a supplied example. Rates are initially blank.

The down payment applies to the handset first. The remaining handset principal, service and interest are apportioned across the agreed installments in cents using proportional shares and largest remainders. The final installment clears all rounding differences. Each repayment fills the oldest unpaid installment and applies its amount to that installment’s handset principal, service, then interest before moving to the next. The original allocation and due dates are retained.

The phone sale and historical cost enter product revenue and COGS once. The initial receipt and later payments enter cash movement once. Phone principal collected reduces lease receivables. Collected service and interest enter POS profit on the receipt date. Scheduled future amounts remain receivables. Customer ordinary credit, inventory and IMEI balances are independent of subsequent repayments. The due dates follow the agreed first payment day and use the last calendar day for shorter months. Upcoming installments use a seven-day window.

A reversal records a new event on the actual reversal date. It restores the original event’s exact phone, service and interest components and the affected installments. The original receipt, payment date and amount are preserved. Its Reversed status is derived from the linked event. Cash movement and recognized service and interest reverse on the reversal date. The handset remains sold. A completed lease can reopen as Active or Overdue. Terms, penalties, additional interest and early-settlement discounts remain outside this implementation.

## API and database

Use `POST /api/atlas` with `X-Atlas-Action` set to `lease:v1:list`, `lease:v1:detail`, `lease:v1:create`, `lease:v1:pay` or `lease:v1:reverse`. Existing origin and verified Owner permissions apply. Dedicated read operations return bounded page or detail payloads. Writes validate the exact operation, stable UUID and expected workspace revision. Duplicate transport retries return the saved result. Stock/receipt/lease/audit changes use a single transaction. Repeating a reversal under a different request ID is refused.

Optional v4 lease terms live on the existing sale. Down payment, repayment and reversal events live in the existing payments collection and use existing workspace backup exports. The parties and applicable cost are snapshotted at handover. Historical sales and ordinary credit remain compatible. The new sale and payment indexes are registered in the existing setup path. Test indexes and read plans in the approved hosted environment before rollout. Keep the current validation available if disabling the UI after leases have been recorded. Never discard posted sales or receipts to restore older code.

Hosted API writes are disabled. Only an explicitly opted-in loopback test handler can exercise authenticated writes, and the browser demo can simulate posting on localhost. The local MongoDB verification used its own loopback replica set and disposable database directory. No cloud resources or production records were used.

## Evidence

| Verification | Result |
| --- | --- |
| Node 24 automated regression | **PASS** · 180 tests across 14 files |
| Forced TypeScript and Firebase-mode production build | **PASS** · Vite reported the 828 kB main bundle above its 500 kB warning threshold |
| Headed Chromium lease acceptance | **PASS** · four scenarios with a disposable browser profile and no hosted requests |
| Existing headed role, checkout, finance and backup regression | **PASS** · [seven cases](regression/test-results/chromium-workflows.json) |
| Local MongoDB replica set | **PASS** · MongoDB 7.0.29 transactional persistence and concurrency |
| Browser thermal documents | **PASS** · each verified PDF is one page at its requested width |
| Hosted acceptance and physical printers | **PENDING** |

- [Sidebar](leasing-sidebar.png), [new lease](new-lease.png), [lease details](lease-details.png), [repayment](record-repayment.png), [reversal confirmation](reverse-repayment.png), [Tamil mobile](tamil-mobile.png).
- [Initial lease receipt](lease-receipt-58mm.pdf), [installment schedule](schedule-80mm.pdf), [repayment receipt](repayment-58mm.pdf), [reversal receipt](reversal-58mm.pdf), [customer statement](statement-80mm.pdf). These are browser PDFs. Physical printers remain pending.
- [Headed browser results](browser.json) cover the local Owner workflow, rounding, partial and final repayments, reopening, search and filters, Finance and Invoices, and Tamil at 130%.
- [Local MongoDB 7.0 results](local-mongo.json) verify actual persisted transactions, concurrent handover, exact repayment reversal, stock protection and unchanged customer credit.
- Authenticated handler tests use synthetic Firebase profiles and a transactional adapter. They cover Owner authorization, hosted posting rejection, pagination, duplicate receipts, ordinary credit compatibility, rollback on a failed payment insert and replay protection.
- The first browser trace shows the harness reading navigation before the workspace finished mounting. It was corrected to wait for the sidebar link. [Initial trace](initial-browser-failure.zip).

## Delivery status

**Local Owner review is ready. Production lease posting and client handover remain NO-GO.** Confirm the interest and allocation policy with the client and obtain accounting sign-off, hosted acceptance and physical thermal printer verification. The production acceptance matrix remains 3 PASS and 15 BLOCKED. No commit, push or deployment was performed.

## Modified files

- `docs/API.md`
- `docs/BUSINESS_RULES.md`
- `docs/CHANGELOG.md`
- `docs/DATABASE.md`
- `docs/PROGRESS.md`
- `docs/RBAC.md`
- `docs/TASKS.md`
- `docs/TESTING.md`
- `qa/counter-fixture.mjs`
- `qa/lease-browser.cjs`
- `qa/lease-local-mongo.mjs`
- `server/atlas/finance.mjs`
- `server/atlas/handler.mjs`
- `server/atlas/history.mjs`
- `server/atlas/leases.mjs`
- `server/atlas/leases.test.mjs`
- `server/atlas/repository.mjs`
- `server/atlas/schema.mjs`
- `server/auth/access.mjs`
- `shared/finance-ledger.d.mts`
- `shared/finance-ledger.mjs`
- `shared/permissions.mjs`
- `shared/phone-leasing.d.mts`
- `shared/phone-leasing.mjs`
- `src/App.tsx`
- `src/locales/en.json`
- `src/locales/ta.json`
- `src/pages/Accounts.tsx`
- `src/pages/CustomerManager.tsx`
- `src/pages/Finance.tsx`
- `src/pages/Invoices.tsx`
- `src/pages/LeaseDocuments.tsx`
- `src/pages/LeaseForm.tsx`
- `src/pages/PhoneLeasing.tsx`
- `src/pages/Pos.tsx`
- `src/pages/Reports.tsx`
- `src/pages/phone-leasing.css`
- `src/repositories/atlasRepository.ts`
- `src/repositories/databaseRepository.ts`
- `src/repositories/shopSettings.ts`
- `src/types/database.ts`
- `src/utils/finance.ts`
- Local evidence and report under `QA_REPORTS/phone-leasing/`.
