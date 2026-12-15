# Cloudinary image integration

## Firebase-authorized uploads

In explicitly enabled Firebase mode, the API verifies the caller's active Atlas profile and purpose permission. Owners may use all four existing destinations. Managers may use the product destination. Cashiers have no upload permission. Server signatures, formatted byte checks, immutable public IDs, folder allowlist and asset-retention policy still apply. An accepted provider response creates an Atlas receipt and audit event. New or changed hybrid references must match such a receipt. Existing stored references remain readable. The earlier loopback token setup below applies to demo development. Hosted authorization and all four live controls still need verification with approved credentials and verified diagnostic cleanup authority.

The POS saves approved shop logos, background photos, product photos and invoice logos to IndexedDB first. The development server can send a second copy to Cloudinary. Existing business data stays in LocalStorage.

## Protected local setup

1. Rotate any Cloudinary secret previously shared. Use a development Cloudinary product environment with dynamic folders.
2. Use the existing ignored `.env` and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to the new development credentials. Create `CLOUDINARY_DEV_TOKEN` with a password generator or `node -p "require('node:crypto').randomBytes(32).toString('hex')"`.
3. Start `npm run dev -- --host 127.0.0.1`. Open the URL from that machine. Avoid tunneling or exposing this development server.
4. Open **Settings → Cloud image sync**. Enter the development token. This local token is distinct from the Cloudinary API secret. Save an image through the usual editor or click **Sync image** beside a saved image.

The local token is held in browser memory. Refreshing the page or switching demo profiles clears the session. Approved assets are delivered via public Cloudinary image links. Only sync images approved for that purpose.

## Server behavior

The handler checks same-origin requests, a loopback connection, token authorization, and a 24-request-per-minute process-local rate limit. It limits cloud uploads to 4 MiB, checks permitted formats and file signatures, selects the folder, and signs the Cloudinary request on the server. The browser sees upload status and sanitized asset metadata.

The server uses immutable public IDs derived from the image bytes and category. It disables overwrites so interrupted uploads can retry the same asset. Folders are `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products` and `gunam-mobile/invoices`.

## Hosted deployment and future work

The Vercel entry returns 403 unless Firebase API mode is explicitly enabled. Keep the development token off Vercel. Use the three Cloudinary variables as server-only Vercel environment variables. Durable rate limiting and an authorized asset cleanup workflow remain follow-up work.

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
3. For the isolated `gunam-mobile/integration-tests` folder, grant the selected test key permission to create, read, and delete its disposable assets. **Manager** scoped to that folder is the system folder role covering cleanup. The POS replaces an image by uploading a new immutable ID and updating its MongoDB reference, so routine replacement does not require Cloudinary Update or Delete on client folders. If an in-place asset-edit operation is separately needed, Cloudinary’s **Editor** role includes Update.
4. After the permission assignment, run `npm run test:cloud`, `npm run test:integration`, and `npm run build`. Require live upload, retrieval, replacement, MongoDB reference readback, and cleanup before reporting success.

Application folder paths are `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products`, and `gunam-mobile/invoices`.

[Cloudinary folder roles](https://cloudinary.com/documentation/permissions_system_roles_policies#folder_roles) · [Admin API folder operations](https://cloudinary.com/documentation/admin_api#folder_operations) · [Dynamic folder integration rules](https://cloudinary.com/documentation/folder_modes_in_integrations)

## One-time folder authorization

Use Node 24. The script reads the application key from the ignored POS environment. Its default mode is read-only and prints visible folder paths, available external IDs, and recognizable assignments for the selected keys. Missing entries are reported as unconfirmed because Cloudinary filters folder visibility. The latest read-only audit verified the existing `gunam-mobile` root and all five destination IDs. Leave the existing roots untouched.

The application uses the existing ignored project `.env`, including `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and the local sync gate `CLOUDINARY_DEV_TOKEN`. Administrator and diagnostic credentials are optional and should stay out of the project environment and Vercel.

### One-time role change without a credential file

Ask a Cloudinary administrator to use a short-lived administrator credential from the same product environment. In Bash, use a subshell and hidden prompts so values stay out of command history and disappear when the subshell exits:

```bash
(
  read -r -p 'Cloud name: ' CLOUDINARY_ADMIN_CLOUD_NAME
  read -rs -p 'Administrator API key: ' CLOUDINARY_ADMIN_API_KEY; printf '\n'
  read -rs -p 'Administrator API secret: ' CLOUDINARY_ADMIN_API_SECRET; printf '\n'
  export CLOUDINARY_ADMIN_CLOUD_NAME CLOUDINARY_ADMIN_API_KEY CLOUDINARY_ADMIN_API_SECRET
  node scripts/cloudinary-folders.mjs
)
```

The script previews Contributor on the four existing application destinations. Have the developer approve those changes, then repeat the command with `--apply`. The script confirms the existing folder IDs and reads each role back. Contributor permits viewing and creating assets. The POS replaces an image by creating a new immutable asset and updating its link. Routine replacement does not require Delete on client folders. [Cloudinary folder roles](https://cloudinary.com/documentation/permissions_system_roles_policies#folder_roles) · [Cloudinary Admin API folder operations](https://cloudinary.com/documentation/admin_api#folder_operations)

### Disposable integration test

`npm run test:cloud` and the normal POS need only the existing configuration. `npm run test:integration` uses the existing key when it already has an explicit folder Manager role on `gunam-mobile/integration-tests`. The script checks that role before uploading and deletes only IDs generated by that invocation. The application does not need Manager for normal operation.

If the application key should stay limited to its four folders, an optional test-only key can be scoped to Manager on the diagnostic folder. Provide it using exported `CLOUDINARY_DIAGNOSTIC_CLOUD_NAME`, `CLOUDINARY_DIAGNOSTIC_API_KEY`, and `CLOUDINARY_DIAGNOSTIC_API_SECRET` in a short-lived local shell, or a protected file passed with `--diagnostic-env`. Protected files remain an option for both admin and diagnostics. Hosted writes require trusted server authorization.

## Verified API folder paths

The Cloudinary Admin API returned lowercase paths and lowercase names for `gunam-mobile/invoices` and `gunam-mobile/integration-tests`. Use those API paths for signed uploads, cleanup, and role lookup. The application folder assignments are prepared for `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products`, and `gunam-mobile/invoices`. Diagnostic Manager access is limited to `gunam-mobile/integration-tests`.

New uploads use the centralized folder configuration. Delivery validation still accepts previously saved `kunam-mobiles` image references. Existing public IDs, URLs, and Atlas records require no migration.

## Application-key probe prerequisite

A controlled application-key upload against the verified test path requires verified cleanup authority. A combined test run with the optional diagnostic key verifies only that key’s lifecycle. The initial preview showed no application-key folder assignments. Do not apply the proposed Contributor roles until developer approval. See [final verification](CLOUD_INTEGRATION_TEST.md#final-upload-safety-check-on-2026-12-08).

If a post-apply readback with the application key returns empty listings, rerun the administrator preview using hidden terminal prompts and compare its `Verified:` or `Planned:` lines against the intended key. Confirm cleanup before any disposable upload. A test-only key needs delete access only on `gunam-mobile/integration-tests`; use the existing temporary shell workflow and keep it out of Vercel.

### Assignment troubleshooting

Run the hidden-prompt administrator preview without `--apply`. Compare `Project .env application key fingerprint` with `Target application key fingerprint`; a different value signals an override or a different project directory. The preview labels administrator and application folder roles as direct or inherited. A successful apply requires both Cloudinary’s `success: true` flag and a matching role on readback. Save the sanitized output. If a write has already been attempted, reconcile that response before repeating it. [Cloudinary folder operations](https://cloudinary.com/documentation/admin_api#folder_operations)

## Post-grant verification on 2026-12-08

Application-key readback returned HTTP 200 and confirmed all four direct Contributor grants. The test folder resolved with no visible grant for the application key. The isolated diagnostic stopped before upload. See [post-grant verification](CLOUD_INTEGRATION_TEST.md#post-grant-verification-on-2026-12-08) for the folder-scoped cleanup grant and retest commands.

## Production verification on 2026-12-15

The live POS rejects cloud upload requests with missing or invalid credentials. A direct authenticated Cloudinary resource read also passed with the local application configuration. Cleanup authority for the diagnostic folder remained unverified. The four production file controls use their regular application folders. Establish exact test-asset cleanup and Atlas receipt and reference cleanup before using those controls in a live write test. [Production workflow evidence](CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15)

## Manual POS image upload verification on 2026-12-09

The file picker prepares an IndexedDB preview. A connected development session queues cloud upload after the record is saved and processes pending work across route changes. The server signs immutable asset IDs in the mapped folders. Live upload verification remains blocked by missing isolated cleanup authority. See [manual upload verification](CLOUD_INTEGRATION_TEST.md#manual-pos-image-upload-verification-on-2026-12-09).
