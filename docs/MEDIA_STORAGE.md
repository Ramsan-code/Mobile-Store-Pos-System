# Media storage

The IndexedDB database `mobile-store-pos-media` uses one object store, `images`. The existing schema v4 database in LocalStorage holds metadata and references. Images load asynchronously from blob URLs that are released on image changes and unmount. Missing files fall back to the bundled brand art or product icons.

Uploads accept JPG/JPEG, PNG and WebP up to 10 MB. Validation checks the file signature and decodes the image. Very large decoded images are rejected. Oversized dimensions are reduced proportionally to 1920 px for backgrounds and 1000 px for other images. Resized files use WebP and preserve transparency. Upload, decode and storage errors appear beside the relevant field.

Replacement creates a new immutable image ID. Removing an image clears the current reference. Previously committed blobs are retained so historical invoices, older tabs and same-browser backups can still load them. Cancelled drafts discard their newly staged blobs when the editor closes normally. Long-running demos can accumulate retained files. Clearing browser site data also erases the associated business records.

JSON export embeds all currently referenced blobs, including historical invoice logos, and includes their metadata. JSON restore validates images, stages fresh IDs, updates references, then saves the restored database. The same-browser backup references the same retained local files. Download a JSON backup to move records and photos to another browser or origin. Display preferences are local to each browser profile.

The protected development adapter can sync saved media to Cloudinary. It records sync status, the Cloudinary public ID and the HTTPS delivery URL alongside the original local key. Local images remain the primary rendering source. Remote copies are retained when an image is replaced or removed. The Owner backup can recover missing IndexedDB image bytes from validated original delivery URLs in the configured Cloudinary environment. See [Cloudinary](CLOUDINARY.md) and [Backup and Restore](BACKUP_RESTORE.md).

## Product image delivery

Products, Inventory and POS use lazy thumbnails that contain the whole image. Opening a preview loads a separate larger image and uses a scrollable 100–300% zoom surface. The product editor can preview a staged local image before saving.

The browser prefers existing IndexedDB bytes. For canonical Cloudinary product references it uses a 160 px longest-edge limit on thumbnails and a 1600 px limit on previews, with automatic quality and format. The viewer attempts the original verified URL if the preview rendition fails. Previously stored noncanonical links keep their delivery paths. Stored references, upload limits and portable backup behavior remain compatible. [Cloudinary optimization](https://cloudinary.com/documentation/image_optimization)

## Atlas metadata

Atlas stores media metadata and Cloudinary delivery references. IndexedDB remains the local image cache. A local-only blob can be viewed on its original device until approved cloud sync completes. Migration requires shared Cloudinary references for images in use.

A browser-side receipt preserves validated Cloudinary delivery metadata between a successful provider upload and a confirmed record save. Retrying reuses the receipt. Existing photos remain referenced until a confirmed update.

Provider denial leaves IndexedDB images available. Replacements use a new Cloudinary asset and update the saved reference. Cloudinary deletion rights should be limited to the test namespace for diagnostic cleanup.

The folder authorization script configures Cloudinary access independently of the app. It leaves IndexedDB and existing image references untouched. A separate diagnostic key controls cleanup in the isolated test folder.

New signed uploads use the existing Cloudinary `gunam-mobile` API paths. Existing `kunam-mobiles` public IDs and URLs remain readable. No stored references or IndexedDB images were changed.

## Post-grant verification on 2026-12-08

Cloudinary returned direct Contributor grants for all four media destinations. Live application uploads and IndexedDB image reload persistence remain unverified in this run. See the [post-grant verification](CLOUD_INTEGRATION_TEST.md#post-grant-verification-on-2026-12-08).

## Manual POS image upload verification on 2026-12-09

Pick an image and save the parent settings or product form to keep it on the device. The panel identifies local saves, Cloudinary uploads with a local reference, and uploads linked through Atlas. The signed upload queue remains active across development workspace routes. After a database link error, reconnect after reloading the records to reuse the retained receipt.
