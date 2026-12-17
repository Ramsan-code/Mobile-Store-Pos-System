# Automated regression

Run the complete suite with Node 24 via `npx vitest run`. The purchasing cases include mixed stock, duplicate identifiers, interrupted transaction rollback, held devices, authorization, receipt reconciliation, reversals, statement pagination and used-device checkout. The pre-existing regression suites cover checkout, inventory, finance, repair, warranty, leasing, media and backup. Final command results are recorded in [Testing](../../docs/TESTING.md).

Final result on Node 24.19.0 was 231 passing tests across 20 files. TypeScript and both the standard production build and synthetic Firebase-mode build passed. The standard test snapshot and its audit behavior continue to pass. Vite reported its existing main-bundle size warning.
