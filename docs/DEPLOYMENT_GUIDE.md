# Release gates

**NO-GO** for production and handover. The local build does not authorize a push or deployment.

1. Use Node 24. Run the local suite and build. Review [deployment configuration](DEPLOYMENT.md) and retain previous artifacts for rollback.
2. Obtain separate owner approval for the [isolated environment](ACCEPTANCE_ENVIRONMENT.md), exact cleanup, credentials and any provider changes. Login and export write metadata.
3. Only after Preview approval, verify the project, revision, URL, Node runtime logs and Owner dashboard reload. Record Atlas readback, Cloudinary upload, reference persistence, restore and scoped cleanup separately.
4. Keep live purchasing and sales behind inventory and accounting readiness. Resolve [open tasks](MASTER_TODO.md), hardware checks, capacity and permission regressions before requesting a separate production decision.
5. On failure stop writes, preserve evidence and follow the approved rollback plan. An application rollback cannot reverse financial records. Never restore over production as a test.

No deployment, migration, provider operation or automatic promotion was run in this cycle.
