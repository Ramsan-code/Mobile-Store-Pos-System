# Atlas development API

## Warranty Claims v1

The existing POST /api/atlas endpoint has warranty:v1:lookup, list, detail, receipt, verification and write actions. Owner and Manager reads are separate from authorized protected decisions. Hosted writes remain disabled pending release approval. [Endpoint details](../QA_REPORTS/warranty-claims/04_DATABASE_API.md)

## Phone Leasing v1

Owner-only `lease:v1:list`, `detail`, `create`, `pay` and `reverse` actions use the existing `POST /api/atlas` endpoint. List accepts exact customer ID, date range, text search, status and 10, 25 or 50 rows. Write commands use a stable UUID, explicit input fields and the expected workspace revision. The handlers derive roles from the verified profile and use the existing transaction and request records. Hosted posting is disabled. Local verification uses an explicitly opted-in loopback test handler.

## Finance v1

Owner-only POST actions are `finance:v1:session`, `page`, `create` and `edit`. Session returns the shop root and party directory. Page validates an inclusive Colombo date range, exact person key, filters and 10, 25 or 50 rows. It returns the exact count, page, revision and complete filtered totals. Subsequent pages and CSV export use the initial revision. Create requires a stable ID, whole positive LKR and the expected shop revision. Edit accepts category, description, reference and notes for manual entries. Transaction date, method, person and amount remain immutable. Finance requests use a 16 KiB limit. Read responses use a 1 MiB limit. [Local API evidence](../QA_REPORTS/finance-enhancement/README.md)

## Phase 09B Stage B

Stage B adds authenticated `history:v1:session`, `sales`, `payments`, `invoice`, `customers` and `units` actions on the Atlas endpoint. The request cap is 256 KiB and response cap is 1 MiB. History cursors bind the workspace revision, identity and filter. Legacy actions are retained. [Evidence](../QA_REPORTS/bounded-workspace/stage-b/02_API_CONTRACTS.md)

## Phase 09B Stage A

Authenticated `counter:v1:bootstrap`, `counter:v1:page`, `counter:v1:checkout` and `counter:v1:lookup` use bounded counter DTOs. The routine JSON command and reply limits are 256 KiB and 1 MiB. Legacy endpoints remain for rollback and out-of-scope views. [Evidence](../QA_REPORTS/bounded-workspace/02_API_CONTRACTS.md)

## Firebase API

Firebase mode requires an exact allowed origin and Firebase ID bearer token. The development actions listed below accept the same payloads with additional profile-based authorization. `read` returns the role projection, `save` only commits authorized changes, and checkout results and lookup are scoped. The optional `X-POS-Expected-Role` lets the browser detect a changed server role. It confers no permissions.

- `X-Atlas-Action: account:session` returns the caller's public profile and records the verified Firebase sign-in time.
- `account:list` returns profiles and recent audit events for the owner.
- `account:create` and `account:edit` accept allowed employee account fields. `account:disable`, `account:activate`, and `account:reset` accept an employee Firebase UID. All require an owner.
- `backup` returns a full business snapshot to the Owner with the configured non-secret `backupMediaCloud` when present. The API audits `backup_snapshot_issued`. The browser uses the cloud name to scope media recovery and omits it from the JSON download. Hosted restore is closed pending an independently authorized import.
- `POST /api/cloudinary` in Firebase mode accepts only the existing signed-upload flow using `X-Media-Action: upload`, the purpose header, and bounded image bytes. The server authorizes purpose and stores an upload receipt and audit event before returning delivery metadata.

An unsigned, expired or revoked token receives 401. A disabled or unauthorized user, denied operation, or wrong origin receives 403. Invalid operations or configuration failures return sanitized errors. See [RBAC](RBAC.md).

Use `POST /api/atlas` with the same-origin development bearer token and an `X-Atlas-Action` header. Writes accept up to 4 MiB of JSON.

- **read** loads a consistent initialized workspace snapshot.
- **save** validates the supplied v4 snapshot against the current shop revision and writes the changed records.
- **checkout** accepts the revision, UUID idempotency key, product/unit IDs and quantities, customer ID, method, discount and payment. It computes and commits a sale and returns the updated workspace and receipt.
- **lookup_checkout** accepts an idempotency key and returns the recorded receipt for a previously committed checkout.

Errors use a short code with no database connection details. A conflict returns 409 and requires a refresh. A missing workspace returns 404. Invalid changes return 422. Database unavailability returns 503. With Firebase API mode disabled, hosted requests return 403 before a MongoDB connection is opened.
