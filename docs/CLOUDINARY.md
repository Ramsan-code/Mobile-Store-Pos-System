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

The server uses immutable public IDs derived from the image bytes and category. It disables overwrites so interrupted uploads can retry the same asset. Folders are `kunam-mobiles/branding/logos`, `kunam-mobiles/branding/backgrounds`, `kunam-mobiles/products` and `kunam-mobiles/invoices`.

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
