# System health diagnostics

Run `npm run test:cloud` with Node 24 from the repository root. This developer-only CLI uses the same development environment loading as Vite. It reports the application version, timestamp, status, safe result and elapsed milliseconds. It checks the configured services directly without creating or modifying records. Add `-- --local-port=5173` while a loopback Vite server is running to check its API guards and Cloudinary authorization. No hosted health page or public endpoint is provided.

Statuses are **PASS** for verified results, **FAIL** for rejected or broken checks, **WARNING** for a result needing follow-up, **BLOCKED** when a prerequisite fails, and **NOT TESTED** for checks that a read-only run skips. A failed or blocked check returns a nonzero exit code. A successful pooled ping measures the existing connection, while the first Atlas timing includes connection setup.

Use `npm run test:mongodb`, `npm run test:cloudinary`, or `npm run test:integration` for tests that create temporary records or assets. Use a development/staging/test database and a development Cloudinary configuration. The write modes record and verify cleanup. A Cloudinary cleanup failure reports only the generated test public ID for manual recovery.

The final verification passed read-only Cloudinary authentication after correcting the cloud slug. The live signed upload still returned HTTP 403. A read-only PASS verifies authentication and connectivity. Run `npm run test:integration` to verify upload authority and combined operations separately. See [final verification](CLOUD_INTEGRATION_TEST.md#final-verification-on-2026-12-08).

The rotated credentials passed the read-only health command. The live combined command still fails on asset creation. The CLI recognizes Cloudinary’s missing Create permission response and reports a sanitized reason.

Image-writing diagnostics require a verified Manager assignment on the disposable folder. The command uses the existing key by default. A test-only key in a short-lived shell or protected file is optional. [Setup](CLOUDINARY.md#one-time-folder-authorization)

## Post-grant verification on 2026-12-08

Cloudinary authentication passed. The Atlas ping failed with a server selection timeout in all three runs from the verification environment. See the [measured results](CLOUD_INTEGRATION_TEST.md#post-grant-verification-on-2026-12-08).
