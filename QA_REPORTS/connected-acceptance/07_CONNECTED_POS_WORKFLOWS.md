# Connected Playwright workflows

No connected Playwright run started. On approval, use headed Chromium with a single worker where supported and separate contexts by role. Capture failure screenshots and traces from synthetic data only and redact request authorization headers before preserving evidence. Retain case IDs and sanitized statuses, revisions, record and asset IDs. Keep physical devices separate.

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| E01 | Owner and authorized employees | Approved identities, test workspace and image cleanup | Sign in, create category/product, upload image, add stock and IMEI and create customer | Exact Atlas revisions, records and media agree | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| E02 | Authorized employee | Approved transaction and customer fixtures | Cash, test card, credit and partial repayment with invoice and reports | Sales totals, stock, invoices, balances and daily/monthly totals agree | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| E03 | Owner and operator | Second context and all previous outputs | Refresh, logout, sign in from independent context and compare data | Same authorized data and valid delivered media | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| E04 | Owner and authorized employees | Additional approved fixture scope | Repairs, reloads, payroll, expenses, branding and backup | Verified feature outcomes with provider readback and cleanup | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
