# Backup and restore

Use **Backup & restore → Download backup** for a portable JSON file. It includes business settings, image metadata, sync state, Cloudinary IDs and URLs where present, and the local image bytes for every referenced image, including historical invoice logos. If a local image is missing, export reports an error so an incomplete media backup cannot be mistaken for a complete one.

Restore validates and writes the embedded images into IndexedDB, then updates business references to the restored IDs. Cloud metadata is retained. Restore requires no Cloudinary write access and does not sync new copies of already-synced assets. Older supported backup schemas still import. Credentials and development tokens are excluded. Treat backup files as private shop records.

A same-browser copy uses the existing image store. Download a portable JSON backup before moving to another browser profile or origin.

## Connected export acceptance

The hosted Owner export requests the server workspace, records `backup_exported` in the audit collection and then packs images from the browser's IndexedDB. A 2026-12-15 fixture confirmed that a synced Cloudinary reference with a delivery URL cannot satisfy the packer when the browser lacks the blob. It returns a missing-image error and makes no network request. A separate fixture with local bytes verified JSON packing and media reference validation. Mock browser-storage restore verified image ID remapping, Cloudinary metadata retention and staged-blob rollback on invalid media. A clean-device export and an end-to-end restore remain open handover checks.

Hosted connected mode exposes download. Restore is a controlled exercise into the proposed empty `gunam_pos_acceptance_restore_test` database after approval. The seed dry run validated data structure only. The migration tool strips the embedded `mediaBackup` payload and rejects referenced local-only assets, so validate how the media will be delivered or recovered before using the restored workspace. Check the restored revision, sales and credit totals, stock and image references in isolation. [Acceptance environment proposal](ACCEPTANCE_ENVIRONMENT.md)

## Atlas export and recovery

The Atlas development owner can export the loaded workspace using the existing image-inclusive JSON export. Referenced image bytes must be present locally for a portable media backup. Atlas restores use the controlled migration utility into an empty development database. Atlas plan backup and point-in-time recovery capabilities still need account-level verification.
