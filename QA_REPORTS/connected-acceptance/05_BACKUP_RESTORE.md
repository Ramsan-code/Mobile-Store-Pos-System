# Connected backup and restore

Local backup and recovery passed earlier. Connected export issues an audit event even if no file downloads. Use a clean browser with no IndexedDB image bytes for recovery. The migration utility discards embedded media bytes and retains valid cloud references. Verify delivery separately and preserve required source assets until the restore rehearsal and cleanup inventory are complete. [Backup behavior](../../docs/BACKUP_RESTORE.md)

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| B01 | Owner | Approved backup audit write and previously synced QA assets | Export from a clean context and inspect downloaded JSON | All fixture records and valid image bytes present, no credentials or duplicate media blobs | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| B02 | Owner | Approved failure fixtures | Exercise unavailable and corrupt media plus unauthorized backup access | Clear failure and no incomplete file | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| B03 | Restore operator | Confirmed empty restore database with separate restore identity and approval | Validate file, exercise invalid/corrupt and duplicate fixture handling, perform authorized restore | Only test restore destination affected and entity, payment, stock and historical media references reconcile | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| B04 | Restore operator | Approved isolated failure injection and pre-operation snapshot | Interrupt or fail restore and compare both test destinations before and after | No unintended overwrite, consistent rollback or documented recovery | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| B05 | Owner | Hosted UI is export-only | Use hosted restore preview | No hosted restore preview. Validate first with the migration dry run | Unsupported surface | NOT APPLICABLE | Outside implemented UI |
