# MongoDB Atlas and Cloudinary audit

Audit date: 2026-12-08, Asia/Colombo. Live cloud timings are individual measurements from the development host. Browser fixture tests used an isolated profile. Hosted verification used the previously supplied Vercel URL.

<table>
<thead><tr><th>Test</th><th>Expected result</th><th>Actual result</th><th>Status</th><th>Response time</th></tr></thead>
<tbody>
<tr><td>Atlas initial connection and ping</td><td>Resolve, connect, authenticate and ping</td><td>Development environment connected</td><td>PASS</td><td>1,674 ms</td></tr>
<tr><td>Atlas pooled ping</td><td>Reuse the same MongoClient</td><td>Same client returned and ping succeeded</td><td>PASS</td><td>254 ms</td></tr>
<tr><td>Atlas temporary create</td><td>Insert one isolated record</td><td>Insert acknowledged</td><td>PASS</td><td>428 ms</td></tr>
<tr><td>Atlas temporary read</td><td>Read expected values</td><td>Values verified</td><td>PASS</td><td>323 ms</td></tr>
<tr><td>Atlas update and readback</td><td>Persist updated values</td><td>Updated name and price verified</td><td>PASS</td><td>160 ms</td></tr>
<tr><td>Atlas cleanup</td><td>Delete only the temporary record and verify absence</td><td>Zero matching records remained. Integration collection retained.</td><td>PASS</td><td>597 ms</td></tr>
<tr><td>Cloudinary account authentication</td><td>Read the authenticated resource endpoint</td><td>HTTP 401, reproduced after code changes</td><td>FAIL</td><td>1,731 ms on retest</td></tr>
<tr><td>Local Cloudinary authorization with configured credentials</td><td>Enable sync only after provider authentication</td><td>Provider rejection surfaced as HTTP 502. Session stayed closed.</td><td>PASS</td><td>1,559 ms</td></tr>
<tr><td>Unauthorized local API calls</td><td>Reject before provider access</td><td>Both returned HTTP 401</td><td>PASS</td><td>Atlas 11 ms, Cloudinary 6 ms</td></tr>
<tr><td>Live Cloudinary upload, retrieval, replacement, deletion and browser delivery</td><td>Verify a disposable image lifecycle</td><td>Authentication blocked the lifecycle. No Cloudinary test assets were created.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Live combined Atlas and Cloudinary lifecycle</td><td>Read and replace live image references</td><td>No Cloudinary asset was available to link.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Cloudinary retry and image record recovery</td><td>Keep the image usable offline and recover after provider or record save failure</td><td>Chrome with a mocked provider verified offline queue, rejection, retry, an injected failed local record write, linking the retained receipt and JSON backup restore.</td><td>PASS</td><td>—</td></tr>
<tr><td>Production-build POS fixture regression</td><td>Preserve checkout and existing admin workflows</td><td>Chrome verified fixture catalogue, business profile, image management, employees, roles, cash receipt PDF, backup, restart and bilingual mobile layout.</td><td>PASS</td><td>—</td></tr>
<tr><td>Build and automated tests</td><td>Build successfully and pass the test suite</td><td>Build succeeded with a 622 kB JS chunk advisory. 17 tests passed.</td><td>PASS</td><td>—</td></tr>
<tr><td>Hosted Vercel reachability</td><td>Inspect app and protected functions at the known URL</td><td>Homepage, /pos and both API URLs returned HTTP 404. GitHub main was b52316b. Active deployed SHA and Vercel environment are unverified.</td><td>BLOCKED</td><td>—</td></tr>
<tr><td>Live POS business records, another authorized device and hosted authorization</td><td>Verify with approved staging records and production identity</td><td>Only isolated Atlas records and local browser fixtures were used.</td><td>NOT TESTED</td><td>—</td></tr>
</tbody>
</table>

## Findings and fixes

- The cloud sync login previously accepted the local token without checking provider credentials. The server now checks the Cloudinary account first and returns a sanitized error when authentication fails.
- A successful upload followed by a failed record save could lose the delivery reference from the retry state. The browser now retains the receipt and reuses it on retry. If a record loses its association, Settings shows a warning while the receipt is retained. Actual assets are retained for historical references.
- Tests cover unauthorized requests, unsupported image signatures, file size, folder checks, provider rejection, immutable asset IDs and protected deletion. Invalid Atlas credentials and a live network timeout were not provoked against the configured services.
- A scan of all eight locally reachable Git commits and the production JS/CSS found no matches for the five configured credential values tested. No credential env files are tracked. The scan does not establish the contents of private or deleted refs, provider logs, or earlier secret values. Rotate any credentials previously shared outside the protected environment.

## Persistence and rollout

In the protected Atlas workspace, shop and invoice settings, catalogue, media metadata, inventory, customers, sales, credits and payments, finance, repairs, simulated reload records, and employees and salaries use the MongoDB snapshot. Browser demo records use LocalStorage. Per-device language, font and icon preferences use separate browser storage. Image bytes stay in IndexedDB and approved copies can sync to Cloudinary. Atlas checkout is paused offline. Returns and hosted staff permissions remain unimplemented.

Replace the rejected Cloudinary credentials in the ignored server environment and rerun the read-only health check and combined test. Follow [Deployment](DEPLOYMENT.md) to identify the active Vercel URL and SHA. Keep hosted cloud writes disabled until trusted server authentication and staging verification are complete.
