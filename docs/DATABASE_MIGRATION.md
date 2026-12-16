# Database migration

Choose this workflow before empty initialization when recovering an approved backup. The migration command protects an existing shop settings root from replacement. For a new workspace with no business records, use [Database Initialization](DATABASE_INITIALIZATION.md).

1. Export and retain the browser JSON backup and a separate recovery copy. Use a v4 file from the current app.
2. Sync any referenced images to the approved Cloudinary development environment first. Dry runs reject local-only image references because another device could not display those images. The original backup retains image bytes.
3. Preview the counts, sales minor-unit total, credit balance and stock quantity.

   ```bash
   node scripts/atlas-migrate.mjs /path/to/approved-backup.json
   ```

4. To import approved records into an empty development database, configure a development `MONGODB_DB` and run:

   ```bash
   node --env-file=.env scripts/atlas-migrate.mjs /path/to/approved-backup.json --apply-dev
   ```

   For disposable test environments only, use `--allow-demo` if intentionally importing the bundled demo. An existing initialized database is protected from replacement. Repeating an identical source returns the recorded migration result.

The import preserves IDs, prices, receipt details, balances, stock and collection contents, then reads the records back inside the transaction before commit. The migration marker records the source digest and counts. Failed transactions roll back. The browser's original data remains untouched. Retain the source file and use a fresh development database for another migration attempt. For production recovery, verify the Atlas plan's backup coverage and rehearse restoration into a separate database before approving migration.


## Optional parent category reference

The updated v4 reader and writer accept existing flat snapshots. Roll out the compatible API and UI together after isolated acceptance. Existing workspaces require no data migration, new index or product reassignment. Existing flat categories behave as roots. Export an approved snapshot before enabling hierarchy edits and rehearse its readback in an isolated workspace.

Before any child is saved, the previous release can read the unchanged flat data. Once child records contain `parentId`, keep the compatible server validator deployed if reverting the frontend. The previous server rejects that field on writes and imports. For a full rollback after hierarchy use, first take a fresh backup. In an isolated copy, remove only `parentId` from category records to produce flat categories. Preserve every category ID, product reference, revision lineage, sale, payment and stock record. Validate the flat copy with the previous server and compare record counts and IDs. A live rollback requires separate owner authorization and a reviewed transaction for the exact category metadata. Restoring an earlier full backup over newer live sales would discard those sales.
