# Backup and restore

Use **Backup & restore → Download backup** for a portable JSON file. It includes business settings, image metadata, sync state, Cloudinary IDs and URLs where present, and the local image bytes for every referenced image, including historical invoice logos. If a local image is missing, export reports an error so an incomplete media backup cannot be mistaken for a complete one.

Restore validates and writes the embedded images into IndexedDB, then updates business references to the restored IDs. Cloud metadata is retained. Restore requires no Cloudinary write access and does not sync new copies of already-synced assets. Older supported backup schemas still import. Credentials and development tokens are excluded. Treat backup files as private shop records.

A same-browser copy uses the existing image store. Download a portable JSON backup before moving to another browser profile or origin.

## Atlas export and recovery

The Atlas development owner can export the loaded workspace using the existing image-inclusive JSON export. Referenced image bytes must be present locally for a portable media backup. Atlas restores use the controlled migration utility into an empty development database. Atlas plan backup and point-in-time recovery capabilities still need account-level verification.
