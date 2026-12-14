# Environment configuration

## Firebase mode

Use the existing ignored `.env`. The web build reads `VITE_POS_AUTH_MODE` and the six public Firebase web config values in `.env.example`. APIs independently require `POS_AUTH_MODE=firebase`, a matching Firebase Admin project, service account identity and private key, and an explicit `MONGODB_DB`. Hosted mode also requires `POS_ALLOWED_ORIGIN` set to the exact HTTPS origin without a trailing slash. Local Firebase testing uses same-origin loopback requests. The server uses the public Firebase web API key for employee reset emails. Keep development tokens local and all existing Atlas and Cloudinary credentials unchanged. See [Firebase setup](FIREBASE.md).

Use the `client_email` associated with the configured private key from the same service-account credential. If the OAuth credential is rejected, use the read-only Owner identity check in [User management](USER_MANAGEMENT.md) after correcting the pairing and restarting the local server.

The configuration below describes the earlier loopback development workspace and remains applicable to that mode.

Use Node 24. Keep server credentials in an ignored environment file or the host secret manager. `.env.example` contains placeholders.

- `MONGODB_URI` is the Atlas driver connection string.
- `MONGODB_DB` is the database name. The protected workspace and migration writer require an explicit name ending in `_dev`, `_staging`, or `_test`, with an optional identifying suffix.
- `MONGODB_DEV_TOKEN` is an independent random string of at least 32 characters generated for loopback development. Never add it to Vercel or frontend environment variables.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` and the separate development token remain configured as described in [Cloudinary](CLOUDINARY.md).

Start `npm run dev -- --host 127.0.0.1` with the values loaded in the server environment. Select **Open Atlas workspace** in Settings or open `/?mode=atlas`. Use the development token at the prompt. The token is cleared on refresh and is separate from Atlas database credentials.

Verify the effective values with `npm run test:cloud`. This reports their presence and connectivity without showing values. Run Node 24.

Set `CLOUDINARY_CLOUD_NAME` to the product environment slug from the Cloudinary API Keys page. A product display name with spaces is invalid. Provider authentication success and signed upload permission are separate checks. The final audit found no conflicting development-file or shell Cloudinary overrides.

The existing ignored `.env` is sufficient for normal POS operation. Use temporary local credentials for one-time administration and keep them out of Vercel.
