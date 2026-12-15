# Defensive security audit

The scoped review covered the documented Firebase identity path, Atlas role gates, the origin boundary, Cloudinary upload validation and the locked production dependency tree. Local credential-free contract checks returned the expected method, origin and configuration responses. Firebase production-mode identity, role enforcement and scoped media errors have existing simulated tests. Demo roles are for training.

- Both function handlers set JSON content type, `no-store` and `nosniff` in source. The hosted edge configuration and browser security headers need separate verification.
- The backend requires a verified Firebase identity and active workspace profile for connected actions. Source and simulated tests cover permission checks for checkout, backup, branding and account management. Real identity issuance, token refresh, revocation and cross-account behavior remain blocked by unavailable isolated provider identities.
- Cloudinary upload source limits image type and size and uses purpose-scoped authorization. Existing tests exercise rejection cases and upload coordination with simulated providers. Actual provider grants and folder cleanup require the approved connected setup.
- The public npm advisory query for the production dependency tree returned zero advisories at the time of the run. This is a lockfile advisory check. [npm audit documentation](https://docs.npmjs.com/cli/commands/npm-audit/) · [Machine-readable result](test-results/npm-audit.json)
- Only `.env.example` is tracked among current `.env*` paths. The final acceptance runs used clean exports without local environment files. A Git-history secret scan and full browser asset secret audit were outside this run.
- Application CSP and deployed response headers, hosted rate limiting and sign-in abuse protection, live Atlas least privilege, test project boundaries, and Cloudinary ACL review remain open. Provider scope remains subject to the existing approval rules.

No confirmed security vulnerability was established in this limited run. The Atlas network rule and production posture remain documented separately. [Project security record](../docs/SECURITY.md) · [Local API evidence](test-results/localhost-api.json)
