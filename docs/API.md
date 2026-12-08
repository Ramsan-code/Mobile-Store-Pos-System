# Atlas development API

Use `POST /api/atlas` with the same-origin development bearer token and an `X-Atlas-Action` header. Writes accept up to 4 MiB of JSON.

- **read** loads a consistent initialized workspace snapshot.
- **save** validates the supplied v4 snapshot against the current shop revision and writes the changed records.
- **checkout** accepts the revision, UUID idempotency key, product/unit IDs and quantities, customer ID, method, discount and payment. It computes and commits a sale and returns the updated workspace and receipt.
- **lookup_checkout** accepts an idempotency key and returns the recorded receipt for a previously committed checkout.

Errors use a short code with no database connection details. A conflict returns 409 and requires a refresh. A missing workspace returns 404. Invalid changes return 422. Database unavailability returns 503. Hosted requests return 403 before a MongoDB connection is opened.
