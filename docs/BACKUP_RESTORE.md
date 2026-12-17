# Backup and restore

## Phase 09 commercial review · 2026-12-16

The Phase 09 recovery plan proposes an encrypted daily close backup, weekly verification and monthly archive plus isolated recovery drills. The proposed 24-hour RPO and four-business-hour RTO require measured evidence before handover. [Phase 09 evidence](../QA_REPORTS/commercial-review/06_BACKUP_DISASTER_RECOVERY.md)

Use **Backup & restore → Download backup** for a portable JSON file. It includes business settings, image metadata, sync state, public Cloudinary references and the bytes for every referenced image, including historical invoice logos. A same-browser demo copy continues to use IndexedDB. Treat portable files as private shop records.

## Connected export and cloud recovery

The original export stopped whenever a referenced image lacked an IndexedDB blob. A clean browser could display synced images from Cloudinary while export still failed because the backup packer only read local bytes.

The local fix first uses valid IndexedDB bytes. After the authenticated Owner backup action returns the server snapshot and its configured cloud name, the browser can retrieve missing synced images from that cloud. It uses original HTTPS Cloudinary image-upload delivery URLs in the POS folders, matched to the stored public ID. Requests omit credentials and referrers, refuse redirects and never use a URL from an imported backup for network recovery. Downloads are capped at 4 MiB per cloud image and have a 15-second timeout. JPEG, PNG and WebP are checked by type, signature, decoder and dimensions. Local images retain the existing 10 MiB validation limit.

If an image is unavailable, inaccessible, invalid, or needs a connection while offline, the app reports the failure and creates no download. Repeated references to the same media ID produce one embedded copy. Recovery does not modify the cloud reference, the workspace or the local image store. The JSON format stays compatible. It excludes runtime credentials, tokens and the server's backup cloud scope.

The connected API records `backup_snapshot_issued` in Atlas when it produces the workspace snapshot. This audit event records issuance of data, before browser image recovery or file download. Older audit records remain available as `backup_exported`.

## Acceptance verification status

The verified local `qa-acceptance` branch at `d040072` contains these changes and passed the 73-test suite and build. Vercel independently reported the same Git revision on its existing production alias. This task performed no production backup export, media recovery request, restore, deployment or acceptance write. The clean-device exercise and separate empty Atlas restore database remain pending provider setup, cleanup readback and write approval. [Acceptance environment](ACCEPTANCE_ENVIRONMENT.md)

The localhost-first test opened the demo Backup page, generated a JSON download, changed the local fixture shop name, and restored the file through the same page in jsdom. It verified the original settings, sales and payments after restore. This covers the seeded demo and mocked download surface. The image-byte and rollback tests remain repository fixtures. Still run a real-browser portable backup on a disposable profile and the approved connected clean-cache and Atlas recovery drills before handover. [Client acceptance checklist](TESTING.md#client-acceptance-checklist)

## Disposable practical QA backup

Import the [practical QA fixture](fixtures/practical-qa.json) through **Backup & restore → Restore from JSON** only in the separate localhost demo profile. It contains test-labelled products, customers, employee and repair records, and consistent simulated cash and credit invoices with their payment and stock records. Re-importing resets that local demo to its starting state. The isolated UI regression verified fixture import, historical record preservation, and receipt readback. It contains no credentials or live data. Use a newly exported demo backup for the separate round-trip check. [Practical QA steps](TESTING.md#practical-qa-fixtures-and-hardware--2026-12-15)

## Category hierarchy in JSON

Portable v4 JSON carries each child’s optional `parentId` and keeps products linked by their existing category ID field. The current importer accepts flat older backups and validates new hierarchy links before restoring images or replacing browser data. Use the compatible release for hierarchical backups. [Rollback procedure](DATABASE_MIGRATION.md#optional-parent-category-reference)

## Restore and rollback

Demo restore accepts older supported backup schemas. It validates embedded data URLs and decodes them locally with no provider request. Once all media is valid, it stores the image bytes in one IndexedDB transaction, remaps image IDs throughout settings, products and historical invoice snapshots, and retains existing cloud metadata. Historical business values and payment records are preserved. If the subsequent database save fails, it removes only the new local blobs in one rollback transaction.

Hosted connected mode exposes download. Rehearse Atlas recovery in the proposed empty `gunam_pos_acceptance_restore_test` database after approval. The existing migration utility strips the embedded `mediaBackup` payload and rejects referenced local-only assets, so verify access to the retained cloud assets separately. Check the restored revision, sales and credit totals, stock and image references. A clean-device connected export, real browser restore, and Atlas recovery rehearsal remain open. [Acceptance environment proposal](ACCEPTANCE_ENVIRONMENT.md)

## Purchasing workspace recovery

The portable export blocks when a workspace has supplier purchases because its current format does not cover supplier ledgers and restricted seller records. The legacy Atlas import rejects snapshots containing purchase-linked units or movements. Existing workspace backup compatibility remains in scope for the existing format. Define and verify a complete authorized supplier-ledger and restricted-evidence recovery procedure before production posting.
