# Project discovery

Baseline `41718af` on a clean worktree. React/Vite/TypeScript single-page application. Node 24 functions on Vercel and matching Vite middleware on localhost. npm lockfile is the dependency baseline. Current commands are `npm run dev`, `npm test -- --run`, `npm run build`, and `npm run preview`. Build runs TypeScript project checks before Vite. No lint script or existing Playwright project configuration was declared.

Demo uses a JSON seed, LocalStorage business records, session-scoped demo profile selection and IndexedDB media. The connected stack uses Firebase Auth for identity, server-managed roles and MongoDB Atlas for business records, and Cloudinary for uploaded images. Roles are Owner (administrator), Manager and Cashier. The demo role picker simulates access. It has no password and provides no account security boundary. Connected route and API permission sets live in `shared/permissions.mjs`. Connected registration and credential controls are separate from the demo accounts screen.

| Route | Main controls and workflows |
|---|---|
| /login | Demo role picker, entry, settings link. Connected credentials, password visibility, email verification, account onboarding/reset and session controls gated by Firebase. |
| / | Dashboard summary and shortcuts, low stock, sidebar, profile and status. |
| /pos | Search, barcode, product tiles, IMEI picker, cart quantities, discount, customer, cash/card/credit, invoice and print. |
| /products | Search, filter, categories, add/edit catalog, image file, status, IMEI receive/status/delete. |
| /inventory | Product selector, stock change and reason, activity history. |
| /customers | Search, add/edit, credit limit, balance and repayment. |
| /repairs | Search, add/edit, validation, payment state and status. |
| /finance | Income and expense forms and totals. |
| /reloads | Simulated provider, number, value, cost and history. |
| /employees | Staff details, salary and advance payments. |
| /reports | Daily/monthly periods, dates, estimates and CSV export. |
| /invoices | Saved invoice list, filters and reprint. |
| /users | Demo profiles. Connected account lifecycle and RBAC. |
| /backup | Download, JSON restore, simulated copy and restore. Connected Owner export through protected API. |
| /settings | Preferences, shop details, branding, display and media. |
| Other paths | Router fallback or role-based redirect. No parameterized routes identified. |

Two HTTP endpoints were discovered. `/api/atlas` dispatches read, save, checkout, lookup_checkout, backup and account operations by action header. `/api/cloudinary` handles scoped upload and the loopback development authorization flow. No telecom processor, real payment processor, webhook, Firestore or Firebase Storage workflow was identified. Demo reload and card/cash are recordkeeping. Exact environment variable names are listed in the tracked `.env.example`. No real environment file values were read.

[Existing 20-feature register](../docs/FEATURE_REVIEW.md) · [Test inventory](03_TEST_EXECUTION_MATRIX.md)
