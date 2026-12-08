# Cloudinary image integration

The POS saves approved shop logos, background photos, product photos and invoice logos to IndexedDB first. The development server can send a second copy to Cloudinary. Existing business data stays in LocalStorage.

## Protected local setup

1. Rotate any Cloudinary secret previously shared. Use a development Cloudinary product environment with dynamic folders.
2. Copy `.env.example` to `.env.local`. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to the new development credentials. Create `CLOUDINARY_DEV_TOKEN` with a password generator or `node -p "require('node:crypto').randomBytes(32).toString('hex')"`.
3. Start `npm run dev -- --host 127.0.0.1`. Open the URL from that machine. Avoid tunneling or exposing this development server.
4. Open **Settings → Cloud image sync**. Enter the development token. This local token is distinct from the Cloudinary API secret. Save an image through the usual editor or click **Sync image** beside a saved image.

The local token is held in browser memory. Refreshing the page or switching demo profiles clears the session. Approved assets are delivered via public Cloudinary image links. Only sync images approved for that purpose.

## Server behavior

The handler checks same-origin requests, a loopback connection, token authorization, and a 24-request-per-minute process-local rate limit. It limits cloud uploads to 4 MiB, checks permitted formats and file signatures, selects the folder, and signs the Cloudinary request on the server. The browser sees upload status and sanitized asset metadata.

The server uses immutable public IDs derived from the image bytes and category. It disables overwrites so interrupted uploads can retry the same asset. Folders are `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products` and `gunam-mobile/invoices`.

## Hosted deployment and future work

The Vercel entry returns 403 for cloud writes. Adding env values alone leaves it disabled. Keep the development token off Vercel. A future authenticated deployment will use the three Cloudinary variables as server-only Vercel environment variables, verify administrator permissions on the server, enforce durable rate limits, and check references before purging retired assets.

Replacing an image uploads a new immutable asset. Removing it from the POS detaches the current reference. Permanent remote deletion is blocked until a server-side inventory can prove that no invoice, backup, or other client references an asset.

[Cloudinary signed REST uploads](https://cloudinary.com/documentation/upload_images) · [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js)

## Atlas workspace

Atlas mode stores Cloudinary metadata through the protected database API. Authorization for Cloudinary remains a separate loopback development session. Hosted Cloudinary production writes and permanent deletion still require server-side identity and reference checks.

Local authorization verifies the provider credentials before enabling sync. The first integration audit recorded HTTP 401. See the follow-up verification below for the current result.

## Follow-up verification

The configured cloud name contained whitespace. The current key and secret passed the read-only provider check after setting the exact product environment slug. Signed uploads still return HTTP 403, including a minimal signed request. Review Upload API permissions and product-environment upload policies in Cloudinary before rerunning. The POS reports a sanitized signed-upload denial and keeps the local image available. [Cloudinary API key permissions](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials)

### Rotated credentials retest

The rotated key authenticates successfully. Cloudinary still denies the asset **create** action for signed uploads with HTTP 403. Review the development key’s Create permission on the intended folders, including the isolated diagnostic folder, or use a key with the appropriate development scope. Keep signed uploads and hosted API protection in place. [Cloudinary permission policies](https://cloudinary.com/documentation/permissions_custom_policies)

## Upload permission audit

The configured development key returned HTTP 200 from the asset-listing and product-configuration APIs. The environment reports **dynamic folders**. The POS sends a signed `asset_folder` and an explicit matching `public_id` path with a content hash and `overwrite=false`. It sends neither the legacy `folder` parameter nor a named `upload_preset`. The preset listing was readable and showed one entry. This does not establish the environment's default preset behavior. The prior minimal signed probe also failed, and the provider explicitly named the missing asset `create` action.

The configured key could list root folders, but the requested POS root and branding folder returned 404. This does not establish whether the folders are absent or hidden from the key. No effective folder assignments or live Update/Delete authority could be verified with these reads.

1. In Cloudinary Console, select the same product environment and open **Settings → API Keys**. Locate the development key and verify its role. In the Media Library, check whether the intended folders exist using an administrator account.
2. Have an administrator grant the API key **Contributor** on the intended POS image folders for asset read and create. Apply API-key folder roles through the Cloudinary Admin API's `folder_operations` endpoint. The Console can assign folder roles to people and groups. An administrator should create missing folders before assigning permissions.
3. For the isolated `gunam-mobile/integration-tests` folder, grant the diagnostic key permission to create, read, and delete its disposable assets. **Manager** scoped to that folder is the system folder role covering cleanup. The POS replaces an image by uploading a new immutable ID and updating its MongoDB reference, so routine replacement does not require Cloudinary Update or Delete on client folders. If an in-place asset-edit operation is separately needed, Cloudinary’s **Editor** role includes Update.
4. After the permission assignment, run `npm run test:cloud`, `npm run test:integration`, and `npm run build`. Require live upload, retrieval, replacement, MongoDB reference readback, and cleanup before reporting success.

Application folder paths are `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products`, and `gunam-mobile/invoices`.

[Cloudinary folder roles](https://cloudinary.com/documentation/permissions_system_roles_policies#folder_roles) · [Admin API folder operations](https://cloudinary.com/documentation/admin_api#folder_operations) · [Dynamic folder integration rules](https://cloudinary.com/documentation/folder_modes_in_integrations)

## One-time folder authorization

Use Node 24. The script reads the application key from the ignored POS environment. Its default mode is read-only and prints visible folder paths, available external IDs, and recognizable assignments for the selected keys. Missing entries are reported as unconfirmed because Cloudinary filters folder visibility. The latest read-only audit verified the existing `gunam-mobile` root and all five destination IDs. Leave the existing roots untouched.

Keep the administrator and diagnostic credentials in separate files outside the project. Create the files locally before editing them.

```sh
umask 077
mkdir -p "$HOME/.config/kunam-pos"
touch "$HOME/.config/kunam-pos/cloudinary-admin.env" "$HOME/.config/kunam-pos/cloudinary-diagnostic.env"
chmod 600 "$HOME/.config/kunam-pos/cloudinary-admin.env" "$HOME/.config/kunam-pos/cloudinary-diagnostic.env"
```

In `cloudinary-admin.env`, set `CLOUDINARY_ADMIN_CLOUD_NAME`, `CLOUDINARY_ADMIN_API_KEY`, and `CLOUDINARY_ADMIN_API_SECRET` for a separate administrator key in the same Cloudinary product environment. In `cloudinary-diagnostic.env`, set `CLOUDINARY_DIAGNOSTIC_CLOUD_NAME`, `CLOUDINARY_DIAGNOSTIC_API_KEY`, and `CLOUDINARY_DIAGNOSTIC_API_SECRET` for a third key in that environment. Use a diagnostic key with no broader existing grants. Keep both files out of Vercel, Git and chat.

From the repository root, preview the configuration:

```sh
node scripts/cloudinary-folders.mjs \
  --admin-env="$HOME/.config/kunam-pos/cloudinary-admin.env" \
  --diagnostic-env="$HOME/.config/kunam-pos/cloudinary-diagnostic.env"
```

After developer approval, repeat with `--apply`. The script checks dynamic folder mode, requires every existing case-sensitive path to be visible, reads folder external IDs, adds Contributor on the four application folders and Manager for the separate diagnostic key only on `gunam-mobile/integration-tests`. It verifies assignments with readback and leaves other roles in place. Review any pre-existing wider roles separately. A partially completed run can be reviewed with a dry run before repeating. Any missing or unreadable folder halts apply before assignments begin. The script has no folder creation, rename, move or deletion operation.

Contributor includes viewing and creating assets. App replacement writes a new signed asset and updates its database reference. Manager is restricted to the diagnostic folder so integration cleanup has delete authority there. [Cloudinary folder roles](https://cloudinary.com/documentation/permissions_system_roles_policies#folder_roles) · [Cloudinary Admin API folder operations](https://cloudinary.com/documentation/admin_api#folder_operations)

After approval and verified assignments, run:

```sh
npm run test:cloud
npm run test:integration -- --diagnostic-env="$HOME/.config/kunam-pos/cloudinary-diagnostic.env"
npm run build
```

The health command authenticates the application key. The combined test uses the separate diagnostic key for signed disposable upload, retrieval, replacement and cleanup. Its Atlas record is isolated in the existing development test collection. A combined test pass verifies that diagnostic path. The approved application folder grant is verified separately by Admin API readback. Hosted writes require trusted server authorization before they can be tested.


## Verified API folder paths

The Cloudinary Admin API returned lowercase paths and lowercase names for `gunam-mobile/invoices` and `gunam-mobile/integration-tests`. Use those API paths for signed uploads, cleanup, and role lookup. The application folder assignments are prepared for `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products`, and `gunam-mobile/invoices`. Diagnostic Manager access is limited to `gunam-mobile/integration-tests`.

New uploads use the centralized folder configuration. Delivery validation still accepts previously saved `kunam-mobiles` image references. Existing public IDs, URLs, and Atlas records require no migration.

## Application-key probe prerequisite

A controlled application-key upload against the verified test path requires an independently authorized cleanup key. The standard combined test uploads with the diagnostic key, which verifies that key’s lifecycle. The latest preview showed no application-key folder assignments. Do not apply the proposed Contributor roles until developer approval. See [final verification](CLOUD_INTEGRATION_TEST.md#final-upload-safety-check-on-2026-12-08).
