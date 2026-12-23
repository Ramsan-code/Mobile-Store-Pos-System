# Security and Privacy

## Phase 09 commercial review · 2026-12-16

The Phase 09 source audit identifies missing server-side reload amount constraints, browser-header declarations to verify at the host, and process-local upload throttling. The reported broad Atlas access rule remains subject to owner review and verification of a working scoped alternative. [Phase 09 evidence](../QA_REPORTS/commercial-review/04_SECURITY_AUDIT.md)

## Firebase security boundary

The Vercel Node 24 loader option lets the locked Firebase Admin stack load JOSE. The SDK still verifies token signatures, revocation and email verification before the application resolves roles.

Hosted cloud API access is disabled by default. When explicitly enabled, the backend checks Firebase token revocation and requires the signed `email_verified` claim before looking up the active Atlas profile or performing Atlas and Cloudinary operations. The browser does not supply authoritative roles. Account administration and exports are audited by Firebase UID. Cashier responses remove sensitive cost details, payroll and finance ledgers. Firebase Admin secrets are server-only. Protect the production origin against untrusted client scripts because Firebase browser persistence supports continued login.

Before enabling hosted access, verify Firebase and Atlas configuration, hosted request handling, audit retention, alerting, durable request limits and device procedures. Cloudinary rate limiting is per process. The application requires connectivity for authenticated operations. See [Authentication](AUTHENTICATION.md) and [RBAC](RBAC.md).

The local demo is unauthenticated. The role switcher is not an authorization boundary. Do not enter real customer or payment data. LocalStorage is readable by scripts running on the same origin and is not encrypted. The seed uses fictional names, phone numbers and email addresses. No passwords, card data or payment credentials are stored.

Use the Firebase and Atlas server checks for business data. Before client handover, verify the deployed permission boundary, recovery process and audit evidence. Keep browser demo roles limited to fictional data.

## Browser demo roles

The route and navigation checks use the selected active demo profile. Treat the picker, profile records, audit records and backups as editable client data. Use the separately verified Firebase workspace for approved connected records. Production data migration requires separate authorization.

## Cloudinary boundary

The approved Cloudinary development endpoint checks a same-origin loopback connection and a development token independent of demo roles. The hosted Vercel endpoint rejects cloud writes by default. Uploaded photos use public delivery links. Permanent deletion requires a server-maintained asset reference inventory.

## Atlas boundary

The runtime audit on 2026-12-14 flagged the previously locked MongoDB driver 6.20.0. The release candidate locks driver 7.10.0 and `npm audit --omit=dev` reports zero vulnerabilities. Verify the patched driver in Preview before production promotion. [MongoDB driver SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c)

Empty workspace writes require the operator-only `db:init -- --apply` path and an explicitly configured development target. Firebase role checks protect runtime writes and remain authoritative even when the legacy users collection is empty. See [Database Initialization](DATABASE_INITIALIZATION.md).

The server-only Atlas URI and development token must remain out of source, browser storage and exported records. Atlas development requests use loopback and separate owner-level authorization. Hosted service is closed by default. Firebase mode requires separate configuration and deployment verification.

The audit found no occurrences of the five currently configured credential values tested in eight locally reachable Git commits or built frontend JS/CSS. Hosted API access remains closed. Previously disclosed credentials require rotation.

The final audit found no matches for five effective credential values in nine reachable Git commits or the built frontend files. The active production URL returned HTTP 403 for both cloud API POSTs. Cloudinary signed upload restrictions remained in force. The POS forwards only a sanitized failure code.

The rotated-credential scan found no matching values in nine reachable local commits or the built frontend. The retest used signed uploads only and kept the hosted cloud handlers disabled. Cloudinary continued to enforce its asset creation permission.

The configured Cloudinary key can authenticate but its asset Create action was denied. Folder visibility does not prove authorization. Use folder-scoped Create and Read grants and scope diagnostic deletion to the isolated test folder.

The Cloudinary folder CLI is read-only by default. Apply mode requires a distinct administrator key and explicit developer approval. Diagnostic image writes use a dedicated key and a test-only folder, while hosted cloud API guards stay enabled.

The corrected authorization script operates only on verified existing folders. Apply preflights all paths and role listings before writing assignments. Diagnostic cleanup is scoped to `gunam-mobile/integration-tests`.

The final upload preflight stopped before any write because independent test cleanup authorization was unavailable. No folder permissions were changed and the hosted cloud API guards remained active.

Cloudinary administration can use ephemeral shell credentials. An explicit Manager assignment on the disposable folder is checked before any integration image upload. Normal POS uploads require scoped Contributor on application folders and do not require delete permission.

The post-apply audit used read-only provider calls. Empty application-key listings did not provide enough evidence to authorize disposable uploads, so test writes remained blocked.

Cloudinary role diagnostics report hashed API-key fingerprints, field names, role names, and HTTP status. They omit credentials and provider response bodies. Apply refuses effective application configuration that differs from the project environment.

## Isolated acceptance security gate · 2026-12-15

The clean local acceptance source archive excluded the ignored environment and Vercel link files. A local asset scan found no credentials among 12 checked configured values. The public project slug also appears in four hardcoded Cloudinary folder paths. The build contained no standalone Firebase project ID literal. No cloud bindings or provider grants were created. This does not establish mutual isolation between deployed systems. Verify production and acceptance provider targets separately, Preview authentication, and least-privilege Atlas and Cloudinary readback before authorization for the first cleanup canary. The reported production Atlas `0.0.0.0/0` entry was left in place. A candidate host must prove its exact outbound IP or approved CIDRs before narrowing access. [Isolation evidence gates](ACCEPTANCE_ENVIRONMENT.md#isolation-evidence-required-before-write-approval)

## Backup media recovery boundary

The local implementation supplies the configured cloud name only through the existing Owner-authorized Atlas backup response. The browser accepts the snapshot's matching original Cloudinary image upload URL and sends a bounded, credential-free request with redirects disabled. Arbitrary local or imported records cannot activate recovery on the normal backup workflow. The application exposes no new media proxy or authenticated delivery access. Unavailable, opaque or invalid responses stop the entire download. [Backup and Restore](BACKUP_RESTORE.md)

Vercel Hobby is limited to personal, non-commercial use. For commercial POS hosting, price an eligible paid plan and any fixed-egress add-on separately. Keep the existing Atlas access until the approved restricted path is proven. [Vercel Hobby terms](https://vercel.com/docs/plans/hobby) · [Acceptance infrastructure cost review](ACCEPTANCE_ENVIRONMENT.md#infrastructure-price-review-on-2026-12-15)

## Production runtime warning investigation

The two Atlas-route warnings on `cee70fd` were emitted at 18:07:23 and 18:31:53 Asia/Colombo on 2026-12-15. Firebase Admin 14.6.0 calls `GoogleAuth.fromJSON` while populating the service-account credential. Google Auth Library 11.4.0 emits a deprecation warning recommending its JWT constructor. A synthetic credential reproduced the warning before any provider request. This locates the warning in Firebase credential construction. Review the upstream dependency path when updating Firebase Admin, and retest an authenticated cold start in the isolated Preview. [Firebase Admin credential implementation](https://github.com/firebase/firebase-admin-node/blob/main/src/app/credential-internal.ts) · [Google Auth credential source](https://github.com/googleapis/google-auth-library-nodejs/blob/main/src/auth/googleauth.ts)

## Minimum security for this shop

| Required before handover | Improvements to defer unless justified |
|---|---|
| Keep Firebase verified-email and revocation checks, active server-managed roles, exact-origin checks, and TLS. Prove missing/invalid token rejection and cashier/manager restrictions against the authorized hosted target. | Dedicated egress, private endpoints, enterprise networking and a separate hosted QA app. Revisit after a compliance requirement, verified abuse or measured availability problem. |
| Keep provider credentials server-side. Verify the Atlas application user is scoped to the shop database and Cloudinary permissions cover only the needed application folders. Confirm the currently working credentials and grants with read-only administrator metadata. | Additional observability services or broad provider administrator privileges for routine operations. |
| Record the current production Atlas exposure, why it is retained, who owns the decision and when it will be reviewed. Require a verified alternative and rollback before changing working network access. | Paid Static IPs remain a future restricted-egress option if the owner later approves the recurring cost. |
| Test portable and Atlas recovery, preserve historical business records, and verify exact fixture cleanup authority before connected acceptance writes. | Larger tiers, separate managed backup services or multi-region deployments without a measured need. |

An affordable test network is a separate Atlas project with a temporary allowlist entry for the operator's current public IPv4 as a /32. Atlas temporary entries can expire within seven days. Confirm the actual source from the test machine, keep TLS and a database-scoped test user, and remove the entry when approved test work ends. This does not cover deployed Vercel function traffic. [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/) · [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)

## Production Atlas network access

The temporary production project rule reported for this review, `0.0.0.0/0`, allows connection attempts from any IPv4 address. Atlas database authentication still applies. The live Atlas project access list and rule expiry were unavailable for direct inspection. The rule and working provider credentials were left in place. [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/)

Authenticated Vercel metadata previously reported Hobby. Standard Vercel function egress uses dynamic addresses. The shop IP, domain IP, and an IP observed in one function invocation cannot establish a stable production allowlist. Atlas documents broad IPv4 access for the native Vercel integration and documents that the native setup may create a user with access across databases. Keep the existing manual, server-side application connection and verify a database-scoped runtime account rather than adopting that additional integration. [Atlas and Vercel network behavior](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/)

Keep the reported existing rule in place. Broad IPv4 access permits connection attempts from the internet, so verify database scope, TLS, credential storage and provider activity, and record the owner's review of the remaining exposure before handover. This task did not directly inspect or modify the live Atlas list, its expiry, or effective roles. If the owner later approves fixed egress, add only verified outbound addresses and prove the restricted path through the existing Vercel functions before removing broad access. Static IPs and Enterprise Secure Compute are deferred. [Vercel egress](https://vercel.com/docs/networking/static-ips)

## Post-grant verification on 2026-12-08

Unauthenticated POSTs to both cloud APIs returned HTTP 401 locally and HTTP 403 on Vercel. Verified Contributor grants are limited to the four application destinations observed in the audit. The isolated Cloudinary probe stopped before upload when it could not verify the test-folder Manager grant.

## Manual POS image upload verification on 2026-12-09

The manual image flow keeps public writes disabled. Neither a demo administrator profile nor Vercel access to the page grants cloud-write permission. The live integration probe stopped before upload when isolated cleanup authority could not be verified.

## Dynamic employee grants

The verified Firebase UID maps to the active, shop-scoped MongoDB profile. Employee workspace calls carry page scopes, and the server authorizes each section and changed record against current grants. The authenticated legacy snapshot endpoints are Owner-only. Administrative actions, destructive restore, payroll, protected warranty approvals, lease reversal and financial corrections remain Owner-only. Read responses use field projections for restricted costs and ledgers. Revocation applies to subsequent API requests independently of the browser refresh interval. See [Employee access control](RBAC.md).

## Restricted supplier evidence

In isolated purchasing QA, the app accepts a private evidence reference and optional NIC suffix. AES-256-GCM protects these values in a separate collection and authenticated Owner reads are audited. The production posting gate remains disabled while the shop confirms private document custody, key recovery, retention and recovery of supplier records. See [seller data security](../QA_REPORTS/purchase-management/04_SELLER_DATA_SECURITY.md).

2026-12-23 · Purchasing approval requires two independent keys, source binding, active verified Firebase role and the reviewed policy version. The database archive includes all protected profiles and audit records. Keep restored databases quarantined and the external images private. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)
