# Tasks

## Visual guide download · 2026-12-24

Added direct access to the complete PDF from the HTML guide.

## Visual workflow guide · 2026-12-23

Completed local English and Tamil training materials for all 20 chapters. Use the [coverage report](../QA_REPORTS/complete-pos-visual-guide/FUNCTIONAL_COVERAGE_REPORT.md) for the 10 missing controls or standalone outputs and six restricted checks. Review the separate drawer procedure with the Owner. Connected testing, live recovery, physical hardware and handover remain deferred pending approval.

## Barcode label verification · 2026-12-23

- [x] Re-audit the existing label implementation and rerun the full 295-test suite and production build on Node 24.13.0.
- [ ] Install/use the approved local headed-browser test dependency in an isolated environment, then verify shop printer alignment, feed, actual scanner readback, and hosted employee authorization only after approval.

## Small barcode stickers · 2026-12-23

- [x] Verify custom sticker size, compact price and barcode, DPI checks, savings across refresh and single and batch output locally.
- [ ] Confirm physical dimensions, scanner readback and repeated feed on the client's printer.

## Printer settings · 2026-12-23

- [x] Verify all nine test previews, per-device persistence, permission checks, Code 128 output, scanner retry and invoice reprint locally.
- [ ] Confirm actual printer and scanner behavior and approved hosted access before sign-off.

## Barcode and price labels · 2026-12-23

- [x] Add permission-controlled retail labels, stable device scans, bilingual preview and local print verification.
- [ ] Verify actual shop printer stock, feed, scanner output and authorized hosted employee workflow before acceptance.

## Sample bill printing · 2026-12-23

- [x] Print a sample receipt from unsaved admin settings without changing sales, stock or saved settings.

## Purchasing release candidate · 2026-12-23

- [x] Rehearse concurrent confirmation, rollback, replay and recovery on a disposable local MongoDB replica set.
- [ ] Authorize isolated read-only preflight separately, then verify provider isolation, approve testing, confirm financial and privacy treatment, rehearse hosted recovery and verify shop devices before release. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)

## Purchasing production review · 2026-12-23

- [x] Trace posting restrictions and verify the local release candidate.
- [ ] Obtain policy approval, demonstrate full recovery, complete authorized isolated provider and hardware checks, then obtain Owner release approval. [Purchasing release review](../QA_REPORTS/purchase-management/15_PRODUCTION_ENABLEMENT.md)

## Warranty Claims checkpoint

- [x] Implement and locally verify warranty intake, evidence, custody, stock approvals and collection.
- [ ] Confirm replacement coverage with the client and verify installed thermal printers.
- [ ] Obtain accounting approval before enabling warranty expense, reimbursement or refund workflows.
- [ ] Approve an isolated hosted setup and review deployment separately.

## Phone Leasing approval checkpoint

- [x] Implement the integrated Owner workflow, audited reversals and POS financial reconciliation locally.
- [ ] Obtain final client approval for the interest formula and installment allocation and confirm applicable accounting and customer disclosure requirements.
- [ ] Verify printer hardware and confirm the approved isolated host setup before any hosted acceptance testing.
- [ ] Obtain express authorization for production posting and deployment after acceptance.

## Finance review checkpoint

- [x] Verify the Finance transaction table, individual statements and scoped Atlas commands locally.
- [ ] Owner to review the Finance layout, statement export and proposed safeguards for posted entries.
- [ ] Confirm accounting treatment for internal transfers, multi-payment repair receipts and financial reversals before extending the ledger.
- [ ] Confirm the selected date-range query and index behavior in an approved isolated Atlas environment before promoting the feature.

## Client business enhancements

- [x] Implement the confirmed pricing, reload and repair rules locally.
- [x] Prepare a monthly-flat installment calculation preview with the supplied example.
- [ ] Owner to review the preview and approve posting, partial payments, adjustments and reversal rules.
- [ ] Confirm the physical return and correction procedure for consumed repair parts.
- [ ] Verify hosted behavior only after separate approval of isolated targets and cleanup.

## CRUD audit and safe removal

- [x] Audit the record actions, implement safe local removal and verify the role and data-integrity rules.
- [ ] Review the local evidence and approve the connected acceptance scope.
- [ ] Approve the required financial correction workflows before implementing reversals, refunds or posted repair cancellation. [QA evidence](../QA_REPORTS/crud-audit/06_FINAL_READINESS.md)

## Product image viewer

- [x] Implement and verify uncropped product previews, zoom, keyboard focus and POS scanner handoff locally.
- [ ] Obtain owner visual approval before release. [QA evidence](../QA_REPORTS/product-image-viewer/README.md)

## Parent categories and subcategories

- [x] Implement and verify hierarchical categories, compatible backups and catalog permissions locally.
- [ ] Review screenshots and approve the release only after the existing deployment and acceptance gates. [QA evidence](../QA_REPORTS/category-hierarchy/README.md)

## Global form visibility follow-up

- [x] Verify both reported forms and align shared focus and validation borders.
- [ ] Review the local comparison screenshots with the owner before release. [Evidence](../QA_REPORTS/global-form-visibility/README.md)

## Form input visibility

- [x] Restore clear field boundaries and keyboard focus on the Business profile and shared forms.
- [ ] Review local screenshots with the owner before any release activity. [Evidence](../QA_REPORTS/form-input-visibility/README.md)

## Dashboard and category colors

- [x] Apply and locally verify the dashboard palette and stable category colors.
- [ ] Review the before and after evidence with the owner. Obtain separate release authorization before deployment. [Evidence](../QA_REPORTS/dashboard-category-colors/README.md)

## Phase 09B Stage B

- [x] Implement and locally verify Stage B bounded history and exact invoice lookup.
- [ ] Obtain owner approval before Stage C narrow authenticated mutations.
- [ ] Resolve remaining release gates before connected testing, deployment or client handover. [Evidence](../QA_REPORTS/bounded-workspace/stage-b/10_OWNER_CHECKPOINT.md)

## Phase 09B Stage A

- [x] Implement and verify bounded counter bootstrap, checkout, recovery and compatibility.
- [ ] Obtain owner review before Stage B historical pagination.
- [ ] Retain production NO-GO until later capacity stages and isolated Phase 08 verification are complete. [Evidence](../QA_REPORTS/bounded-workspace/00_PROGRESS.md)

## Phase 09A local validation and capacity

- [x] Enforce existing reload amount rules on new Atlas records and verify regression.
- [x] Measure workspace size and browser behavior with the owner’s forecast retention and the synthetic capacity matrix.
- [ ] Obtain approval to implement bounded workspace reads, writes, checkout recovery and backups before resuming connected acceptance. [Phase 09A evidence](../QA_REPORTS/capacity-remediation/08_FINAL_READINESS.md)

## Phase 09 commercial review · 2026-12-16

- [x] Complete the Phase 09 offline commercial hosting, security and recovery review.
- [ ] Obtain approval for server-side reload validation remediation and shop-scale workspace sizing.
- [ ] Obtain separate Pro/Flex account approval and effective grants readback, then resume Phase 08 only after the owner reopens it. [Phase 09 evidence](../QA_REPORTS/commercial-review/10_FINAL_COMMERCIAL_READINESS.md)

## Phase 08 operator setup

- [ ] Confirm the isolated Firebase project, registered web app, Email/Password, localhost domain and IAM readback before moving to Atlas. [Firebase operator steps](../QA_REPORTS/connected-acceptance/01_ENVIRONMENT_READINESS.md#firebase-operator-setup--awaiting-confirmation)

## Phase 08 connected QA · 2026-12-16

- [x] Compare provider bindings offline and prepare the isolated source candidate.
- [ ] Confirm the assigned QA resources and install scoped test-only bindings before authorized read-only preflight.
- [ ] Obtain separate functional and cleanup authorization, run connected and hosted acceptance, and record evidence.

[Phase 08 progress and evidence](../QA_REPORTS/connected-acceptance/00_PROGRESS.md)

## Approved defect verification follow-up

- [x] Verify the full approved scope for QA-03, QA-01, QA-02 and QA-04. [Verification](../QA_REPORTS/post-fix/approved-implementation/02_DEFECT_VERIFICATION.md)
- [ ] Complete approved hosted and hardware acceptance.

## Independent release verification · 2026-12-16

- [x] Complete independent local release verification for a3915eb. [Release evidence](../QA_REPORTS/release-verification/RELEASE_READINESS.md)
- [ ] Complete authorized hosted identity, Atlas recovery, Cloudinary and physical hardware checks before production promotion.

## Approved defect fixes · 2026-12-16

- [x] Correct and verify QA-01 through QA-04. [Post-fix verification](../QA_REPORTS/post-fix/QUALITY_ASSESSMENT.md)
- [ ] Finish approved hosted and hardware acceptance before handover.

## Resumed QA follow-up · 2026-12-16

- [x] Resolve the documented localhost coverage gaps and record dependent tests as blocked. [Continuation matrix](../QA_REPORTS/resume/EXECUTION_SUMMARY.md)
- [ ] Approve and correct QA-03, then regression-test advance balances with repayment records. Review QA-04 separately as a development-form issue. [Defects](../QA_REPORTS/04_BUG_REPORT.md)

## Headed browser follow-up · 2026-12-16

- [x] Execute the headed browser pass serially and attach the [individual control matrix and failure evidence](../QA_REPORTS/headed/EXECUTION_SUMMARY.md).

## Browser audit follow-up · 2026-12-16

- [x] Capture browser workflow, role, image, backup, viewport and loopback API evidence in [QA_REPORTS](../QA_REPORTS/03_TEST_EXECUTION_MATRIX.md).
- [ ] Approve and correct QA-01 monthly payroll clipping at 320 px and QA-02 enlarged Tamil invoice preview overflow, then rerun English, Tamil and text scaling checks.
- [ ] Complete open control, device, accessibility and hosted provider coverage before handover. Obtain separate approval for connected writes.

## Practical client QA · 2026-12-15

- [x] Keep the localhost demo available and publish a clearly labelled disposable backup fixture.
- [x] Review original requirements, test starter backup import and keyboard barcode input, and correct and render the bilingual receipt at 58 mm and 80 mm.
- [x] Compare a code-splitting build in isolation and keep existing application loading behavior.
- [ ] Use the [hardware checklist](HARDWARE_QA.md) on the shop scanner, thermal printer and screen. Record actual 58 mm/80 mm support and test only widths supported by that device.
- [ ] Owner to approve or defer [returns, refunds and supplier receiving](ROADMAP.md#owner-decisions-before-extending-stock-or-billing) independently.
- [ ] Confirm minimum connected resource IDs, roles and exact cleanup. After authorization, run image persistence and live recovery checks. Obtain separate commercial Vercel plan approval before handover.

## Simplified final development phase · 2026-12-15

- [x] Classify the 20 existing workflows and run local counter, customer, finance, stock, repairs, staff, reports, simulated media, offline and recovery tests.
- [x] Correct misleading media status and visible repair save failure behavior. Run the full automated suite and production build.
- [ ] Use a disposable real browser profile to complete visual Tamil/English, display scale, navigation, keyboard, loading and error checks. Confirm counter speed with the actual scanner and print a thermal receipt.
- [ ] Obtain exact test target and cleanup readback before approving any connected writes. Test all four file controls, Cloudinary delivery, Atlas records, roles, cold browser recovery and restore with synthetic data.
- [ ] Obtain the commercial hosting decision for the existing Vercel project and record the approved network exposure review and final client checklist. [Feature review](FEATURE_REVIEW.md) · [Client checklist](TESTING.md#client-acceptance-checklist)

## Single-shop priorities · 2026-12-15

- [x] Keep the existing Vercel and GitHub stack. Document the one-seat commercial plan and defer paid Static IPs, migration and additional hosted infrastructure.
- [x] Start a credential-free localhost demo, smoke-test routes and provider guards, and add repeatable POS and backup workflow tests.
- [ ] Finish the [client acceptance checklist](TESTING.md#client-acceptance-checklist) in a disposable browser profile. Cover the remaining manual edits and records, real display scaling and the thermal receipt.
- [ ] Review the existing Atlas project's runtime role and network rule read-only. Record the owner and follow-up for existing public-network exposure. Obtain approval before any access changes.
- [ ] Confirm an isolated Atlas project, Firebase test users, separate Cloudinary folders and scoped cleanup with the operator. After authorization, manually test all four image inputs, replacement, delivery, workspace persistence, role permissions and restore.
- [ ] Record the approved commercial Vercel plan, backup recovery evidence, client acceptance and a rollback point before handover. Production changes and purchases remain approval-gated.

The earlier provider comparison is historical. The localhost-first path replaces the earlier proposed alternate-host evaluation and makes a hosted Preview optional.

## Cost-optimized acceptance preparation · 2026-12-15

- [x] Prepare local `qa-acceptance` with the backup fix and rerun the 73 automated tests and build.
- [x] Verify existing production metadata, current plan and the proposed Vercel project lookup read-only.
- [x] Compare hosting eligibility, egress, backup and published monthly and annual prices.
- [ ] Operator to choose an eligible protected Preview host and authenticate to the separate provider administrator consoles. Confirm no-cost entitlements or seek separate budget approval.
- [ ] Provision and read back isolated Atlas, Firebase and Cloudinary targets without acceptance writes. Verify two-way binding isolation, tester access and exact cleanup scope.
- [ ] After separate acceptance-write approval, verify the cleanup canary, Owner backup recovery in a clean browser, image lifecycle and separate Atlas restore drill.

## Backup recovery and acceptance proposal review · 2026-12-15

- [x] Fix connected portable backup when synced media is missing locally, with bounded Cloudinary delivery and safe restore rollback.
- [x] Run simulated-provider regression tests, all automated tests and production build.
- [x] Document the proposed resource names, manual setup, provider costs and permission scopes.
- [ ] Obtain approval to provision the named isolated resources. Verify actual IDs, plan entitlements, Preview origin, and restricted network and cleanup access.
- [ ] Obtain separate authorization for isolated writes. Verify the clean-device Owner download, localized display scaling, browser restore and Atlas restore drill on the approved target before handover.

## Final production acceptance follow-up · 2026-12-15

- [x] Verify live revision and unauthorized rejection and identify the two historical credential warnings.
- [x] Rerun automated tests, build, dependency audit and read-only provider diagnostics.
- [x] Reproduce the synced-media backup limitation locally and validate a seed restoration in dry-run mode.
- [x] Propose isolated Vercel, Atlas, Firebase and Cloudinary resources, with permissions and cleanup approval gates.
- [ ] Obtain authorization to provision the named isolation resources and verify access, exact cleanup and the approved testers.
- [ ] Run browser acceptance and restore rehearsal on the approved target, then record cleanup and handover blockers. [Isolated acceptance proposal](ACCEPTANCE_ENVIRONMENT.md)

## Production cloud verification · 2026-12-15

- [x] Record developer-confirmed Owner sign-in and verify the current Vercel production revision independently.
- [x] Recheck production API guards, inspect Vercel runtime logs and invocations, and rerun automated tests, build and dependency audit.
- [x] Run read-only provider diagnostics and document the Atlas network recommendation.
- [ ] Verify Owner dashboard refresh and explicit production workspace readback in a trusted browser.
- [ ] Confirm isolated test workspace, approved test identities and cleanup for the exact files, records and references.
- [ ] Verify the four file controls, Cloudinary delivery, Atlas references, replacement, settings and catalog edits, IndexedDB, offline/reconnect status, second-device readback and live employee permissions. Record findings and cleanup. [Production evidence matrix](CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15)

## Production Firebase credential repair · 2026-12-14

- [x] Verify active Vercel revision, repository link, Node runtime, and Firebase initialization failure.
- [x] Repair the approved production-only private-key binding and verify the redeployed token rejection path.
- [ ] Verify hosted Owner sign-in, Atlas workspace load and dashboard refresh.

## Patched MongoDB driver Preview readiness · 2026-12-14

- [x] Upgrade the MongoDB driver, run a clean install and audit, and verify repository and packaged function compatibility.
- [ ] Restore Vercel access and deploy the reviewed revision to Preview.
- [ ] Record Preview Owner refresh, Atlas connectivity and runtime logs, then verify authorized isolated Cloudinary uploads.
- [ ] Report Preview outcomes before requesting production promotion.

## Vercel Firebase Admin loader · 2026-12-14

- [x] Reproduce the startup error and verify the Vercel loader fix on Node 24 LTS.
- [x] Verify clean install, signed-token checks, Owner profile readback, Atlas ping, automated tests and build.
- [x] Validate the MongoDB driver upgrade prompted by the dependency audit.
- [ ] Deploy the reviewed change after approval and verify hosted Owner sign-in and runtime logs.

## Empty Atlas workspace initialization · 2026-12-14

- [x] Build the read-only preview and approved apply command.
- [x] Initialize the existing development database and verify collection validation, indexes, repeat safety and empty business data.
- [x] Verify the linked Firebase Owner, POS session record and repository workspace read.
- [ ] Confirm the Owner dashboard in the browser and test Cloudinary file controls with verified cleanup access.
- [ ] Resolve the Vercel runtime failure before verifying hosted Atlas connectivity.

## Atlas Owner session · 2026-12-14

- [x] Verify Firebase Owner email and local Atlas connectivity. Link the exact verified Firebase UID and read back the Owner profile and audit.
- [x] Bound session checks, prevent overlapping validation, and return localized database errors with Retry.
- [x] Initialize the approved empty workspace and confirm a live Owner session record.
- [ ] Confirm the Owner dashboard in the browser.
- [ ] Obtain Vercel project log access, diagnose function startup, and verify Atlas from the approved deployment.
- [ ] With an authenticated workspace and approved cleanup, verify the four POS upload controls and durable Atlas references.

## Firebase email verification · 2026-12-14

- [x] Implement verification delivery and refresh controls in the POS and require verified tokens for authenticated API access.
- [x] Correct the local server auth mode and Admin email/key pairing, and confirm the existing Firebase identity with a read-only check.
- [ ] Confirm live Owner browser sign-in, email receipt and verification from the owner's inbox.
- [x] Restore Atlas development connectivity and link the exact verified Owner UID.
- [ ] Confirm authorized browser sign-in once the workspace is initialized.

## Owner onboarding · 2026-12-10

- [x] Confirm the intended owner account exists and check its Firebase verification status.
- [ ] Complete email verification and confirm the Atlas development connection and Firebase server configuration before linking the owner.
- [ ] Verify live Owner authorization and the four image workflows after confirming isolated cleanup authority.

## Firebase Admin key · 2026-12-10

- [x] Add and validate the Firebase Admin private key in the ignored local environment.

## Firebase web configuration · 2026-12-10

- [x] Add the supplied Firebase web settings to the local environment and verify the production build.

## Completed
- [x] Default to English and preserve saved language preferences.
- [x] Apply display preferences, Tamil and English localization, larger billing controls, and keyboard modal handling.
- [x] Implement Gunam Mobile identity, optimized shop imagery, demo entry, responsive navigation and data-backed branded dashboard.
- [x] Update shared module styling, reports and invoice printing, and document brand and asset guidelines.
- [x] Create responsive React/Vite/TypeScript application and shared LocalStorage repository.
- [x] Track phones individually by IMEI and accessories by quantity; record stock movements.
- [x] Implement repairs, customer directory/credit repayment, POS checkout, payment records and printable invoices.
- [x] Implement income/expense entry, estimated profit calculations and daily/monthly reports with CSV export.
- [x] Implement simulated Dialog, Mobitel, Hutch and Airtel reload records with cash/card/credit options.
- [x] Implement employee salary and advance tracking plus demo user profile management.
- [x] Implement invoice history/reprint and JSON import/export with schema migration.
- [x] Add a same-browser backup convenience and label its local-only nature.
- [x] Update product, business, schema, security, architecture and testing documentation for the delivered scope.
- [x] Pass `npm.cmd run build` after the module changes.
- [x] Add Vercel build/output settings and SPA route fallback; production build succeeds.

- [x] Verify GitHub branch synchronization and run a clean Node 24 production build with localization, fonts, icon and accessibility artifact checks.

## Remaining
- [ ] Add supplier management and receiving workflow.
- [ ] Add POS returns/refunds, split-tender checkout and a detailed per-invoice credit repayment ledger.
- [ ] Normalize repair payment records and connect parts usage to inventory.
- [ ] Add actual authenticated users and server-enforced permissions before production use.
- [ ] Design and authorize backend/cloud backup and telecom/payment integrations if required.
- [ ] With authorized Vercel access, confirm the production domain, active SHA, production branch and Git integration. Check the latest deployment or build log, then smoke-test the hosted homepage and direct POS route.
- [ ] Run browser interaction checks for critical workflows when browser automation is available.
- [ ] Add automated tests for repository migrations, checkout, finance and report calculations.

## Client self-management

- [x] Implement editable business profile, branding, catalogue and categories, employee-linked demo accounts, invoice settings and language/display options.
- [x] Add v4 migration and IndexedDB image storage with portable backup.
- [ ] Run a client acceptance session in Tamil and confirm output on the shop thermal printer.

## Cloudinary

- [x] Add protected Cloudinary development uploads, sync queue and hybrid backup metadata.
- [ ] Verify uploads against a development Cloudinary account with rotated credentials.
- [ ] Add server-side administrator authentication and durable rate limits before enabling hosted cloud writes.
- [ ] Add asset-reference tracking before enabling remote deletion.

## Atlas rollout

- [x] Implement protected Atlas development workspace, transactional checkout and controlled migration utility.
- [x] Complete the read-only Atlas connection test.
- [ ] Approve an exported development data set and verify that import on Atlas.
- [ ] Implement trusted production identity, role filtering, and verified recovery before hosted rollout.

- [x] Audit configured Atlas with isolated live CRUD and verified cleanup.
- [x] Verify Cloudinary account authentication and fix its local authorization check.
- [ ] Replace rejected Cloudinary credentials and rerun the live combined test.
- [ ] Confirm the active Vercel deployment and verify hosted routing.

## Final cloud verification

- [x] Correct the Cloudinary project slug and verify API authentication.
- [x] Reconfirm Atlas CRUD, identify the active Vercel project and verify protected routes.
- [ ] Review Cloudinary Upload API permissions or product-environment policy and repeat the live combined lifecycle.
- [ ] Verify Vercel environment names and target scopes with authorized project access.

- [x] Retest rotated Cloudinary credentials, reconfirm independent Atlas CRUD, and verify temporary cleanup.
- [ ] Grant the development Cloudinary key scoped Create access and rerun the combined live lifecycle.

- [x] Verify Cloudinary folder mode, inspect signed parameters and confirm public Vercel protection again.
- [ ] Have the Cloudinary administrator check folder existence and assign scoped API-key roles, then run the live lifecycle and build.

- [x] Implement dry-run-first folder inventory and scoped role configuration.
- [ ] Configure separate protected administrator and diagnostic credentials, confirm the plan and approve apply.
- [ ] Verify live grants and rerun the signed image lifecycle and Atlas integration.

- [x] Verify existing Cloudinary paths and external IDs and switch new uploads to them.
- [ ] Review the read-only folder role plan with protected administrator credentials and approve the scoped grants.
- [ ] Verify the complete live image and MongoDB lifecycle after permissions are confirmed.

- [x] Recheck the folder preview, health, build and POS rendering without writes.
- [ ] Provide a protected, authorized diagnostic cleanup key and probe the application key on the corrected test path. Approve folder grants only if the probe establishes a need.

- [ ] Replace the placeholders in the protected administrator and diagnostic files, rerun the administrator preview, then approve only missing scoped grants.

- [x] Remove mandatory additional credential files from the Cloudinary workflow and verify read-only health and hosted guards.
- [ ] Have an administrator grant the application key Contributor on the four image folders. Verify scoped cleanup authority before running the live disposable lifecycle.

- [ ] Reconcile the administrator readback with the application key currently loaded from the project environment. Verify scoped diagnostic cleanup before live testing.

- [x] Verify current target identity, environment precedence, and the Cloudinary role assignment contract.
- [ ] Run the administrator read-only preview and compare it with the previous sanitized apply output before considering a new grant.

## Post-grant verification on 2026-12-08

- [x] Verify the four Cloudinary application Contributor grants.
- [ ] Verify Manager access on the diagnostic folder and run the signed image lifecycle.
- [ ] Restore Atlas reachability from the test runner and verify isolated CRUD and combined image reference persistence.

## Manual POS image upload verification on 2026-12-09

- [x] Reproduce all four manual controls locally and on Vercel.
- [x] Keep development sync active across routes and clarify image persistence states.
- [ ] Configure hosted trusted identity and server-managed shop permissions.
- [ ] Verify isolated Cloudinary cleanup authority and complete live image and cross-device reference acceptance.

## Firebase rollout follow-up

- [x] Implement Firebase sign-in, owner bootstrap, employee lifecycle, server permissions, scoped Atlas views and authorized Cloudinary upload code.
- [ ] Verify live Firebase password resets, bootstrap and account lifecycle in an approved isolated environment.
- [ ] Retest the Atlas connection timeout and authenticated business transactions. Production import and hosted restore require separate approval.
- [ ] Verify Cloudinary diagnostic-folder cleanup authority, then run the live image lifecycle through all four actual POS file controls and verify Atlas references.
- [ ] Verify authorized hosted operations and runtime settings before enabling the cloud APIs. Review dependency advisories, durable rate limiting and audit retention.

## Individual employee access release gates

- Local registry, Owner controls, effective route filtering, API projections and permission audit implemented.
- Run the prepared headed suite when local browser execution is available. Verify visual layout, focus and interval revocation.
- Keep hosted verification pending separate approval for isolated Firebase identities and a cleanup-authorized test workspace.

## Pricing deployment gates

- Owner-configured product minima and employee limits implemented locally.
- Hosted verification remains deferred pending approval for a specific isolated workspace. Configure actual rates and minima with the Owner before production acceptance. Use [pricing QA](../QA_REPORTS/checkout-discounts/00_READINESS.md) for the current evidence.

## Products catalogue acceptance

- Review the headed evidence for parent and child filters, add/edit preselection, List/Grid and product image zoom.
- Verify the specific reported production category assignments only with approved read-only access. The Owner can manually assign confirmed parent-only or unassigned records.

## Purchasing release gates

- [x] Implement bulk inward, used device checks, supplier returns, payment vouchers and statements in the local fixture.
- [ ] Approve production inventory costing, credit/refund allocation and accounting treatment.
- [ ] Approve and verify private evidence storage, retention and full supplier-ledger recovery.
- [ ] Authorize and run isolated Atlas, physical scanner and printer acceptance before promotion.

## Purchasing action audit follow-up

- [x] Reproduce and fix missing or inaccessible purchasing actions in the isolated QA workspace.
- [ ] Verify the current hosted alias and installed browser app version with separate authorization.
- [ ] Clear the existing supplier accounting, recovery and connected acceptance gates before enabling hosted posting.

## Global currency presentation

- [x] Standardize monetary displays and entry-field prefixes around the shared LKR formatter.
- [ ] Verify thermal output on the shop's physical printer configurations during approved acceptance.
