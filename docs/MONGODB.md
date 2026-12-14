# MongoDB Atlas

## Firebase mode

The server locates the active shop profile by verified Firebase UID and serves a role-filtered workspace from the same Atlas business collections. Configure an explicit `MONGODB_DB`. The one-time owner utility creates Firebase profile indexes and commits the initial owner profile. It leaves business initialization and migration to the existing approved workflow. A connection failure blocks the authenticated workspace or the affected operation. See [Database](DATABASE.md) and [User management](USER_MANAGEMENT.md).

The official MongoDB Node driver runs on the server. A pooled client uses bounded connection selection and operation timeouts. The protected Atlas development workspace reads and writes its own database. The browser demo remains a separate mode. An Atlas error leaves the workspace disconnected.

The release candidate uses patched driver 7.10.0 on Node 24. The upgrade passed an authenticated Atlas ping and Owner workspace read, plus real repository settings transactions on a disposable replica set. See [Testing](TESTING.md#patched-mongodb-driver-preview-readiness--2026-12-14).

The server uses the existing v4 model. One settings document carries the schema version, shop settings and revision. Other collections use the existing record ID as MongoDB's string `_id` and retain the v4 record in a validated envelope. Sales lines and invoice branding are embedded in each sale. Credit repayments use payments and customer balances. Prices, costs, discounts and money amounts are written as BSON Decimal128. Checkout computes in integer cents.

The setup utility creates shop settings, users, categories, media, employees, customers, suppliers, products, stock units and movements, sales, payments, returns storage, finance entries, repairs, reloads, salary payments, audit logs, checkout requests and migration records. Partial unique indexes cover nonempty normalized barcode, SKU, IMEI, username and invoice number. Additional indexes cover sale date, customer payment date and per-product movement date. Collection creation and runtime writes are separate.

For a new Firebase-managed development workspace, use the read-only `npm run db:init` preview. With explicit approval, `npm run db:init -- --apply` adds the auth and media receipt infrastructure and writes the shop settings root in a transaction. Existing business data without a root blocks apply. See [Database Initialization](DATABASE_INITIALIZATION.md).

See [Environment](ENVIRONMENT.md), [Migration](DATABASE_MIGRATION.md), and [Authentication](AUTHENTICATION.md). Only the live Atlas connection ping was performed against the supplied cluster. Collection setup and transactions were exercised on a disposable loopback MongoDB replica set.

The isolated live CRUD probe passed create, read, update, delete and absence verification in the development database. See [Cloud audit](CLOUD_INTEGRATION_TEST.md).

The final independent live CRUD run passed again in the configured development database. The isolated record was verified absent after cleanup. The combined run authenticated to Atlas and Cloudinary and stopped when Cloudinary rejected the signed upload.

The read-only check and a separate live development CRUD run passed following Cloudinary credential rotation. The test record was verified absent after cleanup. The combined test stopped before its MongoDB write.

## Post-grant verification on 2026-12-08

Atlas server selection timed out in the health, integration and standalone MongoDB diagnostic runs. Isolated CRUD and live image reference persistence were blocked during this verification.

## Manual POS image upload verification on 2026-12-09

The previous timeout did not reproduce. Three SRV targets resolved and accepted TLS. The standalone diagnostic verified isolated CRUD and cleanup. The combined run reached Atlas and stopped at the Cloudinary cleanup preflight before linking images. See [manual upload verification](CLOUD_INTEGRATION_TEST.md#manual-pos-image-upload-verification-on-2026-12-09).

## Owner connectivity check on 2026-12-14

The local Atlas URI and explicit development database were accepted. DNS, TCP, TLS 1.2 and TLS 1.3 passed for all three nodes. Authenticated ping and isolated CRUD passed. The earlier server selection timeout did not recur, and the previous network failure could not be attributed to a specific Atlas access-list change. The verified Owner profile was linked and read back. The workspace read returned `uninitialized`. Atlas had none of the 18 business collections, no shop settings root, and no migration record in this target.
