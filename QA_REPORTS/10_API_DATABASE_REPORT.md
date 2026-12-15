# API and database report

The demo Vite server exposed two endpoint routes. A GET to Atlas returned 405 `method`. Atlas POST without an Origin returned 403 `origin`. Same-origin Atlas and Cloudinary POSTs returned 503 with `configuration` and `unconfigured` respectively. These four browser-independent contract checks passed and did not require connected providers. This verifies that the audited demo has no working provider bindings.

The existing suite uses simulated auth, transaction, validation, account, Cloudinary and media recovery cases. Browser evidence covers LocalStorage writes for sales, stock, invoices, payments, credit balances, repairs and other synthetic records. The upload case compared recovered IndexedDB bytes after a refresh against the original synthetic PNG byte count. The backup case used an actual browser download and uploaded the saved JSON through the restore form.

Atlas connectivity, indexes, query plans, durable transactions and production recovery require authorized isolated database access. Connected Firebase and Cloudinary require isolated identities, folder grants and cleanup. The 18-item hosted acceptance matrix remains three PASS and 15 BLOCKED.

[Local API results](test-results/localhost-api.json) · [Provider setup](../docs/ACCEPTANCE_ENVIRONMENT.md#operator-run-card-for-localhost)
