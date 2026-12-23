# Gunam Mobile purchasing release candidate · 2026-12-23

**NO-GO for production.** This replaces the configuration in [review 15](15_PRODUCTION_ENABLEMENT.md). Its route and API inventory still applies. No live provider access, deployment or real transaction was performed.

## What changed

A commit identifier expires during every routine build and a single UID prevents legitimate role delegation. The new approval applies to one reviewed policy version and one independently verified target. Routine builds inherit approval until it is withdrawn. Keep branch protection, release review and deployment approval in place. Bump the policy constant and obtain renewed approval for any expansion of posting, financial or privacy scope. The switch cannot establish that a human completed these reviews.

| Boundary | Behavior |
|---|---|
| Purchasing | api/atlas.mjs uses server/atlas/handler.mjs and purchase-access.mjs. Missing approval, Preview, failed bindings, disabled accounts and stale settings fail closed. The local injected test option requires a simulated identity and no Vercel environment. Real local testing has a separate explicit approval below. |
| Permanent permissions | Firebase token verification checks revocation, verified email and active shop profile. Owner means admin. Employee grants permit drafts, IMEI entry, inspection and return requests only as granted. Server checks page, action, current version and protected fields. Supplier changes, confirmation, device pricing, evidence, payments, reversals, approval, dispatch and resolution stay Owner-only. Printing, history and cost grants remain independent. |
| Empty lists | New supplier, purchase, used phone, payment and return actions remain visible with permission. Generate and print remain disabled until their supplier, statement or voucher exists. |
| Warranty and leasing | Separate local-only testWarrantyPosting and testLeasePosting switches still guard warranty writes and lease create, pay and reverse. Their read paths and approval requirements are unchanged. |
| Other workflows | No equivalent temporary posting switch found in checkout, catalog, repairs, reload, finance or account management. Keep role, price, stock, credit, reversal, verification and audit rules. Local demo Atlas and Cloudinary token paths stay loopback-only. Demo restore, simulated online backup and development migration are separate from hosted Owner recovery. Reviewed source flags and scanned 166 existing QA Markdown reports for release restrictions. |

## Production settings after explicit approval

Leave POS_PURCHASE_RELEASE unset now. Use Production scope only. Keep all secrets out of VITE_ variables, build logs, tracked files and browser storage.

| Variable | Exact requirement |
|---|---|
| POS_PURCHASE_RELEASE | `purchasing-v1` only after approval of the whole workflow |
| POS_PURCHASE_TARGET | Join the exact HTTPS origin, Firebase project ID, Atlas SRV hostname and database name in that order with three literal pipe characters. No whitespace, path, trailing slash or credentials. |
| POS_PURCHASE_PRIVATE_KEY | Separately escrowed 32 random bytes as 64 hexadecimal characters. Existing encrypted evidence requires its original key. |
| POS_RECOVERY_KEY | Independent 32 random bytes as 64 hexadecimal characters. Archive recovery requires both keys. |
| POS_PURCHASE_APPROVED_SHA and POS_PURCHASE_OWNER_UID | Remove both during the approved transition. Nonempty legacy settings block posting. |
| VERCEL_ENV | Platform-provided production. Never override it. |
| POS_AUTH_MODE and VITE_POS_AUTH_MODE | Both firebase |
| POS_ALLOWED_ORIGIN | Exact approved canonical HTTPS origin |
| FIREBASE_PROJECT_ID and VITE_FIREBASE_PROJECT_ID | Same approved production Firebase project, outside acceptance |
| FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY | Matching Admin service account and private key. FIREBASE_AUTH_EMULATOR_HOST absent. |
| VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID | Existing matching public web app configuration |
| MONGODB_URI and MONGODB_DB | Approved mongodb+srv URI under .mongodb.net and explicit production database without a _test, _dev or _staging suffix |
| CLOUDINARY_CLOUD_NAME | Preserve the configured source cloud and existing protected image settings. The name is part of the recovery binding. |

Example target syntax only, using fictitious values

```text
https://shop.example.invalid|example-project|cluster.example.mongodb.net|example_shop
```

## Recovery and key custody

1. Before activation, escrow both keys separately with approved custodians. Record source project ID, database, cloud name, release, timestamp and external file checksum in the protected recovery inventory. Exercise retrieval on an isolated synthetic archive. Never put keys in the archive, source tree, CLI arguments or a support ticket. Loss of either key prevents recovery. A valid-looking wrong key can still be configured. Verify existing evidence and export before any key change.
2. Owner signs in and selects Backup & restore → Download backup. Supplier commands or purchasing records trigger the encrypted format. An active Owner check and audit write occur inside the same snapshot as the export. The server encrypts a compressed BSON-preserving set of 31 collections with AES-256-GCM. This includes auth profiles and audit, purchases, supplier returns, ledger, versioned private evidence, stock movements, settings, upload receipts and checkout command history. Firebase passwords, provider resources and private document originals are outside MongoDB.
3. The browser validates referenced images via the existing media workflow. The JSON contains an authenticated encrypted database archive and a separate **unencrypted mediaBackup**. Protect the whole file in encrypted storage. Verify the external checksum before use. The restore tool restores database references, not Cloudinary bytes. Independently verify the configured assets and historical logos. Never upload private seller evidence as shop media. The export fails closed above its 4 MiB response guard or 64 MiB internal data budget. Measure realistic shop volume and recovery time before release.
4. With secrets supplied through a protected operator process, set the **source** FIREBASE_PROJECT_ID, MONGODB_DB, CLOUDINARY_CLOUD_NAME and both keys. Run `node scripts/purchase-recovery.mjs /secure/archive.json` for offline authentication and ledger, identity and linkage checks. No MongoDB connection is opened by this mode.
5. After separate restore approval, set POS_RESTORE_URI to a dedicated restricted Atlas SRV credential, POS_RESTORE_DB to `gunam_pos_acceptance_restore_test` for acceptance and POS_RESTORE_TARGET to the exact restore hostname and database joined by a pipe. Run `node scripts/purchase-recovery.mjs /secure/archive.json --apply-isolated`. Only a different, empty database ending in _restore_test is eligible. Use synthetic data only in acceptance. Never put production records in the acceptance environment.
6. Collection and index creation precedes the restore transaction. Failure can leave empty collections. Inspect them and obtain cleanup approval before another run. The transaction rejects existing data and verifies each BSON document before commit. After commit compare totals, inventory, private read audit, voucher history and duplicate command replay. Quarantine recovered profiles until current Firebase identities, revocations and permissions have been reconciled. Production cutover requires separate operator review and authorization. Legacy demo JSON import cannot restore this format.

## Financial treatment for Owner decision

Proposed treatment follows current workflow behavior. No accounting sign-off or general-ledger integration is implied.

| Event | Proposed treatment and open decision |
|---|---|
| Confirm inward | Debit inventory for net acquisition and credit supplier payable. Drafts have no stock or payable. Allocate invoice discount by cumulative value in cents. Never add acquisition as an operating expense. |
| Serialized | Carry apportioned net device cost into sale COGS once. Hold used units until verified, inspected and priced. Keep historical sale snapshots unchanged. |
| Quantity stock | Current checkout retains catalog cost. Reconcile the difference from actual acquisition cost before close. Owner must approve catalog cost and variance treatment or specify an alternative before rollout. |
| Payment | Allocate each cash or transfer payment to one named purchase. Debit payable and credit cash or bank. Initial and later payments follow the same rule. Reject overpayment. Approve reference normalization and mandatory invoice policy. |
| Return and replacement | Approval withdraws eligible stock. Track goods in supplier custody separately. Inspected replacement preserves original cost and lineage without a second payable. Confirm custody account and any cost difference handling. |
| Credit | Reduce the outstanding liability only on confirmed credit. Carry excess separately as supplier credit. No automatic cross-purchase use. Approve carry-forward and settlement. |
| Refund | Track actual cash or bank received against previously paid funds. Do not also apply a payable credit. Confirm clearing treatment for partial refunds. |
| Reversal | Preserve original evidence with dated compensating entries and reason. Reject repeat or ineligible reversals. Agree closed-period controls. |
| Close and reporting | Opening plus acquisitions minus net paid minus applied credits plus adjustments equals closing payable. Reconcile each method against vouchers, reversals, refunds, drawer and bank records. Match inward and returns to inventory. Supplier ledger remains separate from sales revenue, operating expense and COGS. Approve statement classification, differences and sign-off before financial reliance. |

## Connected acceptance and release checklist

- [ ] Authorize **read-only preflight separately**. Verify provider IDs, access, temporary /32, no production grants and cleanup authority using [the isolation plan](../../docs/ACCEPTANCE_ENVIRONMENT.md). No login, export, initialization or write during preflight. Actual project availability, cluster hostname and UIDs are unverified.
- [ ] After provisioning approval only, use Firebase `gunam-pos-acceptance-20261215`, Email/Password, verified controlled Owner, Manager and Cashier identities and isolated Admin credentials. Use Atlas `gunam_pos_acceptance_test` and `gunam_pos_acceptance_restore_test`. App principal gets source database read/write only. Separate setup operator creates collections/indexes. Restore operator needs list, create, index, read and insert on the empty restore database only. No production access. Confirm cleanup principal and exact resource inventory before testing.
- [ ] After write approval, use a clean loopback profile at `http://127.0.0.1:5173`, VERCEL_ENV absent, POS_PURCHASE_RELEASE=`acceptance-v1`, source-only test credentials, distinct synthetic keys, matching origin and target. Use `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Test Firebase invalid, expired, revoked and disabled identities, role revocation during use, Owner reload, simultaneous confirmations, both IMEI slots, rollback, lost-response replay, bank and cash reconciliation, private reads, browser refresh and isolated recovery. Never inject QA tokens into production.
- [ ] Verify existing Atlas setup with the definitions in ensureCollections and purchaseIndexes. Required new collection coverage includes supplier_purchases, supplier_returns, supplier_ledger and supplier_identity. Verify purchase_supplier_date, supplier_ledger_date, ledger_purchase, returns_purchase, secondary_imei and existing unique primary imeiKey. Secondary IMEI index is nonunique. Cross-slot checks run in the transaction. No seed or history rewrite. Existing initialized databases need separately approved index preparation because db:init skips initialized workspaces.
- [ ] Inventory and remove only authorized test rows, uploaded public IDs, references, temporary grants and identities. Verify absence and retain sanitized evidence. Whole-database removal requires separate authorization. Confirm production remained untouched.
- [ ] Approve accounting, evidence custody, retention, deletion, original document storage, two-key recovery, commercial hosting, hardware and capacity. Verify printer margins, cutter, scanner and paper sizes. Obtain final Owner release approval before any production settings or deployment.
- [ ] Verify production alias and Git revision, Node 24 runtime, invalid-token rejection, Owner reload, role restrictions and readback. On the client desktop compare installed shortcut origin and hashed assets with the approved build. Close all windows and reopen online, verify language, scaling, print layouts and data after refresh. No service worker is shipped. Preserve site data.
- [ ] To suspend posting, route to an approved compatible read-only deployment, remove POS_PURCHASE_RELEASE on subsequent builds and restrict prior deployment URLs. Preserve both keys, audit, ledger and stock. Verify read-only status and denied posting in isolation. Never roll back by erasing financial rows.

## Evidence

[Headed Chromium](test-results/release-candidate-browser.json) · [Disposable MongoDB 7.0.29](test-results/purchase-local-mongo.json). Node 24.19.0 passed 261 Vitest cases in 22 files, forced TypeScript, the standard production build and synthetic Firebase build. Vite reported a large main chunk. Headed Chromium 149 passed eight purchasing and three currency/document cases with simulated Firebase and memory storage. The local replica set used real transactions and a synthetic Owner. Neither run verifies hosted Firebase, Atlas, actual seller documents, device hardware or production PWA behavior.

## Files changed in this remediation

- `.env.example`
- `QA_REPORTS/purchase-management/15_PRODUCTION_ENABLEMENT.md`
- `QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md`
- `QA_REPORTS/purchase-management/test-results/purchase-local-mongo.json`
- `QA_REPORTS/purchase-management/test-results/release-candidate-browser.json`
- `docs/BACKUP_RESTORE.md`
- `docs/CHANGELOG.md`
- `docs/DEPLOYMENT.md`
- `docs/FEATURE_REVIEW.md`
- `docs/PROGRESS.md`
- `docs/RBAC.md`
- `docs/SECURITY.md`
- `docs/TASKS.md`
- `docs/TESTING.md`
- `qa/counter-acceptance.mjs`
- `qa/counter-fixture.mjs`
- `qa/purchase-local-mongo.mjs`
- `scripts/purchase-recovery.mjs`
- `server/atlas/handler.mjs`
- `server/atlas/purchase-access.mjs`
- `server/atlas/purchase-access.test.mjs`
- `server/atlas/purchases.mjs`
- `server/atlas/purchases.test.mjs`
- `server/atlas/recovery.mjs`
- `server/atlas/repository.mjs`
- `src/locales/en.json`
- `src/locales/ta.json`
- `src/pages/Backup.tsx`
- `src/pages/Purchasing.tsx`
- `src/repositories/atlasRepository.ts`
- `src/repositories/databaseRepository.ts`
- `vite.config.ts`
