# Cloudinary acceptance

Exact application folders are `gunam-mobile/branding/logos`, `gunam-mobile/branding/backgrounds`, `gunam-mobile/products` and `gunam-mobile/invoices`. The optional diagnostic folder `gunam-mobile/integration-tests` requires its own approval. Scoped app Create/Read and the separate cleanup grant remain unverified for QA. No resource read, delivery or upload occurred in this phase.

All applicable rows use the proposed isolated connected target. See [offline target evidence](01_ENVIRONMENT_READINESS.md) for the current preflight result. This run created no artifacts requiring cleanup. Future artifacts use the [cleanup inventory](10_TEST_DATA_CLEANUP.md).

| ID | Role | Preconditions | Action | Expected result | Actual result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| C01 | Owner and operator | Approved cloud and four folder scopes | Upload via product, shop logo, shop background and invoice logo controls | App preview decodes and exact asset metadata and Atlas reference match | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| C02 | Owner and operator | Inventoried disposable media | Replace and remove media, refresh, re-login and verify historical references | Current asset renders, historical reference remains valid and orphan disposition is known | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| C03 | Owner | Approved upload error fixture | Try JPEG, PNG and WebP plus unsupported and oversized files, then interrupt and retry | Accepted formats deliver, invalid media refused and retry leaves consistent references | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| C04 | Owner and unauthorized role | Approved isolated role test | Test upload permission and interrupted save or repeated media | Denied role writes nothing and staged or orphaned receipts and assets are inventoried | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| C05 | Cleanup operator | Exact public IDs, grant readback and deletion approval | Verify references, remove disposable assets and recheck | No unauthorized deletion and no remaining test orphan | No new execution | BLOCKED | Unconfirmed target, scopes or next-phase approval |
| C06 | Owner | No invoice background control | Upload an invoice background | Invoice logo and shop background are the implemented controls | Unsupported surface | NOT APPLICABLE | Outside implemented UI |
