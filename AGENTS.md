# Mobile Store POS — Development Instructions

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

Before linking the first Owner in development Atlas, use Firebase Admin to confirm the exact identity is enabled, email verified and has the password provider. Verify the service account project and credential pairing and the approved development database target. Keep verification links private. Follow [User Management](docs/USER_MANAGEMENT.md) and record live Owner authorization, Cloudinary upload and Atlas reference readback separately.
