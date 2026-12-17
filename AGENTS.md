# Mobile Store POS — Development Instructions

## Phase 09 release review · 2026-12-16

The owner deferred Phase 08 connected testing and isolated cloud preparation. Preserve its evidence and resume only with owner approval. The [commercial review](QA_REPORTS/commercial-review/10_FINAL_COMMERCIAL_READINESS.md) documents the local remediation and capacity gates. Production promotion and client handover remain NO-GO. Provider purchases, access, configuration changes and live data operations require separate authorization.

## Final single-shop acceptance scope

Keep React, Vite, TypeScript and Node 24 on the existing Vercel/GitHub path with Atlas, Firebase Auth, Cloudinary and IndexedDB. Finish existing shop workflows before adding features. Use credential-free localhost fixtures first, report local and simulated evidence separately from hosted browser and device evidence, and maintain the [feature review](docs/FEATURE_REVIEW.md) and [client checklist](docs/TESTING.md#client-acceptance-checklist). Use only approved isolated test credentials and exact scoped cleanup before connected writes. No purchases, production changes, credential rotation, migration or automatic deployment are approved.

## Practical QA fixtures and receipt checks

Use the [standalone synthetic backup](docs/fixtures/practical-qa.json) only in a disposable localhost demo profile. Keep the bundled seed and production records outside manual acceptance changes. Record application-level scan tests, receipt PDF rendering and actual scanner and printer runs separately. Keep new return, refund and supplier receiving workflows behind owner approval. The [hardware checklist](docs/HARDWARE_QA.md) and [connected setup run card](docs/ACCEPTANCE_ENVIRONMENT.md#operator-run-card-for-localhost) define the remaining steps and gates.

## Backup recovery follow-up on 2026-12-15

Local backup fixes and simulated-provider regression tests are approved. Limit cloud recovery to the Owner-authorized workspace snapshot and configured Cloudinary environment. Validate all referenced media before download and verify restore rollback against an isolated browser storage fixture. Live provisioning, subscriptions, deployment, credential changes and acceptance writes require separate explicit authorization. See [Backup and Restore](docs/BACKUP_RESTORE.md) and [Acceptance Environment](docs/ACCEPTANCE_ENVIRONMENT.md).

## Final acceptance scope on 2026-12-15

The owner confirmed that no isolated acceptance workspace is approved and that Atlas and exact Cloudinary folder cleanup are unverified. Limit current work to safe read-only checks and simulated-provider tests. Do not run live acceptance writes on production. Treat session login and backup export as actions that record metadata or audit events. Follow the [isolated acceptance proposal](docs/ACCEPTANCE_ENVIRONMENT.md) for proposed resource IDs, access, cleanup and approvals before provisioning. Preserve the [18-workflow matrix](docs/CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15) and record evidence by test environment.

## Production verification on 2026-12-15

The developer confirmed live Owner sign-in and reported the repaired release on `7685873`. The verification run resolved the production alias to `cee70fd` on `main` and confirmed that both deployed Node 24 endpoints reject unauthorized requests. Record Owner dashboard reload and production workspace readback as separate checks.

Before testing live write workflows, identify the isolated workspace, disposable records and exact asset IDs, and verify cleanup of test assets, database records and image references. The current single-shop settings root is shared and catalog archive is reversible but leaves records. Keep existing business records intact. See the [production verification matrix](docs/CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15) for the open browser checks and [Atlas network access](docs/SECURITY.md#production-atlas-network-access) for the staged allowlist change.

## Source of truth
Read [Accessibility](docs/ACCESSIBILITY.md) and [Localization](docs/LOCALIZATION.md) for UI changes. Add Tamil and English copy for new controls and validate display scaling.
For design and image provenance, read [Brand Guidelines](docs/BRAND_GUIDELINES.md) and [Asset Inventory](docs/ASSETS.md) alongside [UI Style Guide](docs/STYLES.md).
Read this file and relevant `docs/` files before changing the app. Keep requirements, business rules, seed data and implementation aligned. The project is a demo and must not connect to a real backend, payment processor, SMS service or telecom API without explicit approval.

## Stack and product rules
- React, Vite, TypeScript, Tailwind CSS, React Router and Lucide React.
- JSON seed data with a repository boundary and LocalStorage persistence. The browser cannot rewrite bundled JSON; export runtime data as JSON for backups.
- Use LKR and the `Asia/Colombo` timezone. Clearly identify simulated functions.
- Keep shared data consistent across modules; preserve existing user data when modifying seed/schema logic.
- Keep interfaces responsive, accessible and consistent with `docs/STYLES.md`.

## Workflow
Use Node 24 LTS for local installs and Vercel Functions. Recheck a packaged function cold start when changing Firebase Admin or its JWT dependencies. See [Deployment](docs/DEPLOYMENT.md).

For a Preview-only release, verify the deployment target and protect existing business records. Record the Preview URL, runtime logs, Owner reload behavior, Atlas connectivity and isolated upload results before requesting production promotion.

For a hosted sign-in incident, resolve the live domain to its actual deployment. Compare an origin-matched session POST without credentials to one with a fixed invalid bearer token. A JSON 503 on the invalid-token request needs investigation before testing Atlas. Record the deployed revision, function invocations and Owner browser result independently.

Read requirements → inspect code → implement the authorized scope → run relevant checks → fix issues → update affected documentation → report results. Do not claim features or tests that have not been implemented or run. Current implementation status is in `docs/ROADMAP.md` and `docs/PROGRESS.md`; prioritize requirements explicitly supplied by the product owner.

## Documentation upkeep
After each task update `docs/PROGRESS.md`, `docs/TASKS.md`, and `docs/CHANGELOG.md`. Review and update other docs only when relevant; record that review in Progress. Update `docs/TESTING.md` with actual results. Update `src/data/db.json` and `docs/DATABASE.md` together when schema or demo seed changes.

## Current demo access
Demo profiles control navigation and routes in the browser. Authenticated mode uses Firebase identity and server-managed Atlas roles. Keep hosted API access disabled until configured and verified on the approved target. Do not store passwords in the seed database. See [Security](docs/SECURITY.md) and [Firebase](docs/FIREBASE.md).

For customization workflows and storage boundaries, see [Admin Panel](docs/ADMIN_PANEL.md), [Shop Settings](docs/SHOP_SETTINGS.md), and [Media Storage](docs/MEDIA_STORAGE.md).

## Approved image provider

Cloudinary is approved for protected development image uploads alongside IndexedDB. Keep hosted cloud writes disabled until server-side administrator authorization is available. MongoDB Atlas is approved for protected development and a read-only connection check. Keep hosted access closed pending trusted authorization. Production import requires separate approval. Other external services remain outside this phase.

Use [System Health](docs/SYSTEM_HEALTH.md) for read-only cloud verification. Run write tests only in isolated namespaces, and document measured results.

For Cloudinary role changes, use an administrator-approved, folder-scoped assignment and the [upload permission audit](docs/CLOUDINARY.md#upload-permission-audit).

Use the [one-time folder authorization procedure](docs/CLOUDINARY.md#one-time-folder-authorization) for approved Cloudinary changes. Use ephemeral local administrator credentials for an approved role change. No extra credential file is required for application operation.

Before a live Cloudinary upload probe, verify cleanup authority for the exact diagnostic folder. A diagnostic-key upload pass does not verify application-key Create permission.

After Cloudinary role changes, verify the exact application key and retain sanitized administrator readback. An empty role listing from a limited key does not establish inherited access or cleanup authority.

## Post-grant verification on 2026-12-08

The latest [post-grant verification](docs/CLOUD_INTEGRATION_TEST.md#post-grant-verification-on-2026-12-08) confirmed the four application Contributor grants. Require verified test-folder cleanup before sending a live probe.

## Manual POS image upload verification on 2026-12-09

Use the four actual POS file controls when verifying image workflows. Record browser storage, provider upload, and Atlas reference persistence as separate outcomes. See the [manual upload verification](docs/CLOUD_INTEGRATION_TEST.md#manual-pos-image-upload-verification-on-2026-12-09).

## First owner onboarding

Use the existing Firebase identity and the POS verification screen for first Owner onboarding. The owner signs in, requests the email, opens the private Firebase link, then refreshes verification from the POS. The Firebase APIs require a verified email and an active Atlas profile.

Before linking the first Owner in development Atlas, use `npm run auth:init-owner -- --check <email>` to confirm the exact identity is enabled, email verified and has the password provider. Verify the service account project and credential pairing, `POS_AUTH_MODE=firebase`, and the approved development database target. Only a trusted operator runs the Owner link command. Keep verification links private. Follow [User Management](docs/USER_MANAGEMENT.md) and record live email delivery, Owner authorization, Cloudinary upload and Atlas reference readback separately.

After linking, verify the Owner profile and the Atlas workspace separately. A linked Owner still requires the `shop_settings` root and an approved business dataset or explicit empty-workspace setup. Treat a hosted function error and a local Atlas connection error as separate findings. Use sanitized API results and read-only network and workspace checks before changing Atlas or Vercel settings.

Use `npm run db:init` to preview an empty Atlas development workspace. Run `npm run db:init -- --apply` only after explicit approval for the checked target. Follow [Database Initialization](docs/DATABASE_INITIALIZATION.md) for a new workspace and [Database Migration](docs/DATABASE_MIGRATION.md) for an approved backup.

## Dynamic employee access

Use `shared/employee-access.mjs` for registered authenticated pages and action IDs. Update both server enforcement and visible controls for new actions. Keep unknown routes denied, personal Settings and sign-out available, and distinguish absent legacy grants from an explicit empty assignment. Firebase identities and versioned MongoDB profiles remain authoritative. Use scoped workspace APIs for employee reads and writes. Document grants and tested revocation in [Employee access control](docs/RBAC.md) and [employee access QA](QA_REPORTS/employee-access-control/11_FINAL_READINESS.md).

## Selling prices and checkout discounts

Keep product minimum changes Owner-only and audited. Preserve employee settings in the versioned account profile. Use the shared cents and allocation rules in [Pricing](docs/PRICING.md) for both checkout preview and server validation. Keep the minimum and below-cost checks separate and validate both before stock or financial mutations.

## Supplier purchase management

The approved purchase, used-phone, supplier-return and payment scope is implemented for synthetic local testing. Keep the hosted write gate disabled until the owner approves the financial and valuation policy, private evidence handling, complete supplier-ledger recovery and isolated connected acceptance. Treat seller evidence as restricted and reuse the existing stock, checkout and warranty paths. See [Purchase QA](QA_REPORTS/purchase-management/00_PROGRESS.md).
