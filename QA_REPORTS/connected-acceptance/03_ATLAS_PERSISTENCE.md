# Atlas persistence

The proposed app database is separate from the restore database. No Atlas ping, metadata lookup, business read or write ran during this phase. For applicable mutation cases compare browser action, HTTP revision, exact Atlas records and a new independent browser read. The card workflow records test tender without charging a card. See [feature register](../../docs/FEATURE_REVIEW.md).

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| A01 | Owner and operator | Test DB and synthetic catalog | Create and edit product, adjust stock and record IMEI/serial | Matching documents and consistent stock after reload and independent read | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A02 | Owner and authorized employee | Synthetic customer and credit fixtures | Create customer, submit cash, card and credit, then take a partial repayment | Sales, payments, stock and receivable total agree | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A03 | Owner and authorized employee | Synthetic operations fixtures | Record repairs, reloads, expense and applicable income | Persisted records and resulting totals agree | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A04 | Owner | Synthetic employees | Add employee, record advances, repayments and salaries | Correct separate employee and payroll totals after readback | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A05 | Owner and operator | Approved checkout failure and concurrency drill | Repeat checkout, race for the same stock/IMEI, submit stale tab, interrupt requests and simulate test-only unavailability | Atomic sale/stock/payment state, consistent recovery and no duplicate checkout | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A06 | Owner | Test fixtures and close-of-day report dates | Compare sales history, daily/monthly reports and settings after fresh login | Authoritative record totals match in Asia/Colombo | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| A07 | Owner | No full supplier management UI | Supplier CRUD or receiving workflow | Feature outside current application scope | Unsupported surface | NOT APPLICABLE | Outside implemented UI |
