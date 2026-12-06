# Testing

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
- The Vercel build configuration was added; local production build passes. No hosted deployment has been created yet.
- Browser interaction checks were not available because the browser automation host was unavailable.
- No automated unit or end-to-end tests were run.

## Manual/automated checks still needed
- Validate v1/v2 LocalStorage migration and JSON import/export without losing saved data.
- Exercise cash/card/credit checkout, IMEI uniqueness and stock movements.
- Verify reload credit limits, financial formulas, report period boundaries and CSV content.
- Exercise repair edits, customer repayments, salary entries, invoice reprint and responsive layouts.
- Confirm invoice print output in a browser.
