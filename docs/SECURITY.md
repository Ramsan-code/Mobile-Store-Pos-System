# Security and Privacy

## Firebase security boundary

The Vercel Node 24 loader option lets the locked Firebase Admin stack load JOSE. The SDK still verifies token signatures, revocation and email verification before the application resolves roles.

Hosted cloud API access is disabled by default. When explicitly enabled, the backend checks Firebase token revocation and requires the signed `email_verified` claim before looking up the active Atlas profile or performing Atlas and Cloudinary operations. The browser does not supply authoritative roles. Account administration and exports are audited by Firebase UID. Cashier responses remove sensitive cost details, payroll and finance ledgers. Firebase Admin secrets are server-only. Protect the production origin against untrusted client scripts because Firebase browser persistence supports continued login.

Before enabling hosted access, verify Firebase and Atlas configuration, hosted request handling, audit retention, alerting, durable request limits and device procedures. Cloudinary rate limiting is per process. The application requires connectivity for authenticated operations. See [Authentication](AUTHENTICATION.md) and [RBAC](RBAC.md).

The local demo is unauthenticated. The role switcher is not an authorization boundary. Do not enter real customer or payment data. LocalStorage is readable by scripts running on the same origin and is not encrypted. The seed uses fictional names, phone numbers and email addresses. No passwords, card data or payment credentials are stored.

Before production use, add server-enforced authentication and permissions, validated API boundaries, secure backups, privacy retention controls and audit logging. Do not imply that browser-only roles protect business data.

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

## Backup media recovery boundary

The local implementation supplies the configured cloud name only through the existing Owner-authorized Atlas backup response. The browser accepts the snapshot's matching original Cloudinary image upload URL and sends a bounded, credential-free request with redirects disabled. Arbitrary local or imported records cannot activate recovery on the normal backup workflow. The application exposes no new media proxy or authenticated delivery access. Unavailable, opaque or invalid responses stop the entire download. [Backup and Restore](BACKUP_RESTORE.md)

Vercel Hobby is limited to personal, non-commercial use. For commercial POS hosting, price an eligible paid plan and any fixed-egress add-on separately. Keep the existing Atlas access until the approved restricted path is proven. [Vercel Hobby terms](https://vercel.com/docs/plans/hobby) · [Acceptance infrastructure cost review](ACCEPTANCE_ENVIRONMENT.md#infrastructure-price-review-on-2026-12-15)

## Production runtime warning investigation

The two Atlas-route warnings on `cee70fd` were emitted at 18:07:23 and 18:31:53 Asia/Colombo on 2026-12-15. Firebase Admin 14.6.0 calls `GoogleAuth.fromJSON` while populating the service-account credential. Google Auth Library 11.4.0 emits a deprecation warning recommending its JWT constructor. A synthetic credential reproduced the warning before any provider request. This locates the warning in Firebase credential construction. Review the upstream dependency path when updating Firebase Admin, and retest an authenticated cold start in the isolated Preview. [Firebase Admin credential implementation](https://github.com/firebase/firebase-admin-node/blob/main/src/app/credential-internal.ts) · [Google Auth credential source](https://github.com/googleapis/google-auth-library-nodejs/blob/main/src/auth/googleauth.ts)

## Production Atlas network access

The temporary production project rule reported for this review, `0.0.0.0/0`, allows connection attempts from any IPv4 address. Atlas database authentication still applies. The live Atlas project access list and rule expiry were unavailable for direct inspection. The rule and working provider credentials were left in place. [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/)

Authenticated Vercel team metadata reported Hobby on 2026-12-15. Vercel Static IPs require Pro or Enterprise, so the practical fixed-egress option requires separate plan approval. Confirm the function regions and plan, then add all assigned outbound IP addresses for those regions as Atlas access-list entries. Redeploy on the configured regions and verify DNS, TLS and an authorized workspace read from a Vercel function. Prove access with only the candidate entries on an isolated Atlas project or equivalent target, and verify observed production source egress before removing the broad rule. Keep the current rule until those checks pass, then coordinate a rollback window and repeat the production browser read and error monitoring after removal. Static IPs are shared, so keep TLS and least-privilege database authentication in place. [Vercel Static IPs](https://vercel.com/docs/networking/static-ips)

For dedicated egress, evaluate Vercel Secure Compute on Enterprise. If private routing is required, verify the Atlas tier, provider, regions and supported PrivateLink setup before committing to it. Atlas private endpoints require a dedicated cluster of M10 or higher. Rehearse DNS, failover and the endpoint-specific connection path in isolation before switching production. [Vercel Secure Compute](https://vercel.com/docs/networking/secure-compute) · [Atlas private endpoints](https://www.mongodb.com/docs/atlas/security-private-endpoint/)

## Post-grant verification on 2026-12-08

Unauthenticated POSTs to both cloud APIs returned HTTP 401 locally and HTTP 403 on Vercel. Verified Contributor grants are limited to the four application destinations observed in the audit. The isolated Cloudinary probe stopped before upload when it could not verify the test-folder Manager grant.

## Manual POS image upload verification on 2026-12-09

The manual image flow keeps public writes disabled. Neither a demo administrator profile nor Vercel access to the page grants cloud-write permission. The live integration probe stopped before upload when isolated cleanup authority could not be verified.
