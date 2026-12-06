# Testing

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
