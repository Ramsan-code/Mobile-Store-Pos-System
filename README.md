# Mobile Store POS

A responsive, offline-friendly demo for a Sri Lankan mobile store. It includes POS billing and browser-printed invoices, phone IMEI and accessory stock management, customer balances, repair tracking, simulated Dialog/Mobitel/Hutch/Airtel reloads, income and expense entry, estimated profit, daily/monthly reports, employee salary tracking, demo user profiles and JSON backup/restore.

## Run locally

The root opens the Gunam Mobile demo profile picker on a fresh browser session. Use the profile control to reopen it. Module routes follow the selected demo role.

1. Use Node.js 24 LTS. With nvm, run `nvm install` and `nvm use`.
2. Run `npm ci`.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Run `npm run build` to compile the Firebase sign-in workspace, or set `VITE_POS_AUTH_MODE=demo` for a standalone demo build.

## Deploy to Vercel

`vercel.json` configures the build output and SPA route fallback. Hosted APIs stay closed until Firebase mode is enabled with trusted runtime credentials. See [Firebase setup](docs/FIREBASE.md), [Roles](docs/RBAC.md), and [Deployment](docs/DEPLOYMENT.md) for owner initialization, access rules and staging verification.

The demo persists data in browser LocalStorage; exported JSON is the portable backup. The same-browser backup is not cloud backup. Clearing site data resets the database to the bundled seed. Schema versions 1–3 migrate to version 4 while preserving existing records. Uploaded images are stored in IndexedDB and included in portable JSON backups.

## Demo boundaries

Reload transactions, payment recording and role switching are local simulations. No real telecom, payment, SMS, backend or cloud service is contacted. Demo profiles apply frontend-only role checks. Do not use real customer or payment data.

## Project guidance

Start with [AGENTS.md](AGENTS.md), then review relevant files under `docs/`. Current status is in [docs/PROGRESS.md](docs/PROGRESS.md); remaining work is listed in [docs/ROADMAP.md](docs/ROADMAP.md).

The [client customization guide](docs/CLIENT_CUSTOMIZATION.md) covers shop branding, account and product management, receipt settings and display preferences.

## Cloudinary development

Optional image sync is available in protected local development. [Cloudinary setup](docs/CLOUDINARY.md) covers credentials and the Settings workflow. Hosted writes remain disabled while the POS uses demo roles. Use [Backup and Restore](docs/BACKUP_RESTORE.md) to move local records and images.

## Atlas development workspace

The optional Atlas workspace uses a protected loopback API. See [Atlas setup](docs/MONGODB.md), [Environment](docs/ENVIRONMENT.md), and [Migration](docs/DATABASE_MIGRATION.md). The hosted demo and the browser demo continue to use the separate local data store.

For a new Firebase-managed Atlas development workspace, preview with `npm run db:init` and follow [Database Initialization](docs/DATABASE_INITIALIZATION.md) before applying.

Run `npm run test:cloud` for read-only service diagnostics. See [System Health](docs/SYSTEM_HEALTH.md) and the [cloud audit](docs/CLOUD_INTEGRATION_TEST.md).
