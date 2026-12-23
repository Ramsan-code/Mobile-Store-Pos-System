# Gunam Mobile purchasing release review · 2026-12-23

**Historical review.** The [current runbook](16_RELEASE_RUNBOOK.md) supersedes the SHA, single-Owner and backup instructions below.

**NO-GO for daily production posting.** No provider settings, credentials, deployment, seed or live records were changed. The local candidate is disabled by default. This review does not authorize release.

## Restriction and scope

The original server/atlas/handler.mjs condition was `local && testPurchasePosting && env.VERCEL_ENV !== 'production'`. The test harness supplied both options. Neither api/atlas.mjs nor any Vercel variable enabled them. The flag protected unapproved financial policy, private evidence and incomplete recovery as recorded in [the original decision](14_FINAL_READINESS.md). src/pages/Purchasing.tsx rendered the list response's writable value. src/repositories/atlasRepository.ts mapped the server's HTTP 403 purchase_posting_disabled error. Both now explain read-only access in English and Tamil.

All actions use **POST /api/atlas** with **X-Atlas-Action** equal to `purchase:v1:` plus the suffix below. Server enforcement remains in server/atlas/purchases.mjs. A keyed supplier or payments command writes, while an unkeyed query reads.

| Route and controls affected | Gated suffixes | Reads still subject to permissions |
|---|---|---|
| /suppliers · New supplier, Save supplier, Edit, Archive | supplier, archive-supplier | suppliers, supplier, supplier-options |
| /purchases · New purchase, Register used phone, add lines and IMEIs, save/edit draft, confirm inward, reverse, verify ownership, view evidence, inspect and update device pricing | draft, confirm, reverse, ownership, identity, inspect, price-device | list, detail, catalogue, phone-models, supplier-options, purchase voucher from detail |
| /supplier-payments · Record supplier payment, save and reverse | payments, reverse-payment | payments, payment-purchases, supplier-options, voucher including reprints |
| /supplier-returns · New supplier return, save/edit draft, submit, approve, dispatch and resolve | draft-return, submit-return, request-return (direct API), approve-return, dispatch, resolve | returns, return-purchases, return-items, supplier-options |
| /supplier-statements · Generate and print | None | statement, supplier-options |

Inventory's Register used phone link targets /purchases?register=used. Finance links to supplier statements. Navigation, product creation and normal inventory adjustments are separate. Private identity retrieval records an audit event, so the write gate covers it. Statement print visibility is a client grant. The statement API checks page access and cannot prevent copying data already displayed.

## Production configuration after approval only

Use the Vercel **Production** scope only. Leave the following unset now. Approve the entire listed command set together or keep posting disabled. The first release deliberately restricts writes to one approved Owner. It grants no new employee permissions.

| Server-only variable | Required value |
|---|---|
| POS_PURCHASE_APPROVED_SHA | Exact 40-character lowercase Git SHA of the reviewed release, matching VERCEL_GIT_COMMIT_SHA. This is the enable switch. |
| POS_PURCHASE_OWNER_UID | Exact verified Firebase UID of the approved active shop admin, never an email or QA identity |
| POS_PURCHASE_TARGET | Literal `<HTTPS origin>\|<Firebase project ID>\|<Atlas SRV hostname>\|<database name>` with three pipe separators, no spaces, credentials, path or trailing slash. Verify independently against approved production resources. |
| POS_PURCHASE_PRIVATE_KEY | Sensitive, separately backed-up random 32-byte key encoded as 64 hexadecimal characters. Preserve the original key for existing ciphertext. Never use a fixture key or VITE_ prefix. |

Verify POS_AUTH_MODE and VITE_POS_AUTH_MODE both equal firebase, POS_ALLOWED_ORIGIN is the exact canonical HTTPS origin, FIREBASE_PROJECT_ID matches VITE_FIREBASE_PROJECT_ID, and FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY belong to that project. Keep the existing matching VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID and VITE_FIREBASE_APP_ID. FIREBASE_AUTH_EMULATOR_HOST must be absent. Verify MONGODB_URI uses the approved mongodb+srv Atlas cluster under .mongodb.net and MONGODB_DB is explicit. Do not substitute development values. No actual production identifiers have been verified here.

Verify [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables) expose VERCEL_ENV=production and the Git SHA at runtime. Never manually spoof them. server/atlas/purchase-access.mjs rejects missing bindings, Preview, injected identities and production QA switches. The local harness requires an injected identity, explicit local test option and no VERCEL_ENV. The real handler uses Firebase token revocation and email verification, active shop profile lookup, origin and grant checks. Owner mutations recheck and lock the active admin profile inside the transaction. The SHA binding requires renewed approval on each new commit.

After separate authorization, deploy the exact approved build and verify the alias, Owner reload, readback and denied roles. [Environment changes apply to new deployments](https://vercel.com/docs/environment-variables). To suspend posting, route traffic to a verified compatible read-only build, remove POS_PURCHASE_APPROVED_SHA for future deployments and restrict access to prior enabled deployments. Check denied writes in isolation. Preserve ledger, audit data and encryption key. Never undo business entries by deleting records.

## Evidence and outstanding gates

- Node 24.19.0 passed 256 tests in 22 files, forced TypeScript build, npm run build and a separate synthetic Firebase build. Vite warned about bundle size. The production JS scan found none of the tested fixture token, API key or supplier strings.
- Synthetic handlers verified supplier create/edit/archive, normalized phone conflicts, competing revisions, mixed and used intake, dual IMEI and serial checks, stock holds and release, repeated commands, duplicate invoice rejection, failed-ledger rollback, payments, reversals, returns and paginated statements. Invoice deduplication requires a supplied reference. Payment references are trimmed and compared exactly per supplier and method. Decide mandatory reference and case rules before launch.
- The in-memory adapter serializes transactions. The real repository requests primary snapshot transactions with majority writes and revision checks. No real replica-set retry, contention, index, durability or restore claim follows from these tests. Firebase tests use simulated identities. The positive production configuration test exercises the policy function only.
- [All eight headed Chromium cases](test-results/production-review-local.json) passed on loopback with the built UI. LKR 100,750 less 2,000 at receipt, 5,000 later and 250 credit left 93,500. New phones increased available stock, a used phone waited for verification and inspection, and accessory stock fell from 11 to 10 on return approval. Voucher reprints left three ledger entries. A4, 58 mm and 80 mm voucher PDFs and English and Tamil A4 statements were rendered. No physical scanner or printer was tested.
- Payable equals acquisitions less net payments and applied credit plus adjustments. Refunds track cash separately and excess credit stays unapplied. Confirm one-purchase allocations, cross-invoice credit, refunds, reversals, account classification, reconciliation with cash/bank and period close. Serialized checkout uses actual acquisition cost. Quantity checkout retains catalogue cost. Supplier entries alone do not establish complete financial reporting. Approve voucher wording including any amount-in-words requirement.
- Approve seller evidence collection, notice, masked NIC handling, private reference storage, retained versions, access, deletion and key recovery. Original documents have no approved storage workflow. Verify scoped Atlas access. Portable export rejects purchasing workspaces. Demonstrate isolated full recovery including supplier records, purchases, returns, ledger, encrypted identities, keys, stock, audit and idempotency history.
- Obtain separate Owner authorization for isolated connected testing with exact cleanup. Verify real Firebase roles and revocation, Atlas transactions, rollback, duplicate races, readback after reload, balances and hardware before final release approval. No production acceptance writes or automatic deployment.
