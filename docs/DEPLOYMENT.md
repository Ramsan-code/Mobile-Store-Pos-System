# Deployment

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

The portable backup fix has a passing local production build. Deploy its approved commit only to the isolated Preview after authorization. Verify the Owner backup action's configured test cloud scope and try recovery from a clean test browser. Keep production on its existing deployment until an approved release decision. [Acceptance proposal and costs](ACCEPTANCE_ENVIRONMENT.md)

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
