# Testing

## Default language · 2026-12-07

- TypeScript and Vite production build passed on Node 20.20.0.
- Built-app jsdom smoke checks passed on Node 24.19.0 for first-run English, fallback to English for an invalid language, and saved Tamil and bilingual modes. The checks covered HTML language metadata and the 100%, 115% and 130% scale settings. Visual layout was outside this check.

## Deployment investigation · 2026-12-07

- Remote GitHub `main` and local `main` matched at `e439db2be1d4e158b86de983f800c538c3b340b5`. The public GitHub API returned zero deployment records, commit statuses, check runs and GitHub Actions runs.
- A fresh copy from `git archive HEAD` passed `npm ci --offline --engine-strict` and `npm run build` on Node 24.19.0. TypeScript passed and Vite transformed 2,250 modules into `dist`. A separate Node 20.20.0 build emitted identical HTML, JS and CSS hashes, with npm engine warnings for test dependencies.
- Vitest found no test files. An isolated jsdom smoke check executed the built bundle at `/` and `/pos` in Tamil, English and bilingual modes. It verified localized headings, HTML language, display scale, contrast and reduced-motion settings, and Lucide SVG output. Static checks verified font assets, their CSS references and accessibility rules. Real-browser font rendering and Vercel's SPA rewrite were outside this check.
- The [supplied Vercel URL](https://project-hello-93307407.vercel.app/) returned HTTP 302 to Vercel SSO on both routes, including on cache-busting requests. The redirects had `Cache-Control: no-store, max-age=0`. The Vercel API rejected the existing CLI session as invalid. Hosted HTML, asset caching and deployment metadata remain unverified.

## Client usability update · 2026-12-07

- Production TypeScript and Vite build passed with Node 24.19.0. Vitest found no test files.
- Playwright/Chrome passed 405 route and layout combinations across 15 routes, three languages, three sizes and 360, 768 and 1440 px widths. The Extra Large combinations used high contrast. No page-wide horizontal overflow or browser runtime errors occurred.
- Verified first-run defaults, preference persistence, reduced-motion setting, bilingual mobile navigation, and keyboard focus and Escape for checkout. Preference switching left the stored database snapshot byte-for-byte unchanged.
- Verified English barcode cash checkout with a discount, Tamil barcode credit checkout with a localized missing-customer message, persisted sale totals and credit, English and Tamil one-page 80 mm invoice PDFs, expense entry, credit display, repair registration and Tamil repair-status update, simulated reload, profit view and CSV download. Tested browser flows made no external requests.
- Checked both locale files have matching keys and all 625 literal translation calls resolve. Spot contrast checks on body text, primary buttons and navigation labels ranged from 6.32:1 to 15.06:1. High-contrast borders against white measured 5.19:1.
- Captured comparison screenshots for demo entry, dashboard, billing, repairs and reporting. Physical printer output, client terminology and default preferences, and full accessibility conformance remain to be verified.

## Gunam Mobile redesign · 2026-12-07

- `npm run build` passed with Node 24.19.0 and locked dependencies. TypeScript and Vite compiled 2,244 modules. The three photographic assets total about 114 kB before bundling.
- `npm test -- --run --passWithNoTests` completed. Vitest found no test files.
- Playwright with headless Chrome verified profile selection, desktop collapse, mobile drawer focus and Escape, and all module routes at 320, 390, 768, 1024 and 1440px. There was no page-wide horizontal overflow.
- The operational smoke check scanned an accessory barcode, applied a discount, recorded a cash sale, verified its persisted invoice and stock decrement, opened the IMEI inventory, recorded a simulated Hutch reload, and checked monthly report tables and CSV export. The tested desktop flows made no external requests.
- Browser PDF output on an 80 mm page produced one branded invoice with its line item, discount, total and cash payment. The physical printer, other tender flows, legacy migration and full accessibility conformance were outside this smoke check.

## Earlier results
- `npm.cmd run build` passed on 2026-12-06. TypeScript compilation succeeded; Vite transformed 2,234 modules and generated the production bundle.
- The Vercel build configuration was added on 2026-12-06 and the local production build passed that day.
- Browser interaction checks were not available because the browser automation host was unavailable.
- No automated unit or end-to-end tests were run.

## Manual/automated checks still needed
- Validate v1/v2 LocalStorage migration and JSON import/export without losing saved data.
- Exercise cash/card/credit checkout, IMEI uniqueness and stock movements.
- Verify reload credit limits, financial formulas, report period boundaries and CSV content.
- Exercise repair edits, customer repayments, salary entries, invoice reprint and responsive layouts.
- Confirm invoice print output in a browser.
