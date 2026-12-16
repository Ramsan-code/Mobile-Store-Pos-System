# Connected security findings

The historical production denial checks and local artifact/advisory observations are preserved in the earlier reports. The working tree provider settings differ from the QA proposal. Production network rules, credentials and permissions were left untouched. Atlas test access should use a confirmed restricted network path. The previously reported unrestricted rule remains a separate production decision. [Security](../../docs/SECURITY.md) · [Independent evidence](../release-verification/RELEASE_READINESS.md)

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| S01 | Operator | Test resources and grant readback | Verify project, cluster, cloud, credentials and database privileges | Least necessary access with no production or client-data path | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| S02 | Anonymous and all roles | Approved Preview and controlled test sessions | Verify HTTPS, relevant headers, CORS, safe errors, token and role checks, data exposure | Correct transport and permissions with no secrets in responses or artifacts | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| S03 | Test operator | Approved rate-limit fixture and isolated key | Exercise the implemented Cloudinary upload limiter within a controlled scope | Expected guarded rejection, scope and recovery are recorded | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| S04 | QA | Approved advisory check in release window | Review current runtime dependency advisories | Current findings are recorded and assessed | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
