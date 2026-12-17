# Employee access release readiness

**NO-GO for production deployment and handover.** Local implementation, TypeScript, the Firebase-mode production build, 203 automated tests and the whitespace check passed. The headed browser command was blocked by automatic approval review due to exhausted workspace credits. No responsive screenshots or headed session revocation evidence were captured. Live Firebase and Atlas checks require Owner authorization against isolated targets.

## Delivered

- Owner-managed individual page and action grants, reusable Manager, Cashier and Repairer templates, English and Tamil UI, sidebar preview and immutable audit events.
- Permission-filtered authenticated routes and workspace responses. Legacy employee snapshot access is closed, and direct writes validate individual actions against the current profile.
- Scope restrictions for payroll, purchase costs, financial corrections, warranty approvals, lease reversal and backup restore. Hosted warranty and lease posting remain disabled.
- Safe Settings and sign-out for accounts with zero business grants. Access rechecks on login, focus, visibility change, authorization failures and a visible-session interval.

## Files and evidence

| Area | Main files |
|---|---|
| Registry and policy | [employee-access.mjs](../../shared/employee-access.mjs), [identity.mjs](../../server/auth/identity.mjs), [scoped-workspace.mjs](../../server/auth/scoped-workspace.mjs) |
| Persistence and endpoints | [accounts.mjs](../../server/auth/accounts.mjs), [handler.mjs](../../server/atlas/handler.mjs), [repository.mjs](../../server/atlas/repository.mjs) |
| UI and refresh | [PermissionManagement.tsx](../../src/pages/PermissionManagement.tsx), [FirebaseGate.tsx](../../src/components/FirebaseGate.tsx), [App.tsx](../../src/App.tsx) and module-specific controls |
| Tests | [employee-access.test.mjs](../../server/auth/employee-access.test.mjs), [PermissionManagement.test.tsx](../../src/pages/PermissionManagement.test.tsx), [browser harness](../../qa/employee-access-browser.mjs) and scoped adaptations of existing regression tests |
| Documentation | [RBAC](../../docs/RBAC.md), [Testing](../../docs/TESTING.md), [Progress](../../docs/PROGRESS.md) and [regression evidence](09_REGRESSION_RESULTS.md) |

Production data, credentials and provider configuration were outside this local implementation. The existing production acceptance matrix remains at 3 PASS and 15 BLOCKED.
