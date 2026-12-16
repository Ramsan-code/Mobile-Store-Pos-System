# Backup and disaster recovery

**Proposed objectives for owner review.** RPO within 24 hours for the routine daily plan, subject to the latest validated backup and reconciliation of any offline paper records. RTO within four business hours after provider services are reachable and an authorized operator can begin. Neither objective has been demonstrated. Tighter RPO calls for a separately priced continuous Atlas backup and a media recovery process.

| Schedule | Owner or operator procedure | Working retention proposal |
|---|---|---|
| Daily at shop close | Reconcile POS cash, card and credit. From the authorized Owner profile, export portable JSON, verify download success and record protected checksum, workspace revision, timestamp and bytes. Encrypt before copying. Check latest managed Atlas snapshot if applicable. Alert and log failures the same day. | Keep 14 daily encrypted copies. Atlas Flex keeps up to eight days of managed daily snapshots. |
| Weekly | Verify one encrypted copy can be decrypted by an authorized operator, inspect manifest counts offline, confirm a separate offsite copy and Cloudinary original/revision availability, and compare totals against close records. Preserve auth metadata recovery and credential recovery contacts separately. | Keep eight weekly copies. |
| Monthly | Keep a month-end export after reconciliation. Rehearse a restore at least quarterly and before initial release, using an approved empty target and documented checks. Confirm operator access and encryption recovery. | Keep 12 monthly copies as a planning baseline, subject to owner and accounting requirements. |

Store two independent copies, one separated from the counter device and one offsite under the shop's control. Use encrypted containers or managed encrypted storage with access limited to named operators and MFA where available. Keep the recovery key in a separate approved password vault with a designated backup custodian. Route failures to the owner. Treat downloaded JSON, images, scratch files, hashes paired with manifests and restore logs as sensitive. Apply retention and deletion under approved policy.

## Restore sequence

1. Stop new cloud entries and record the last verified sale and revision. Check provider status, pending checkout keys, and whether the incident is an application regression or data loss.
2. Select the matching Atlas snapshot or validated portable file and preserve the original state. Restore to a separately approved target first. The current migration utility drops the embedded media backup payload and depends on retained Cloudinary references. Recover original assets and confirm IDs, revisions and access before accepting them in Atlas.
3. Reconcile sales, payments, receivables, stock counts, serialized status, payroll, reports, historical invoice branding and asset delivery. Verify trusted role/profile links and restore treatment for security metadata and checkout keys. Use a new authorized browser context for readback. Confirm the actual elapsed time and data-loss window.
4. Require separate permission to move any restored data into production. Reconcile manual records once, preserving timestamps and receipts. Deployment rollback addresses frontend and API code. Data recovery has its own operation and verification.

## Outage and failure handling

- **Internet or provider outage:** Pause connected checkout. Use an approved numbered paper log if the shop chooses to continue, capturing only necessary amounts, tender and inventory references. Check pending transactions first when service returns, then reconcile once. No offline financial queue exists. Record the loss window against target RPO.
- **Computer or browser failure:** Use an authorized spare with its own secure profile, verify provider sign-in, check pending confirmations with staff records and reconcile receipt/stock state. Recover and test scanner/printer settings separately. Locally staged, unsynced images may be unavailable.
- **Accidental deletion or corruption:** Preserve evidence and stop affected writes. Choose a validated checkpoint, compare an isolated restore to the last known good close, and reconcile later entries. Cloudinary versions and deletion recovery depend on the account settings and current retention. Preserve originals separately.

[Current POS backup and migration behavior](../../docs/BACKUP_RESTORE.md) · [Offline behavior](../../docs/OFFLINE_SYNC.md) · [Atlas snapshot options](https://www.mongodb.com/docs/atlas/backup-restore-cluster/) · [Cloudinary version recovery](https://cloudinary.com/documentation/backups_and_version_management)
