# MongoDB Atlas and Cloudinary audit

## Phase 08 connected QA · 2026-12-16

The Phase 08 offline preflight found target mismatches and made no provider requests. Its hosted matrix carries forward the historical three PASS and 15 BLOCKED without changing their evidence level.

[Phase 08 progress and evidence](../QA_REPORTS/connected-acceptance/00_PROGRESS.md)

## Production cloud verification on 2026-12-15

The developer confirmed initial Owner sign-in following the repair to `7685873`. The previous verification independently resolved `cee70fd`. The earlier acceptance follow-up resolved the live alias to Ready Production deployment `dpl_CVr9MoaiXdxZ7qyhvaQ1wMw1uTuL` from `main` at `d01e4f0`. The Git diff from `cee70fd` contains documentation only. Both functions use `nodejs24.x`. [Live POS](https://mobilestorepossystem.vercel.app/) · [Earlier deployment](https://mobilestorepossystem-oc6amhvvf-hello-93307407.vercel.app)

**Production acceptance remains incomplete.** PASS means the stated workflow met its expected result at the evidence level shown. FAIL means a check ran and missed its expected result. BLOCKED identifies a required prerequisite that prevented the check. NOT TESTED identifies a scenario without a result in this run. The 18 rows below contain three PASS and 15 BLOCKED.

| Required workflow | Status | Evidence and remaining check |
|---|---|---|
| 1. Owner session after dashboard refresh | BLOCKED | Initial login is developer-confirmed. The browser host was unavailable. Verify fresh login, dashboard refresh, session persistence, logout and subsequent login in the live browser. |
| 2. Authorized Atlas workspace access | BLOCKED | The earlier `cee70fd` sample included six Atlas 200 responses with no action or role in the captured metadata. The locally configured development database previously returned the schema v4 shop root. Verify the live Owner session UID matches the trusted Firebase identity, the server returns an active Owner profile (`admin`), and the authenticated workspace loads. |
| 3. Shop logo upload | BLOCKED | Production file control, save and Cloudinary readback require browser access and verified isolation and cleanup. |
| 4. Shop background upload | BLOCKED | Same prerequisites. Verify the chosen background after a fresh authorized read. |
| 5. Product image upload | BLOCKED | Same prerequisites. Verify the product image on the saved disposable SKU. |
| 6. Invoice logo upload | BLOCKED | Same prerequisites. Verify the logo on an isolated new invoice and preserve historical invoice snapshots. |
| 7. Cloudinary image storage | BLOCKED | A live authenticated resource read passed with local provider settings. Production upload, exact destination and valid delivery URL remain unverified for all four controls. |
| 8. Atlas image references | BLOCKED | Production receipt, record reference and revision readback remain pending. |
| 9. Shop name, phone, email and address | BLOCKED | Exercise name, all phone fields, email and address with an isolated settings root and approved restoration. |
| 10. Products and categories | BLOCKED | Verify create, edit, price changes and archive on approved fixtures, including category reassignment before archive. |
| 11. Image replacement | BLOCKED | Verify the old and new references, refresh persistence and cleanup. Automated retry coverage uses fixtures. |
| 12. Cross-device consistency | BLOCKED | Verify cloud readback on an independent browser profile or device with no cached image blobs after an approved write. |
| 13. IndexedDB | BLOCKED | Verify staged image bytes survive reload and can be served locally during a supported offline flow. |
| 14. Offline and online status | BLOCKED | Verify pending state, failed transfer, reconnect, retry and duplicate prevention. Authenticated checkout pauses offline. Mocked retry evidence is available. |
| 15. Employee access and permissions | BLOCKED | Automated tests cover trusted profile roles and mock account lifecycle. Exercise disposable employee accounts and compare Owner, Manager and Cashier access in production. |
| 16. Unauthorized API rejection | PASS | Live HTTP on `d01e4f0`. Missing and invalid bearer returned 401 `unauthorized` on both APIs. Wrong-origin Atlas POST returned 403 `origin`. Vercel invocation telemetry confirmed all five statuses. |
| 17. Vercel runtime logs | PASS | The two previous `cee70fd` Atlas warnings were recovered and identified as Google Auth's `fromJSON` deprecation. The active deployment's sampled window returned zero runtime entries and five guarded invocations without runtime error codes. This sample did not include an authenticated request. |
| 18. Automated tests and production build | PASS | All 50 tests in seven files passed on Node 24.19.0. TypeScript and Vite built successfully. The production dependency audit reported zero vulnerabilities. Vite warned about the 658 kB main chunk. The subsequent local backup patch passed 73 automated tests and a separate build. |

The final follow-up also passed live read-only checks with the local project environment. Atlas initial ping took 1,056 ms and pooled ping took 74 ms. Cloudinary authenticated resource access took 1,689 ms. These use local provider bindings. The 2026-12-08 Contributor readback remains the application-folder grant evidence. The diagnostic-folder cleanup lookup again returned unverified. No new production asset, delivery, receipt or Atlas record persistence was established.

### Additional handover acceptance checks

| Area | Status | Evidence and acceptance check |
|---|---|---|
| Invoice footer, brand colors, language, font and icon sizes | BLOCKED | The browser was unavailable. Verify footer and brand save against isolated settings. Verify English and Tamil and each size on a disposable browser profile, including persistence after reload. |
| Sales, billing, barcode and stock | BLOCKED | Automated fixtures check authoritative totals, historical snapshots and stock validation. On an isolated workspace, scan a known SKU, submit one simulated sale, compare invoice, payment and stock movement, and retry the same checkout to confirm it is recorded once. |
| Customer credit | BLOCKED | Automated checks cover credit arithmetic and protections. Verify partial payment, receivable and repayment in isolation, including rejection above the credit limit. |
| Income, expenses and profit | BLOCKED | Profit calculation passed with automated fixtures. Compare approved isolated income and expense entries and the reported expected margin in the browser. |
| Invoice printing | NOT TESTED | Verify print preview, contact details, logo and footer with an isolated receipt. Physical printer output is a separate check. |
| Repairs, simulated reloads and employee salaries | BLOCKED | Verify repair payment and margin, simulated reload records, and salary versus advance treatment in isolation. |
| Daily and monthly reports | BLOCKED | Compare isolated records with daily and monthly totals across an Asia/Colombo date boundary. |
| Backup with synced media and an empty local image cache | BLOCKED | The original local failure is fixed and the simulated-provider regression now passes. A fresh authorized browser still needs to verify recovery and delivery on an approved deployment. |
| Authorized JSON backup and restore | BLOCKED | A bundled seed migration dry run passed offline validation. A mock browser-storage restore remapped the image ID, retained Cloudinary metadata and rolled back staged blobs after invalid media. Production export requires an authenticated Owner and records a backup audit event. The hosted connected interface has no restore action. Rehearse restore into an approved empty development target, including media and recovery checks, before acceptance. |
| Error recovery and duplicate prevention | BLOCKED | The automated suite covers a failed save after a provider receipt and the retry path. Production offline/reconnect, same-image repeat handling and checkout confirmation after a lost response remain pending. |

The 18-workflow production count remains **3 PASS, 15 BLOCKED**. The `d040072` local acceptance branch passed 73 automated tests and the build. Vercel metadata independently showed Ready Production at the same SHA, deployment `dpl_B2HK2Mo5hHsX3fDq6qtJk7aKFzdb`. The three previous PASS entries retain their stated evidence levels. This follow-up checked provider metadata only and did not repeat live API guard tests, use production credentials for acceptance, deploy code or perform acceptance writes. The protected acceptance deployment, cross-environment checks and exact cleanup grants remain blocked. [Acceptance environment](ACCEPTANCE_ENVIRONMENT.md)

The localhost-first follow-up added nine demo workflow tests and reran all 82 tests. Loopback served dashboard, POS and backup routes without provider settings. Demo cash/credit checkout, IMEI, settings, catalog, expense, reload and JSON backup/restore tests passed. No connected browser, manual Cloudinary upload, Atlas persistence or restore test ran. The production count remains **3 PASS, 15 BLOCKED**. [Localhost evidence and client checklist](TESTING.md#localhost-first-testing)

The final single-shop follow-up passed 91 automated tests and a clean production build. The four local image controls and invoice logo replacement were exercised with simulated media storage. No real Cloudinary upload, Atlas reference save, authenticated device test or restore was run. The 18-workflow production count remains unchanged. [Feature review](FEATURE_REVIEW.md)

Practical QA added a synthetic demo import, keyboard barcode verification, and bilingual 58 mm and 80 mm local PDF evidence. None of those checks used live providers. The production matrix still contains three PASS and 15 BLOCKED. [Local, simulated and production evidence](TESTING.md#practical-qa-fixtures-and-hardware--2026-12-15)

### Production acceptance prerequisites

The authenticated deployment uses a single shop workspace and writes shop settings to the shared root. The POS archives catalog records and retains Cloudinary assets. Normal image upload also stores an Atlas upload receipt and an audit event, which can exist even if the later workspace save fails. A rollback that only restores form values or archives test products does not remove those artifacts.

The owner confirmed that no isolated workspace is approved and directed that production acceptance write tests must not run. The [isolated acceptance deployment proposal](ACCEPTANCE_ENVIRONMENT.md) specifies separate resources and approval gates. For an isolated write run, prove authorized cleanup for the exact Cloudinary public IDs, Atlas test records, receipts and references. Agree on how to retain audit events under the applicable policy. Confirm use of approved test-only identities and maintain a scoped settings restoration plan. The browser host and Owner session must be available for the interactive checks. Capture sanitized HTTP status and revision, the Cloudinary resource and delivery checks, Atlas readback, and cleanup verification. Use unique disposable images so a content-derived public ID cannot collide with a legitimate asset. No live write, provider permission change or customer or financial record change was made during this verification.

Audit date: 2026-12-08, Asia/Colombo. Live cloud timings are individual measurements from the development host. Browser fixture tests used an isolated profile. Hosted verification used the previously supplied Vercel URL.

<table>
<thead><tr><th>Test</th><th>Expected result</th><th>Actual result</th><th>Status</th><th>Response time</th></tr></thead>
<tbody>
<tr><td>Atlas initial connection and ping</td><td>Resolve, connect, authenticate and ping</td><td>Development environment connected</td><td>PASS</td><td>1,674 ms</td></tr>
<tr><td>Atlas pooled ping</td><td>Reuse the same MongoClient</td><td>Same client returned and ping succeeded</td><td>PASS</td><td>254 ms</td></tr>
<tr><td>Atlas temporary create</td><td>Insert one isolated record</td><td>Insert acknowledged</td><td>PASS</td><td>428 ms</td></tr>
<tr><td>Atlas temporary read</td><td>Read expected values</td><td>Values verified</td><td>PASS</td><td>323 ms</td></tr>
<tr><td>Atlas update and readback</td><td>Persist updated values</td><td>Updated name and price verified</td><td>PASS</td><td>160 ms</td></tr>
<tr><td>Atlas cleanup</td><td>Delete only the temporary record and verify absence</td><td>Zero matching records remained. Integration collection retained.</td><td>PASS</td><td>597 ms</td></tr>
<tr><td>Cloudinary account authentication</td><td>Read the authenticated resource endpoint</td><td>HTTP 401, reproduced after code changes</td><td>FAIL</td><td>1,731 ms on retest</td></tr>
<tr><td>Local Cloudinary authorization with configured credentials</td><td>Enable sync only after provider authentication</td><td>Provider rejection surfaced as HTTP 502. Session stayed closed.</td><td>PASS</td><td>1,559 ms</td></tr>
<tr><td>Unauthorized local API calls</td><td>Reject before provider access</td><td>Both returned HTTP 401</td><td>PASS</td><td>Atlas 11 ms, Cloudinary 6 ms</td></tr>
<tr><td>Live Cloudinary upload, retrieval, replacement, deletion and browser delivery</td><td>Verify a disposable image lifecycle</td><td>Authentication blocked the lifecycle. No Cloudinary test assets were created.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Live combined Atlas and Cloudinary lifecycle</td><td>Read and replace live image references</td><td>No Cloudinary asset was available to link.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Cloudinary retry and image record recovery</td><td>Keep the image usable offline and recover after provider or record save failure</td><td>Chrome with a mocked provider verified offline queue, rejection, retry, an injected failed local record write, linking the retained receipt and JSON backup restore.</td><td>PASS</td><td>—</td></tr>
<tr><td>Production-build POS fixture regression</td><td>Preserve checkout and existing admin workflows</td><td>Chrome verified fixture catalogue, business profile, image management, employees, roles, cash receipt PDF, backup, restart and bilingual mobile layout.</td><td>PASS</td><td>—</td></tr>
<tr><td>Build and automated tests</td><td>Build successfully and pass the test suite</td><td>Build succeeded with a 622 kB JS chunk advisory. 17 tests passed.</td><td>PASS</td><td>—</td></tr>
<tr><td>Hosted Vercel reachability</td><td>Inspect app and protected functions at the known URL</td><td>Homepage, /pos and both API URLs returned HTTP 404. GitHub main was b52316b. Active deployed SHA and Vercel environment are unverified.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Live POS business records, another authorized device and hosted authorization</td><td>Verify with approved staging records and production identity</td><td>Only isolated Atlas records and local browser fixtures were used.</td><td>NOT TESTED</td><td>—</td></tr>
</tbody>
</table>

## Findings and fixes

- The cloud sync login previously accepted the local token without checking provider credentials. The server now checks the Cloudinary account first and returns a sanitized error when authentication fails.
- A successful upload followed by a failed record save could lose the delivery reference from the retry state. The browser now retains the receipt and reuses it on retry. If a record loses its association, Settings shows a warning while the receipt is retained. Actual assets are retained for historical references.
- Tests cover unauthorized requests, unsupported image signatures, file size, folder checks, provider rejection, immutable asset IDs and protected deletion. Invalid Atlas credentials and a live network timeout were not provoked against the configured services.
- A scan of all eight locally reachable Git commits and the production JS/CSS found no matches for the five configured credential values tested. No credential env files are tracked. The scan does not establish the contents of private or deleted refs, provider logs, or earlier secret values. Rotate any credentials previously shared outside the protected environment.

## Persistence and rollout

In the protected Atlas workspace, shop and invoice settings, catalogue, media metadata, inventory, customers, sales, credits and payments, finance, repairs, simulated reload records, and employees and salaries use the MongoDB snapshot. Browser demo records use LocalStorage. Per-device language, font and icon preferences use separate browser storage. Image bytes stay in IndexedDB and approved copies can sync to Cloudinary. Atlas checkout is paused offline. Returns and hosted staff permissions remain unimplemented.

Replace the rejected Cloudinary credentials in the ignored server environment and rerun the read-only health check and combined test. Follow [Deployment](DEPLOYMENT.md) to identify the active Vercel URL and SHA. Keep hosted cloud writes disabled until trusted server authentication and staging verification are complete.

## Final verification on 2026-12-08

The initial run was blocked before contacting Cloudinary. The configured cloud name had internal whitespace. No development env override or process-level override supplied another Cloudinary value. The current key and secret returned HTTP 200 against the previously configured product environment, so only the cloud name was corrected in the ignored `.env`. Atlas credentials were untouched.

| Check | Status | Result |
| --- | --- | --- |
| Atlas live CRUD | PASS | Initial connection 1,340 ms, pooled ping 68 ms. Create 83 ms, read 78 ms, update and readback 150 ms, cleanup and verified absence 144 ms. |
| Cloudinary authentication | PASS | Read-only authenticated request succeeded in 3,019 ms. The combined test authenticated independently in 1,778 ms. |
| Cloudinary signed upload | FAIL | Provider returned HTTP 403 in 1,604 ms. A minimal signed request also returned 403, ruling out the extra diagnostic upload parameters as the sole cause. The exact console permission or policy still needs owner verification. |
| Live retrieval, rendering, replacement and combined data flow | BLOCKED | The provider rejected image creation before an image could be linked. The integration command exited nonzero. No production records were updated. |
| Cleanup | PASS | Cloudinary Admin API confirmed the attempted test IDs were absent. The independent Atlas CRUD test confirmed its temporary record was absent. |
| Production Vercel routing | PASS | The [active site](https://mobilestorepossystem.vercel.app/) and `/pos` returned HTTP 200. Unauthenticated POSTs to both cloud APIs returned HTTP 403 with the disabled response. |
| Previous Vercel address | FAIL | All tested paths returned Vercel's `DEPLOYMENT_NOT_FOUND`. The previous hostname no longer resolves to a deployment. |
| Deployed source | PASS | GitHub and local `main` matched at `1c6642cdff7dfebe49ff225aefe3221725ea54df`. That commit had a successful Vercel deployment status for `mobile_store_pos_system` and its HTML, JS and CSS matched the production URL byte-for-byte before this follow-up's local edits. |
| Vercel environment values and server-to-provider access | BLOCKED | Vercel account API returned HTTP 403 for the available session. Environment variable names and scopes, and provider connections from Vercel, could not be verified. Cloud access remains disabled in the deployed application. |
| Security scan | PASS | No matches for five effective credential values across nine reachable commits or the built JS/CSS. No credential environment files were tracked. Hosted credential variable names were absent in the sampled assets. |
| Build, automated tests and local Chrome regression | PASS | Production build succeeded. Eighteen tests passed. Chrome verified the POS demo regression and, with a mocked Cloudinary provider, the denied-upload message and recovery after an injected image metadata save failure. Live CDN restart behavior remains blocked by the upload restriction. |

The application now exposes a sanitized signed-upload permission message. The CLI identifies a malformed cloud slug or missing key by variable name and categorizes upload failures without printing the provider response. The Cloudinary entries are restored in `.env.example`. These follow-up changes remain local.

Next, review the development key's Upload API permissions and applicable product-environment upload rules in Cloudinary. Then rerun `npm run test:integration`. Keep public write routes disabled while server-side authorization is unavailable. [Cloudinary API key permissions](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials)

## Rotated credentials retest on 2026-12-08

| Check | Status | Actual result |
| --- | --- | --- |
| Cloudinary authentication | PASS | Authenticated live Admin API request completed in 2,260 ms. |
| Cloudinary signed upload | FAIL | HTTP 403 in 1,616 ms. The minimal signed probe also returned 403. A diagnostic retest confirmed that Cloudinary denied asset **create** permission in 2,219 ms. |
| Live image retrieval, replacement and deletion of an uploaded image | BLOCKED | The signed request was rejected before Cloudinary created an image. |
| Cloudinary test cleanup | PASS | Admin API confirmed that the attempted disposable IDs were absent, including the minimal probe. The integration retest verified absence in 2,294 ms. |
| Combined Atlas and Cloudinary lifecycle | BLOCKED | Both services authenticated. Cloudinary denied the upload before the combined run inserted a MongoDB test record. |
| Independent live Atlas CRUD | PASS | Initial connection 931 ms, pooled ping 70 ms, create 81 ms, read 71 ms, update and readback 147 ms, delete and confirmed absence 148 ms. |
| Secret exposure and endpoint regression | PASS | None of the five effective credential values tested matched built JS/CSS or nine locally reachable commits. No credential env files are tracked. Tests confirmed unauthorized request rejection and fail-closed deployed entry points. |
| Production build and automated tests | PASS | TypeScript/Vite build succeeded with a 622 kB minified JS chunk advisory. All 18 tests passed. |
| Isolated Chrome regressions | PASS | The demo and protected Atlas workspace passed checkout and receipt regressions. Chrome also verified offline handling, authorization, mocked image retry and recovery after a record-save failure, image-inclusive backup and restore, browser restart, and mobile layout. |

Cloudinary authentication and asset creation are separate permissions. An authorized Cloudinary administrator must grant the development key Create access to the intended folders, or provide a development key scoped to those folders with Create access. The test also needs read and cleanup authority for its isolated prefix. No environment files or business records were edited during the retest. [Cloudinary permissions documentation](https://cloudinary.com/documentation/permissions_custom_policies)

## Folder authorization follow-up

- **PASS** — The configured key authenticated to Cloudinary, and the configuration endpoint confirmed dynamic folder mode.
- **PASS** — The signed request uses `asset_folder` and an explicit `public_id` with overwrites disabled. It supplies no legacy `folder` or named preset. The preset endpoint returned 200 and listed one entry. Default preset behavior was not verified.
- **FAIL** — The last live upload explicitly reported missing asset `create` permission with HTTP 403. Read-only authentication does not prove asset-level Create or Read in a particular folder.
- **BLOCKED** — The configured key's root folder listing returned 200, but the POS root and branding folder queries returned 404. Per-folder role assignment and effective asset Read, Update and Delete remain unverified. See the [administrator procedure](CLOUDINARY.md#upload-permission-audit).
- **PASS** — The active Vercel homepage and `/pos` returned 200. Both cloud API POSTs returned 403 with the disabled response.
- **BLOCKED** — The available Vercel account session returned 403. Hosted environment values and deployment metadata were not independently confirmed in this follow-up.
- **NOT TESTED** — No permission change was reported during this follow-up. The requested post-change write tests and build were not run. IndexedDB and existing records were untouched.

## Folder administrator script verification

- **PASS** — Live read-only audit authenticated with the application key. It saw two root folders, `gunam-mobile` and `projects`, and could not see `kunam-mobiles`. The intended folder external IDs and assignments are unverified. Absence from the visible list does not establish nonexistence.
- **PASS** — Mock API tests verified that default mode sends no write requests, applying requires a distinct administrator key, parents are created first, any diagnostic Manager grant is confined to the test folder, and a second run skips verified grants. The mocked response uses Cloudinary's documented `shared_with` schema. The production build and 20 automated tests passed.
- **BLOCKED** — Live administrator discovery and assignment require protected administrator credentials and developer approval. Cloudinary's last signed upload denied the asset Create action. The combined lifecycle and post-assignment retest remain pending.
- **PASS** — The hosted homepage and direct POS route returned 200. Unauthorized Cloudinary and Atlas POSTs returned disabled 403 responses. The available Vercel account session returned 403, which blocks hosted environment inspection. Trusted production authentication is still required for authorized hosted uploads.

The baseline `npm run test:cloud` also passed. Cloudinary authentication took 1,844 ms, the initial Atlas connection and ping took 957 ms, and a reused connection ping took 67 ms. This was a read-only baseline before folder grants.

## Existing folder path audit

The read-only Cloudinary Admin API returned the following canonical paths and external IDs. The API returned lowercase names and paths for the invoice and diagnostic folders. Each role listing returned HTTP 200 with no matching application-key assignment. This does not rule out higher-level permissions. Administrator credentials were not configured in the documented location, so an administrator-authenticated preview remains pending.

- `gunam-mobile/branding/logos` — `d12b3d7583094cf2fecbc7dab3fa19fa4c`
- `gunam-mobile/branding/backgrounds` — `d12b3dae430969a806ec39e30755aaf238`
- `gunam-mobile/products` — `d12b3df1bc8974d6a673b9660f45fd52b6`
- `gunam-mobile/invoices` — `d12b3e2fb6094a5e8dadd24f45d3dbbf27`
- `gunam-mobile/integration-tests` — `d12b3e55d689130dff794243c2c28fc2a4`

**PASS:** Provider health, 23 automated tests and production build. **Pending:** Administrator approval and a live signed lifecycle with the corrected targets. A signed upload against the old path was denied. The read-only results do not establish whether folder correction alone restores Create permission.

## Final upload safety check on 2026-12-08

- **PASS — Read-only folder preview.** The application key resolved all five approved external IDs and no matching application-key assignment appeared in the returned folder role listings. Effective inherited access remains unverified. The preview proposed Contributor on the four application folders. No role changes were made.
- **PASS — Live health.** Cloudinary authenticated in 2,089 ms. The initial Atlas connection and ping took 1,344 ms, and the pooled ping took 70 ms.
- **BLOCKED — Signed upload with the corrected path, retrieval, replacement, deletion and Atlas image linkage.** The protected local administrator and diagnostic files were absent. The integration command returned a nonzero exit before writing any images or records because no separate cleanup credential was available. Consequently, there is no new signed-upload response. The previous HTTP 403 for missing asset Create applied to the old path.
- **NOT TESTED — Asset deletion and MongoDB image metadata persistence.** No test image or database record was created in this run, so cleanup was unnecessary.
- **PASS — Local verification.** The production build and all 23 automated tests passed. Chrome rendered the POS catalog from the local production preview and from the existing Vercel deployment.
- **PASS — Hosted API protection.** Both unauthorized cloud POST requests returned HTTP 403 with `disabled`. No hosted settings, folders, permissions, credentials, client images or business records were changed.

Providing an already-authorized cleanup key enables a controlled application-key upload probe against the corrected test path before deciding on grants. Passing the existing integration command with the separate diagnostic key verifies that key's lifecycle. It does not by itself confirm application-key Create authority.

## Protected credential preview on 2026-12-08

Both credential files existed with mode 600. Local validation found placeholder keys and secrets, and neither file's cloud name matched the application environment. The administrator preview stopped before contacting Cloudinary with either file. The fallback read-only application preview resolved all five existing folder IDs again and found no matching application-key folder assignment. Inherited permissions and diagnostic cleanup authority remain unverified.

Proposed grants, subject to a valid administrator preview and approval, are Contributor on the four POS image folders and Manager for a distinct diagnostic key on `gunam-mobile/integration-tests` only if it lacks cleanup authority. No grants or assets were changed. The live lifecycle test was not run.

Cloudinary authentication passed in 1,868 ms. Atlas initial and pooled pings passed in 1,096 ms and 83 ms. All 23 automated tests and the production build passed.

## Single-file configuration check

The existing application credentials authenticated to Cloudinary in 1,761 ms. Atlas initial and reused pings took 977 ms and 69 ms. The read-only diagnostic-folder preflight could not verify an explicit Manager grant for the current key, so no integration write test was run. The last live signed-upload error remains Cloudinary HTTP 403 for missing asset Create permission.

The production build and 24 automated tests passed. Vercel returned HTTP 200 for `/pos` and HTTP 403 with the disabled response for both unauthorized cloud API requests. The environment, folders, and business records were left untouched.

## Post-apply application-key readback

The developer reported running the administrator apply command. An initial read-only role lookup timed out. The proxy retry succeeded. A separate direct check of Cloudinary's `shared_with` response returned HTTP 200 with zero visible entries on all four image folders and the disposable test folder for the key loaded from the POS environment. The four Contributor assignments therefore could not be independently confirmed with this key. Compare the administrator's `Verified:` output and selected application key using an administrator-authorized readback.

No scoped cleanup grant was visible, so no signed upload, MongoDB link, or deletion was attempted. The production build and all 24 tests passed. No credentials or business data were changed by verification.

## Assignment readback investigation

The effective Cloudinary cloud name, application key and secret match the project `.env`. No corresponding shell override or development-specific environment file was present. The script now prints matching non-secret fingerprints to compare the application key and assignment target across runs.

The request matches Cloudinary’s documented POST contract. It sends `principal.type=apiKey`, the target key as `principal.id`, `operation=add`, and the folder role ID. The documented success response has `success: true`. A GET on the same folder endpoint returns `shared_with` entries with direct or inherited roles.

The previous administrator POST response and the earlier terminal’s environment are unavailable. Current application-key folder readback does not establish what the prior administrator wrote or what rights that administrator had. No assignment was repeated. No live uploads were attempted.

The script now prevents writes when effective Cloudinary values differ from `.env`, reports inherited grants, skips redundant Contributor grants for Contributor-equivalent folder roles, and verifies both the POST success flag and role readback. It prints sanitized status only. The next action is an administrator-authenticated read-only preview and comparison with any saved prior `Verified:` output.

## Post-grant verification on 2026-12-08

- **PASS** Cloudinary authentication and folder readback. The project key matched the authorization target with no shell overrides. Readback returned HTTP 200 and showed direct Contributor grants on `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products`, and `gunam-mobile/invoices`. The test folder resolved and showed no matching application-key grant.
- **FAIL** Atlas connection. `npm run test:cloud`, `npm run test:integration`, and the separate `npm run test:mongodb` retry each hit a server selection timeout after about five seconds. The reason for the timeout was not established.
- **BLOCKED** Isolated Atlas CRUD and combined image lifecycle, including MongoDB image reference persistence. The independent `npm run test:cloudinary` confirmed that the explicit Manager grant required for cleanup could not be verified on `gunam-mobile/integration-tests`. The diagnostics sent no uploads and created no test records or assets.
- **PASS** The 26 existing automated tests and the production build passed. Build output went to a temporary directory to preserve the workspace's existing build artifacts. Vite reported its large-chunk warning. Local Chrome rendered the POS catalog and cart. Hosted `/pos` returned HTTP 200. Unauthenticated POST requests to both cloud APIs returned HTTP 401 locally and HTTP 403 on Vercel.
- **NOT TESTED** The four live application-folder upload flows, real-asset deletion, full interactive POS regression, IndexedDB image reload persistence, and authorized hosted writes.
- For an application-key lifecycle test, have a Cloudinary administrator assign the existing application key the Manager folder role on `gunam-mobile/integration-tests` only. Keep the four application-folder grants at Contributor. Use the existing project `.env` as configured. Run `npm run test:cloudinary` after the grant is visible, and run `npm run test:integration` after Atlas is reachable from the same environment. A separate test key can validate its own lifecycle but cannot prove that the application key can upload.

## Manual POS image upload verification on 2026-12-09

- **PASS** Local development and current Vercel deployment, using a disposable Chrome profile. Selected PNGs through the shop logo, background, invoice logo, and product inputs. Saved the settings and disposable product, reloaded them, and verified the file input remained visible at 130% display size. These saves were browser-local.
- **FAIL** Hosted cloud upload acceptance. The file controls sent no cloud requests. Separate POST probes to `/api/cloudinary` and `/api/atlas` returned HTTP 403 with `disabled`. Demo sign-in has no trusted server-side authorization. Hosted provider calls, function logs, private environment values, and the deployed Git commit were not verified.
- **PASS** Atlas SRV lookup returned three targets and all three resolved and accepted TLS. Isolated Atlas CRUD and cleanup passed. Connection and pooled ping measured 1,569 ms and 245 ms in the standalone run. The earlier timeout did not reproduce.
- **PASS** Cloudinary authentication in the combined diagnostic. **BLOCKED** Live signed upload, retrieval, replacement and Atlas image reference verification. The cleanup preflight could not verify Manager on `gunam-mobile/integration-tests`, so the runner stopped before creating an asset.
- **PASS** A local Chrome regression with an intercepted provider response confirmed that a connected product save triggered the upload outside Settings and persisted the returned reference in browser storage.
- **PASS** All 29 automated tests, including server signing and folder selection for all four application purposes. Production build passed with a large bundle warning. Build output was redirected to a temporary directory to preserve existing workspace artifacts.

## Owner onboarding checks on 2026-12-10

- **PASS** Cloudinary authenticated read (1,268 ms).
- **FAIL** Atlas server selection timed out (5,113 ms).
- **BLOCKED** Live Owner authorization, the four POS uploads, and Atlas image reference persistence. The owner email is unverified and no isolated cleanup authority was established in this run. No cloud writes were made.
