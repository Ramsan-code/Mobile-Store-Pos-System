# Mobile Store POS

A responsive, offline-friendly demo for a Sri Lankan mobile store. It includes POS billing and browser-printed invoices, phone IMEI and accessory stock management, customer balances, repair tracking, simulated Dialog/Mobitel/Hutch/Airtel reloads, income and expense entry, estimated profit, daily/monthly reports, employee salary tracking, demo user profiles and JSON backup/restore.

## Run locally

The root opens the Gunam Mobile demo profile picker on a fresh browser session. Use the profile control to reopen it. Module links remain directly accessible.

1. Install Node.js LTS.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Run `npm run build` to compile for production.

## Deploy to Vercel

`vercel.json` configures the Vite build output and SPA route fallback. From the project directory, sign in with `vercel login`, link the project with `vercel link` if needed, then deploy with `vercel --prod`. Review the Vercel project's access settings before production deployment. The app uses browser LocalStorage, so data is per browser and is not shared with other users.

The app persists data in browser LocalStorage; exported JSON is the portable backup. The same-browser backup is not cloud backup. Clearing site data resets the database to the bundled seed. Schema versions 1 and 2 migrate to version 3 while preserving existing records.

## Demo boundaries

Reload transactions, payment recording and role switching are local simulations. No real telecom, payment, SMS, backend or cloud service is contacted. User profiles are not authentication or security. Do not use real customer or payment data.

## Project guidance

Start with [AGENTS.md](AGENTS.md), then review relevant files under `docs/`. Current status is in [docs/PROGRESS.md](docs/PROGRESS.md); remaining work is listed in [docs/ROADMAP.md](docs/ROADMAP.md).
