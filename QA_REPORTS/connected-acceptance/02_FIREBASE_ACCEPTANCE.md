# Firebase acceptance

Initial Owner sign-in was developer-confirmed on production. Local demo roles and simulated Admin tests provide prior coverage. Valid Firebase sessions, token lifecycle and server role readbacks did not run here. The Owner role is stored as `admin`. Login itself updates metadata.

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| F01 | Owner, Manager and Cashier | Separate contexts and approved test sign-ins | Sign in each valid account, check trusted UID and Atlas role | Three expected roles with correct workspace views | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| F02 | All roles | Approved test login and test session actions | Invalid credentials, logout, refresh, expiry and token refresh | Valid sessions recover or expire correctly and protected content stays gated | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| F03 | All roles | Expected role matrix and approved authenticated API scope | Compare menus, direct routes and server authorization including cross-role actions | Server denies every restricted operation regardless of menu visibility | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| F04 | Anonymous and disposable user | Approved isolated API and missing-profile scenario | Missing, invalid and expired tokens, disabled or unknown profile | Fail closed without leaking profile or provider details | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| F05 | Owner and disposable employee | Controlled test identity and lifecycle and cleanup approval | Exercise create, edit, activate and disable | Changes affect only intended Firebase identity and Atlas profile | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
