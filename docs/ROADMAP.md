# Roadmap

## Client business enhancements

Pricing presets, controlled below-cost checkout, configurable reload commissions, and the repair intake and stock workflows are implemented locally. Review the local installment calculator and confirm repayment and reversal rules before extending the ledger. Confirm the physical printer setup and isolated hosted acceptance before client handover. [Local evidence](../QA_REPORTS/client-business-enhancements/README.md)

## Phase 09B Stage B

Stage B is locally verified and Phase 09B remains **IN PROGRESS** at the owner checkpoint. History uses bounded sales and payment pages, exact invoice lookup and supported customer and IMEI/serial search. Stage C begins only after owner approval. Phase 08 remains deferred and deployment and handover remain NO-GO. [Evidence](../QA_REPORTS/bounded-workspace/stage-b/10_OWNER_CHECKPOINT.md)

## Phase 09B Stage A

Phase 09B is **IN PROGRESS**. Stage A adds and locally verifies bounded counter bootstrap, checkout and recovery. Stop at the owner review checkpoint before Stage B. Legacy history, saves, reports and backup still require later stages. Phase 08 remains deferred and production promotion and handover remain NO-GO. [Evidence](../QA_REPORTS/bounded-workspace/00_PROGRESS.md)

## Phase 09A local validation and capacity

Phase 09A verified the reload amount fix locally. The owner’s three-year planning case returned 34.12 MB for an Owner workspace read. Prioritize the approved next step only after owner sign-off on bounded transport, history and reporting. Phase 08 and production promotion remain on hold. [Phase 09A evidence](../QA_REPORTS/capacity-remediation/08_FINAL_READINESS.md)

## Phase 09 commercial review · 2026-12-16

Phase 08 connected QA is deferred by the owner and retains its 3 historical PASS and 15 BLOCKED. The Phase 09 offline commercial and security review is complete. Next seek approval for focused reload validation remediation and shop-scale capacity verification, then commercial plan approval and a resumed isolated Phase 08. Client acceptance, hardware testing, training and handover remain open. [Phase 09 evidence](../QA_REPORTS/commercial-review/10_FINAL_COMMERCIAL_READINESS.md)

## Phase 08 connected QA · 2026-12-16

Phase 08 remains incomplete at isolated target confirmation. Complete read-only preflight, then approved connected functional testing, protected Preview acceptance and cleanup. Commercial hosting, client acceptance, counter hardware, training and handover remain open.

[Phase 08 progress and evidence](../QA_REPORTS/connected-acceptance/00_PROGRESS.md)

## Single-shop priorities

The shop keeps Vercel, GitHub, React, Vite, Node 24, Atlas, Firebase Auth and Cloudinary. Existing modules are the handover scope. The Owner's successful sign-in is developer-confirmed. The production matrix remains three PASS and 15 BLOCKED because the remaining checks need a usable browser, controlled connected targets and cleanup evidence.

1. Finish the routine counter and Owner flows on localhost with synthetic data. Verify actual edits, cash/card/credit billing, stock and IMEI movement, repairs, simulated reloads, staff and finance records, reports, and a readable real thermal receipt.
2. Rehearse a portable JSON export and browser restore. Then verify cloud-image recovery from a second clean profile and an Atlas recovery drill with isolated data.
3. Approve only the connected test resources and cleanup needed for Firebase roles, the four manual image controls and Atlas readback. Run the client session on the verified scope.
4. Close commercial hosting and security review before client handover. Keep the working Vercel deployment and consider one-seat Pro for commercial use only after cost approval. Defer Static IPs and infrastructure upgrades unless a demonstrated requirement changes the decision.

Supplier workflows, returns/refunds, split tender and a deeper repair ledger remain later work unless the client identifies them as essential to operating the shop. [Acceptance checklist](TESTING.md#client-acceptance-checklist) · [Deployment plan](DEPLOYMENT.md#single-shop-deployment-plan)

## Owner decisions before extending stock or billing

| Requested area | Existing behavior | Smallest proposed addition and approval needed |
|---|---|---|
| Returns | Invoice history reprints sales. The returns collection is reserved. The generic Atlas save rejects adding or removing returns, and there is no return transaction. | Start from the original invoice. Approve whether one or all lines may be returned, who may authorize it, required reason, and which condition restores stock. Limit returnable quantity to the original quantity less earlier returns. Match serialized returns to the sold IMEI. Keep the original invoice and record the return and stock movement together. |
| Refunds and credit adjustment | Cash, card and credit sales are recorded. Customer repayment records receipts. There is no refund settlement or external processor. | Approve whether cash refunds, manual card refund recording and credit adjustment are needed now, and which role can use them. Specify how original discounts are allocated and how a partly paid or since-repaid credit sale is settled. Cap payouts by eligible collections net of previous refunds and record receivable adjustment separately. Preserve the original sale and payment history. |
| Stock receiving | Inventory can add accessory quantity with a reason, and Products can add individual IMEI stock. Neither issues a supplier receipt. | Decide whether these existing screens suffice. If a receipt is needed, approve a small linked receipt containing supplier/reference, date, quantities or IMEIs and costs. Decide if new received cost updates the current catalog cost. Purchase orders, supplier payables and bulk imports can follow only if required. |

These are pending decisions. No new return, refund or supplier receiving workflow was implemented.

## Final local review checkpoint

The [20-feature review](FEATURE_REVIEW.md) records tested behavior separately from connected or device acceptance. The expanded suite covers local counter, stock, customer, reports, repairs, payroll, settings, backups and simulated images. Prioritize the physical receipt and scanner, real bilingual layout, isolated role and four-file-control checks, and a clean-browser backup plus Atlas restore. No replacement hosting or paid network features are planned.

| Area | Status |
|---|---|
| App foundation, responsive navigation, seed data and LocalStorage | Complete |
| Phone IMEI tracking and accessory stock adjustments/history | Partial: device records and movements delivered; product and category editing delivered; supplier workflows and receiving are implemented locally and await isolated acceptance |
| POS and billing | Partial: search, cart, discounts, cash/card/credit, IMEI checkout and printable invoices delivered; returns/refunds and split tender remain |
| Customers and credit | Partial: customer CRUD, history and balance repayment delivered; deeper account ledger remains |
| Repairs | Partial: ticket lifecycle and cost/charge/receipt tracking delivered; dedicated payment ledger and parts use remain |
| Finance and profit | Partial: income, expenses and demo profit estimate delivered; accounting-grade ledger/tax treatment remains |
| Reloads | Simulated Dialog/Mobitel/Hutch/Airtel recording delivered; provider integration intentionally absent |
| Employees and salary | Demo employee, salary and advance tracking delivered |
| Daily/monthly reports and invoices | Delivered with CSV report export and invoice reprint |
| Backup | Demo JSON export/import and same-browser backup delivered. Firebase owner export added and live verification pending. Hosted restore requires approval |
| Admin self-management | Business, branding, products, categories, employees, invoice and display settings implemented. Connected browser write acceptance and cleanup remain pending. |
| Authentication and authorization | Demo route checks, Firebase email verification and server roles implemented. Live Owner sign-in is developer-confirmed and public API rejection is verified. Owner reload, explicit workspace readback and live employee authorization remain pending. |

Reload and payment records remain simulated where applicable. Real external services require separate authorization.

Supplier purchasing promotion additionally requires approved costing, private seller evidence handling and supplier-ledger recovery. See the [readiness gates](../QA_REPORTS/purchase-management/14_FINAL_READINESS.md).
