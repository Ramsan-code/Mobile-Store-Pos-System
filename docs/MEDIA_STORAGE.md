# Media storage

The IndexedDB database `mobile-store-pos-media` uses one object store, `images`. The existing schema v4 database in LocalStorage holds metadata and references. Images load asynchronously from blob URLs that are released on image changes and unmount. Missing files fall back to the bundled brand art or product icons.

Uploads accept JPG/JPEG, PNG and WebP up to 10 MB. Validation checks the file signature and decodes the image. Very large decoded images are rejected. Oversized dimensions are reduced proportionally to 1920 px for backgrounds and 1000 px for other images. Resized files use WebP and preserve transparency. Upload, decode and storage errors appear beside the relevant field.

Replacement creates a new immutable image ID. Removing an image clears the current reference. Previously committed blobs are retained so historical invoices, older tabs and same-browser backups can still load them. Cancelled drafts discard their newly staged blobs when the editor closes normally. Long-running demos can accumulate retained files. Clearing browser site data also erases the associated business records.

JSON export embeds all currently referenced blobs, including historical invoice logos, and includes their metadata. JSON restore validates images, stages fresh IDs, updates references, then saves the restored database. The same-browser backup references the same retained local files. Download a JSON backup to move records and photos to another browser or origin. Display preferences are local to each browser profile.

The protected development adapter can sync saved media to Cloudinary. It records sync status, the Cloudinary public ID and the HTTPS delivery URL alongside the original local key. Local images remain the primary rendering source. Remote copies are retained when an image is replaced or removed. See [Cloudinary](CLOUDINARY.md) and [Backup and Restore](BACKUP_RESTORE.md).

## Atlas metadata

Atlas stores media metadata and Cloudinary delivery references. IndexedDB remains the local image cache. A local-only blob can be viewed on its original device until approved cloud sync completes. Migration requires shared Cloudinary references for images in use.

A browser-side receipt preserves validated Cloudinary delivery metadata between a successful provider upload and a confirmed record save. Retrying reuses the receipt. Existing photos remain referenced until a confirmed update.

Provider denial leaves IndexedDB images available. Replacements use a new Cloudinary asset and update the saved reference. Cloudinary deletion rights should be limited to the test namespace for diagnostic cleanup.

The folder authorization script configures Cloudinary access independently of the app. It leaves IndexedDB and existing image references untouched. A separate diagnostic key controls cleanup in the isolated test folder.

New signed uploads use the existing Cloudinary `gunam-mobile` API paths. Existing `kunam-mobiles` public IDs and URLs remain readable. No stored references or IndexedDB images were changed.
