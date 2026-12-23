# Deployment

## Purchasing production review · 2026-12-23

Production posting remains NO-GO. Leave POS_PURCHASE_RELEASE unset. The policy version and active grants replace the previous revision and UID pins. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)

## Phase 09 commercial review · 2026-12-16

Recommended baseline is one Vercel Pro deploying seat and Atlas Flex with existing Firebase, Cloudinary and GitHub services, estimated at $28–$50/month within the published usage assumptions. Verify account eligibility and capacity before release. No plan change or deployment is authorized. [Phase 09 evidence](../QA_REPORTS/commercial-review/03_MONTHLY_COST_ESTIMATION.md)

## Single-shop deployment plan

Keep the existing Vercel project, GitHub repository, React/Vite SPA and two Node 24 API functions with Firebase Auth, Atlas and Cloudinary. One shop and a small set of staff do not currently justify a migration, additional application services or a dedicated network. The code uses a single shop root and server-managed roles. Measure production errors, snapshot size and checkout response times before changing capacity.

The linked team was last verified on Hobby. Vercel's terms restrict Hobby to personal or non-commercial use. The simplest commercial option is **one-seat Vercel Pro at $20/month ($240/year)** before tax and any overage, using the same project, Git branch and production domain. The plan includes one deploying seat and a $20 monthly usage credit. The app's Firebase staff accounts are separate from Vercel deploying seats. Confirm expected usage and available spend controls before approval. The shop owner has not approved a purchase or plan change. Static IPs are deferred. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Vercel Pro](https://vercel.com/docs/plans/pro-plan)

Use localhost first for isolated testing. A second hosted project is optional once local tests are complete, for a specific remaining Vercel-only verification if needed. Keep GitHub and the live domain as they are during local tests. A release is a separate action on the reviewed commit with an identified rollback point, guarded API checks and Owner refresh evidence. [Local testing and acceptance](TESTING.md#localhost-first-testing)

## Prior hosting comparison · 2026-12-15

The owner has since decided to stay on Vercel. The comparison is retained as historical pricing evidence. These are published USD estimates for one hosting environment, annualized at 12 months. Taxes, domains, transfer overages, extra seats, managed business data, and operator time are separate. The hosted changes below require approval. Review actual pricing for Mumbai, Bangalore and Singapore where available, then measure end-to-end POS latency from the shop and keep the app near its Atlas region where practical.

| Provider | Commercial fit, app hosting and outbound IP | Availability, backup and operating effort | Monthly / annual hosting estimate |
|---|---|---|---|
| Vercel | Hobby terms restrict use to personal, non-commercial projects. Pro supports the current Vite and Node 24 function deployment with no adapter. Fixed outbound addresses require the Static IPs add-on and come from a shared pool. | Managed builds, CDN, HTTPS and protected previews. One deploying seat is included on Pro. Usage and transfer are metered above allowances. Restore POS data at Atlas and recover media separately. Lowest migration and operator effort. | **$20 / $240** Pro base, or **$120 / $1,440** with one project's Static IPs, plus Private Data Transfer. [Hobby terms](https://vercel.com/docs/plans/hobby) · [Pro](https://vercel.com/docs/plans/pro-plan) · [Static IPs](https://vercel.com/docs/networking/static-ips) |
| Render | Terms address commercial use, and free compute is for testing. A paid Singapore web service can serve the Vite build and both routes from a small Node adapter. Atlas can allowlist documented shared regional egress CIDRs. Pro workspace and a separate add-on provide exclusive IPs. | Free web services sleep after 15 minutes, take about a minute to restart, have ephemeral storage and share 750 workspace hours/month. Hobby includes 5 GB outbound and 500 build minutes per month. Paid Starter avoids free sleep. Use provider TLS, retain Firebase auth, and verify Preview protection separately. Atlas remains the data store. Moderate porting effort. | **$7 / $84** Starter with shared IP ranges, or **$132 / $1,584** with Starter, $25 Pro workspace, and one $100 exclusive IP set. [Terms](https://render.com/terms) · [Free limits](https://render.com/docs/free) · [Compute](https://render.com/articles/set-up-self-hosted-github-actions-runners-on-render) · [Plans](https://render.com/articles/render-hobby-vs-pro-vs-scale) · [Build limits](https://render.com/docs/build-pipeline) · [Shared IPs](https://render.com/docs/outbound-ip-addresses) · [Dedicated IP pricing](https://render.com/changelog/add-dedicated-outbound-ips-to-your-workspace) |
| Railway | Pro is positioned for professional production and includes the ability to assign regional outbound IPv4 to a service. The app needs a Node adapter. One Node service can preserve the same origin for the SPA and API. | Managed deployment, TLS and rollback. Runtime CPU, RAM and egress draw from the subscription allowance, with overage above it. The detailed Free plan advertises $1 monthly usage, sleeps, and stops when credit is exhausted. The separate trial has a one-time $5 grant and may restrict outbound ports. Atlas backups still require their own plan. | **$20 / $240 minimum** for Pro with static egress. Confirm Singapore capacity and actual usage. [Plans](https://docs.railway.com/pricing/plans) · [Free and trial](https://docs.railway.com/pricing/free-plan) · [Static outbound IPs](https://docs.railway.com/networking/static-outbound-ips) |
| DigitalOcean | Commercial VM hosting. Run the Vite build and both Node 24 routes under one HTTPS hostname on a Bangalore or Singapore Droplet. Allowlist its verified outbound IPv4 as a /32. A Reserved IP can be used for egress by explicitly routing through its documented gateway. App Platform is a higher-cost managed option. | 1 GiB Basic includes 25 GiB SSD and 1,000 GiB listed transfer. Test memory under backup/export and checkout load. A single VM needs operator patching, TLS, firewall, monitoring and a recovery plan. Weekly VM images cost 20% and cover the host only. | **$7.20 / $86.40** for 1 GiB plus weekly images, or **$14.40 / $172.80** for 2 GiB with weekly images. App Platform starts at **$30 / $360** with $5 compute and $25 dedicated egress. [Droplets](https://www.digitalocean.com/pricing/droplets) · [Backups](https://docs.digitalocean.com/products/backups/details/pricing/) · [Reserved egress](https://docs.digitalocean.com/products/networking/reserved-ips/how-to/outbound-traffic/) · [App Platform](https://www.digitalocean.com/pricing/app-platform) |
| Hetzner | Commercial VM hosting. Singapore CPX12 published after the June 2026 adjustment at $17.99/month, with a separate $0.60 primary IPv4. Serve the full app from Node on the VM and verify its public egress. Check live plan and tax for the account at purchase time. | Similar self-managed workload and single-host exposure to a Droplet. Singapore CPX transfer varies by plan. Host images add 20% of server price, and Atlas remains separate. | **About $22.19 / $266.28** including the published IP and host images. [Singapore rates](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/) · [IPv4](https://docs.hetzner.com/general/infrastructure-and-availability/ipv4-pricing/) · [Backups](https://docs.hetzner.com/cloud/billing/faq/) · [Transfer](https://docs.hetzner.com/robot/general/traffic/) |
| Cloudflare | Paid Workers and Access can support business deployments. Static frontend assets can be served for free. Workers has an official MongoDB example, but the POS's Node request handlers, Firebase Admin behavior, binary upload and Atlas transactions need a port and regression run. Workers' normal TCP egress is outside Cloudflare's published IP ranges. Price any dedicated gateway or separate Node origin independently. | Globally managed ingress and TLS. Access has an eligible small-team free plan. Workers Free lists 100,000 requests/day and 10 ms CPU/invocation. Its free `workers.dev` address is intended for non-business-critical use. Business data backups remain with Atlas and Cloudinary. | **$5 / $60 Workers Paid base**. The total for controlled Atlas egress is **unpriced** without the additional gateway or Node origin. Using Access in front of an approved Node origin may avoid porting the backend. [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [MongoDB](https://developers.cloudflare.com/workers/tutorials/connect-to-mongodb-atlas/) · [TCP egress](https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/) · [Access plans](https://www.cloudflare.com/plans/zero-trust-services/) · [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) |
| AWS Lightsail | Commercial Linux VM. Mumbai and Singapore are candidates. Serve the existing SPA and Node handlers behind one HTTPS origin. An attached static IP has no additional fee. Verify Atlas sees the expected egress. | The IPv4 1 GB bundle lists 40 GB SSD and up to 2 TB transfer, reduced to 1 TB in Mumbai. Operator owns patches and security. VM snapshots are metered, and Atlas recovery remains separate. | **$7 / $84** plus snapshots at $0.05 per retained GB-month. At 20 GB retained, **$8 / $96**. [Bundles](https://aws.amazon.com/lightsail/pricing/) · [Static IP billing](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-frequently-asked-questions-faq-billing-and-account-management.html) · [Snapshots](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-faq-snapshots.html) |
| OCI Always Free | Possible zero-cost test VM if the account has eligible home-region capacity and no paid services are selected. Node can run on an eligible VM. Confirm the actual public IPv4 allocation, billing and authorization before use. | A1 free quota is 1,500 OCPU-hours and 9,000 GB-hours per month, equivalent to 2 OCPUs and 12 GB. Idle instances can be reclaimed. Requires VM operation and approved administrator access. Availability makes it a weaker checkout production choice. | **$0 / $0 conditional** within Always Free. [OCI limits](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) |

### Options evaluated before the Vercel decision

The comparison evaluated a **DigitalOcean 1 GiB Basic Droplet with weekly host backups** as a low-cost self-managed option. Use the existing React/Vite frontend, Node 24 handlers, Firebase, Atlas and Cloudinary. Serve the SPA and both APIs from one TLS hostname and add only the verified egress /32 to the candidate Atlas allowlist. Build in CI and measure memory, login, checkout and image backup under load. Use Lightsail as the equivalent regional fallback. If a VM operator is unavailable, Render Starter at $7/month is the lower-cost managed candidate with shared CIDRs, subject to explicit approval for their wider source range. Railway Pro is the managed alternative when static egress is required. Retaining Vercel Pro and Static IPs is the least-change path if its recurring cost is acceptable.

Atlas Flex adds **$8–$30/month** with 5 GB capacity, subject to production backup and restore requirements. For example, the 1 GiB DigitalOcean estimate plus Atlas Flex is **$15.20–$37.20/month** or **$182.40–$446.40/year**. Vercel Pro with Static IPs plus Flex is **$128–$150/month** or **$1,536–$1,800/year**. Both estimates assume Firebase Email/Password and Cloudinary remain within eligible no-cost allowances. Cloudinary Plus at its monthly rate would add $99/month. Costs exclude an optional paid backup service, domain, transfer overages and support. The VM snapshot or provider deployment rollback cannot recover managed Atlas data by itself. Require an Atlas recovery rehearsal and a media-inclusive backup before handover. [Atlas Flex](https://www.mongodb.com/docs/atlas/billing/atlas-flex-costs/) · [Atlas backup options](https://www.mongodb.com/docs/atlas/backup-restore-cluster/) · [Firebase pricing](https://firebase.google.com/pricing) · [Cloudinary pricing](https://cloudinary.com/pricing)

No host change was authorized. Keep the reported Atlas network entry in place while a separately approved restricted path is set up and verified. [Network access and approval](SECURITY.md#production-atlas-network-access)

### Deployment readback

Vercel read-only metadata returned Ready Production deployment `dpl_B2HK2Mo5hHsX3fDq6qtJk7aKFzdb` from `main` at `d040072b1f7d9eb6dc4fc628b0b999be5a9e6173`. That commit contains the backup fix. The deployment was already assigned to the live alias when inspected. No push, deployment or promotion was run as part of the acceptance preparation. The local branch uses the same commit, with no remote acceptance branch or Preview deployment found. [Observed production deployment](https://mobilestorepossystem-mkgic5pxx-hello-93307407.vercel.app)

## Firebase rollout

The production build opens Firebase mode unless `VITE_POS_AUTH_MODE=demo` is explicitly selected. Set the public Firebase values at build time. Keep the Vercel runtime API mode disabled until the exact HTTPS origin, Admin credentials, approved Atlas database and owner are configured and tested in isolation. Then explicitly set `POS_AUTH_MODE=firebase` on the approved target. Development tokens stay out of Vercel. Verify protected raw JSON and binary requests, authorized operations and sanitized failures using the real deployment runtime. No deployment was performed in this task. See [Firebase setup](FIREBASE.md).

The app is a React/Vite SPA with a Vercel function for the disabled-by-default Cloudinary endpoint. GitHub's default branch is `main` in [Ramsan-code/Mobile-Store-Pos-System](https://github.com/Ramsan-code/Mobile-Store-Pos-System). The Vercel production branch and domain assignment need to be confirmed in the project dashboard.

## Build from the repository root

Use Node 24 LTS. The repository pins that major through `.nvmrc` and `package.json`. Compatibility was verified with Node 24.19.0.

```sh
git status --short --branch
git rev-parse HEAD
git ls-remote --symref origin HEAD refs/heads/main
nvm use
node --version
npm ci --engine-strict
npm run build
npm test -- --run --passWithNoTests
```

`npm run build` runs `tsc -b` and then `vite build`. Vite uses the React and Tailwind plugins and writes `dist/index.html` and hashed bundles to `dist/assets/`. The repository's `vercel.json` specifies `npm run build`, output directory `dist`, and a fallback to `/index.html` for SPA routes. The hosted demo operates without Cloudinary credentials. Cloud writes remain disabled until Firebase API mode is configured and explicitly enabled. Check project-level overrides in Vercel when diagnosing a failed build.

## Practical QA bundle investigation

Measured clean Node 24/Vite 8 production builds with manifests. The baseline entry was **662.95 kB minified, 185.03 kB gzip**. A throwaway prototype lazy-loaded Inventory, Finance, Employees, Reports, Accounts and Backup while leaving the existing POS path eager. The entry became **614.70 kB minified, 175.58 kB gzip**, a reduction of 48.25 kB minified and 9.45 kB gzip. Six route chunks and a small shared download helper were emitted. The entry still exceeded Vite's chunk warning threshold. This isolated build did not establish runtime equivalence or shop-device performance.

Keep the current application loading behavior. The final narrow-print fix produces a 663.11 kB minified entry and no new route splits. If measurements on shop devices justify another pass, test loading, direct links, role enforcement, cashier cold start, recovery from a missing old chunk, and payment submission during route navigation before adopting lazy routes. Leave the warning visible, and avoid grouping vendors merely to suppress it. [Vite production builds](https://vite.dev/guide/build.html#chunking-strategy) · [Vite 8 build options](https://v8.vite.dev/config/build-options)

## Verify the release in Vercel

1. In the project dashboard, find the domain the users open and identify the deployment it points to. Compare that deployment's source SHA and target environment with the expected GitHub SHA and Production.
2. Check the connected GitHub repository under Git settings and the production branch under Production branch tracking. Inspect the deployment list and build logs for the expected SHA. If the SHA is absent, inspect GitHub integration access, the branch match, and any ignored build or automatic-deployment rules. If it is present, inspect the build status, promotion checks and domain assignment.
3. Confirm that the root directory, build command, output directory and Node runtime match the repository build. Review the production environment variable names and overrides without exposing values.
4. After the intended revision is assigned to the domain, load the homepage and open `/pos` directly. Use authorized access if the domain redirects to Vercel sign-in. Check that HTML and assets load, then verify Tamil and English, display scaling, fonts and icons. Compare the hashed asset references against the known build when the builds use matching inputs.
5. If an authenticated browser still looks stale, disable cache in DevTools and reload, then compare the HTML and asset responses. Check saved language and display preferences and inspect existing service-worker registrations for that origin. The current app has no service worker or PWA cache. Avoid clearing site data, which would remove the browser's POS records. Export a JSON backup before moving to a different domain because LocalStorage is scoped to the origin.

Project settings, protection, and production promotion require owner approval before changes. [Vercel Git deployments](https://vercel.com/docs/git) · [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)

## Firebase Admin function startup

Firebase Admin 14.6.0 loads CommonJS `jwks-rsa` 4.1.0, whose `src/utils.js` calls `require('jose')`. JOSE 6.3.1 exposes an ESM-only entry point. With Vercel's default loader restriction, that call fails before `/api/atlas` handles the request. Vercel documents the `NODE_OPTIONS=--experimental-require-module` opt-in. [Upstream issue](https://github.com/auth0/node-jwks-rsa/issues/507) · [Vercel loader documentation](https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration#experimental-nodejs-require-of-es-module)

1. In the approved Vercel project, select **24.x** under **Settings → Build and Deployment**. The package engine selects this major for new deployments.
2. The checked-in `vercel.json` supplies `NODE_OPTIONS=--experimental-require-module` to the functions. Check **Settings → Environment Variables** for overrides. For the Preview and Production scopes in use, keep required existing options and ensure the effective value includes `--experimental-require-module` without the disabling flag.
3. Deploy the reviewed revision to Preview. In Firebase mode, an origin-matched POST to `/api/atlas` without credentials should return HTTP 401 and `{"error":"unauthorized"}`. Sign in as the verified Owner, refresh the dashboard, and check the function logs for `ERR_REQUIRE_ESM`.
4. After approval, promote the verified release and repeat the guard, Owner browser sign-in and runtime log checks. See [Security](SECURITY.md#atlas-boundary) for the patched driver and audit result.

To smoke-test the entry point locally under Node 24, use the same loader flag.

```sh
NODE_OPTIONS=--experimental-require-module node --input-type=module -e "await import('./api/atlas.mjs')"
```

### Preview release checks

Use the existing POS project and the Preview target. A Vercel CLI release from a linked checkout uses `vercel deploy --target=preview`. Confirm the Preview Firebase authorized domain, exact HTTPS `POS_ALLOWED_ORIGIN`, and approved isolated Atlas and Cloudinary targets before write tests. Keep credentials in their server-side Vercel scopes. Verify the protected deployment and Owner session after a page refresh, then record the actual runtime logs and isolated file-control results before requesting promotion.

On 2026-12-14, the patched driver and Node 24 function passed local packaging and Atlas checks. Preview deployment was blocked because the Vercel account and deployment lookups returned HTTP 403, the CLI rejected its saved credential, and the Vercel integration was disconnected. A Preview URL and runtime logs are pending authenticated access to the existing project.

### Backup recovery rollout status

The portable backup fix has a passing local production build and an independently observed deployment from `main`. Any future deployment initiated for this work must target only the isolated Preview after authorization. Verify the Owner backup action's configured test cloud scope and recovery from a clean test browser. [Acceptance proposal and costs](ACCEPTANCE_ENVIRONMENT.md)

### Final acceptance follow-up on 2026-12-15

The current production alias resolves to Ready deployment `dpl_CVr9MoaiXdxZ7qyhvaQ1wMw1uTuL` at `d01e4f0`. It follows `cee70fd` with documentation-only changes. Both live functions use Node 24. The follow-up guard probes passed, and the two previous Atlas warnings were traced to the Firebase Admin credential path. The owner directed that production acceptance writes remain off limits. Use the [isolated acceptance deployment proposal](ACCEPTANCE_ENVIRONMENT.md) for the Preview scope.

### Active production verification on 2026-12-15

The developer confirmed successful live Owner sign-in following the repair of `7685873`. Vercel now maps the production alias to Ready deployment `dpl_ADnZa68Fq432BRDGQYt9pMsTGHhk`, built from `main` at `cee70fd`. Both functions report `nodejs24.x`. The public probe returned 200, and both origin-matched credential rejection probes returned 401 on each endpoint. Recent Vercel records show Atlas 200 invocations. Owner refresh and explicit browser workspace readback remain pending. [Production workflow evidence](CLOUD_INTEGRATION_TEST.md#production-cloud-verification-on-2026-12-15)

### Production Owner sign-in incident on 2026-12-14

The live POS domain resolved to `7685873`, which includes MongoDB 7.10.0 and the loader setting from `2e45c41`. The Vercel CLI session was valid, the existing repository link matched the deployed project, and invocation records confirmed `nodejs24.x`. The production `NODE_OPTIONS` configuration included the documented loader opt-in.

An origin-matched Atlas session request without a bearer token returned 401. The same request with a fixed invalid bearer token returned JSON 503 with `unavailable`. This isolated the failure to Firebase Admin initialization before token validation or Atlas. The existing runtime did not log a Firebase exception. A local malformed-key fixture reproduced the response with Firebase Admin `app/invalid-credential`. The old sensitive value was write-only.

After owner approval, the existing working Firebase PEM was placed in the production-only sensitive binding and the same revision was redeployed. Vercel reported Ready and moved the production domain to the repaired deployment. The invalid-bearer request then returned 401 on both cloud routes, and the wrong-origin Atlas request returned 403. [Repaired production deployment](https://mobilestorepossystem-kicwzsoer-hello-93307407.vercel.app)

## Investigation on 2026-12-07

- GitHub `main`, the local `main` and the local remote-tracking branch matched at `e439db2be1d4e158b86de983f800c538c3b340b5`. The public GitHub API returned zero deployments, zero statuses or checks on that commit, and zero GitHub Actions runs. The Vercel Git integration and production branch are unverified.
- The [supplied Vercel URL](https://project-hello-93307407.vercel.app/) returned HTTP 302 to Vercel SSO for `/` and `/pos` with `Cache-Control: no-store, max-age=0`. A cache-busting request also returned 302. The existing CLI session was rejected as invalid by Vercel's API. Sign-in is the confirmed access blocker. The deployed SHA, production domain assignment and reason the user saw older content require dashboard evidence.
- A clean locked Node 24.19.0 build emitted `index-DYsoIqQh.js` and `index-D63__LeY.css`. See [Testing](TESTING.md) for the artifact checks.

## Cloudinary configuration

Use the approved loopback development workflow in [Cloudinary](CLOUDINARY.md). If a future hosted release enables cloud writes with server-side administrator checks, configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` as server-only environment variables. Never use the `VITE_` prefix for credentials.

## Atlas route

Initialize a new Atlas development workspace through the protected local operator CLI. Verify the approved deployment's database target and function runtime independently before enabling hosted operations. See [Database Initialization](DATABASE_INITIALIZATION.md).

The Vercel Atlas endpoint denies reads and writes unless Firebase API mode is explicitly enabled. Keep development tokens local. See [Environment](ENVIRONMENT.md) for future server-side Vercel variables.

### Integration audit on 2026-12-08

The prior URL returned HTTP 404 for the homepage, POS, and both APIs. In Vercel, open the intended project and inspect its Domains and Deployments tabs. Confirm the active URL, branch, deployment target, and source SHA. Inspect environment variable names and scopes without revealing values. Use an authorized preview session to test the homepage and direct POS route. Send an unauthenticated POST to each guarded API and verify it is rejected. Run provider checks from an approved staging environment with authorized credentials. Keep production cloud routes closed pending trusted authorization.

### Final verification on 2026-12-08

The previous hostname returned `DEPLOYMENT_NOT_FOUND` for all four tested paths. The public repository metadata identifies [mobilestorepossystem.vercel.app](https://mobilestorepossystem.vercel.app/) and the successful [GitHub commit status](https://github.com/Ramsan-code/Mobile-Store-Pos-System/commit/1c6642cdff7dfebe49ff225aefe3221725ea54df) points to the `mobile_store_pos_system` Vercel project. The homepage and direct POS route returned HTTP 200. HTML, JS and CSS matched the local build of that commit byte-for-byte. Both protected API POST routes returned a disabled JSON response with HTTP 403. The Vercel account API rejected the available session, so project environment names and scopes and remote provider reachability remain unverified. Follow-up code changes are local. [Vercel deployment-not-found reference](https://vercel.com/docs/errors/deployment_not_found)

The redeployed production URL returned 200 for the homepage and direct POS route. Both public cloud write POSTs returned the expected disabled 403 JSON. The available account session returned 403, so hosted environment settings were not verified.

The folder role script runs locally and requires credentials outside the repository. Never add its administrator or diagnostic files to Vercel. Public route and guard checks passed again. Hosted authorized uploads require trusted server-side authentication.

The corrected Cloudinary destinations are local source changes. Hosted Cloudinary authorization and deployment were outside this change. Existing Vercel guards were preserved.

## Post-grant verification on 2026-12-08

Hosted `/pos` passed with HTTP 200. Both hosted cloud API endpoints returned HTTP 403 for unauthenticated POST requests. Authorized hosted uploads were not tested.

## Manual POS image upload verification on 2026-12-09

The current public Vercel POS loaded and saved disposable images to the isolated browser profile. Both cloud API entry points returned HTTP 403 with `disabled`. Private project settings, function logs and the deployed commit were unavailable from the public route. The local changes were not deployed.

## Hosted function check on 2026-12-14

Public `/pos` returned HTTP 200. POSTs to `/api/atlas` and `/api/cloudinary` returned HTTP 500 with Vercel's `FUNCTION_INVOCATION_FAILED`, before any application JSON was observed. The Vercel account endpoint returned HTTP 403 using the available CLI session. Runtime logs and Atlas reachability from that deployment remain unverified. Use authenticated project logs to determine the function error and verify the deployment's database target and allowed egress separately from the local Atlas connection. [Vercel function error documentation](https://vercel.com/docs/errors/function_invocation_failed)
