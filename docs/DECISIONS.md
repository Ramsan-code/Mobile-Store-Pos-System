# Decisions

## Retain Vercel for the single shop

The owner retained the existing Vercel/GitHub deployment and React/Vite, Node 24, Atlas, Firebase Auth and Cloudinary. One-seat Pro is the proposed commercial tier, subject to separate approval. Static IPs, private networking, alternate hosting and a dedicated hosted QA deployment are deferred. Use a clean localhost demo for feature checks and the same localhost app with approved test-only bindings for connected image, authorization and recovery checks. This supersedes the prior recommendation to evaluate a new production host.

## Cost-optimized hosting and isolated acceptance

Keep the current React/Vite, Node 24, Firebase, Atlas and Cloudinary boundaries. A Bangalore or Singapore DigitalOcean VM is the low-cost fixed-IPv4 production candidate when an operator can maintain it. Render paid compute with approved shared ranges and Railway Pro with static egress are managed alternatives. Vercel Pro with Static IPs is the least-change commercial path. Keep Hobby out of this commercial acceptance workflow. The comparative decision does not authorize migration, purchase or removal of Atlas access. Prepare the acceptance branch locally, and hold cloud test writes until isolated access and cleanup are verified and the owner explicitly approves them. [Hosting comparison](DEPLOYMENT.md#hosting-cost-and-fit-for-one-shop--2026-12-15)

## Patched MongoDB driver for Preview

Use the npm-audited MongoDB driver release 7.10.0 on Node 24. Verify the driver with the existing Atlas repository and Vercel-packaged handler before using the release in Preview. Keep verification writes in a disposable database. See [Testing](TESTING.md#patched-mongodb-driver-preview-readiness--2026-12-14).

## Vercel Firebase Admin module loading

Pin Node 24 LTS and use Vercel's documented loader opt-in for the locked Firebase Admin, JWKS and JOSE chain. The npm registry had no newer Firebase Admin or JWKS release when checked. Verify the packaged handler under the selected loader behavior. See [Deployment](DEPLOYMENT.md#firebase-admin-function-startup).

## Empty Firebase workspace setup

Initialize a new development workspace through the existing Atlas repository and settings root. Keep the Owner in the Firebase profile collection and create business collections without importing the demo seed. A restore from an approved backup uses the separate migration workflow. See [Database Initialization](DATABASE_INITIALIZATION.md).

## 2026-12-07 — Language and display
- The client reported small text and icons and difficult English wording. Larger rem-based controls and Tamil localization respond to that feedback. English is the default language and Large (115%) is the default display size.
- UI preferences are independent of the business repository. Printed bills use the primary language. CSV headers remain stable.

## 2026-12-07 — Gunam Mobile presentation
- Use the photographed shop mark with the Gunam Mobile wordmark in the UI. Use photos only for entry and dashboard welcome so the working surfaces remain easy to scan.
- Use a session-only profile selection. The entry screen does not authenticate and direct module links still work. Seed and restored shop settings remain demo data.
- Render the same branded receipt for new and saved sales. Mark configured demo contact details explicitly.

## 2026-12-06 — Operational demo scope
- Telecom reloads are locally recorded demonstrations for Dialog, Mobitel, Hutch and Airtel. Do not claim airtime delivery or contact carrier systems.
- The “online” backup requirement is represented only as an exportable JSON file plus same-browser local backup; real cloud sync requires an authorized backend.
- Finance profit is a transparent demo estimate; salary advances are not expenses until salary paid, repair amounts count when received, and credit reloads do not count as cash.
- Schema v3 adds operations collections through additive migration to preserve LocalStorage data.

## 2026-12-05 — Foundation and inventory
- One phone per stock-unit record; accessories remain quantity-based.
- LocalStorage behind a repository boundary; bundled JSON is seed-only.
- Demo role switching is visual only and stores no passwords.
- LKR and `Asia/Colombo` are project defaults.

## 2026-12-08 — Browser-local self-management

Use immutable media IDs for replacement so receipts can retain the original logo. Keep metadata and settings in the existing repository, blobs in IndexedDB, and display preferences in their separate LocalStorage key. Use stable category IDs and explicit per-device tracking.

## 2026-12-08 — Approved Cloudinary development integration

Keep IndexedDB as the initial write path. Sign uploads server-side in loopback development with an independent development token. Keep hosted writes and hard deletion disabled pending server authorization and ownership checks.

## 2026-12-08 — Atlas development

Use an opt-in MongoDB development workspace with a consistent revision fence, exact BSON amounts and server-owned checkout. Keep the existing demo data store separate and hosted reads and writes closed.

## 2026-12-08 — Developer-only integration diagnostics

Expose diagnostics through a local CLI. Keep routine checks read-only and require explicit test commands for temporary writes and deletes. Preserve image upload receipts between provider success and confirmed record persistence.

## 2026-12-08 — Cloudinary upload restriction

Keep signed uploads and protected server routes as the only cloud write path. An authenticated Admin API request does not authorize an upload. Report the upstream denial and retain local images while the environment owner checks upload permissions.

## Cloudinary folder assignment

Application uploads use folder-scoped Contributor. The isolated diagnostic key can use Manager on the test folder for cleanup. The administrator credential stays in a separate local file and the apply operation requires explicit approval.

## Manual POS image upload verification on 2026-12-09

The development upload queue follows the workspace across route changes. Browser storage remains available in hosted mode. Hosted upload and database operations require trusted server authorization and verified shop scope before enablement.

## 2026-12-09 — Firebase identity and Atlas roles

Use Firebase for email/password identity and Atlas for the account-to-role mapping. Keep the existing v4 business schema, verify and filter the shared snapshot on the server, and use the transactional checkout endpoint for sales. Bootstrap the single shop owner from a verified identity using an operator command. Keep hosted API access and restore closed by default. Preserve employee payroll, the explicit demo mode and Cloudinary upload destinations.
