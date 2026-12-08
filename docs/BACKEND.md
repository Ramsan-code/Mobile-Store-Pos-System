# Backend

- `server/atlas/connection.mjs` validates runtime configuration and reuses a bounded MongoClient pool.
- `server/atlas/schema.mjs` validates record fields, identifiers, monetary precision, relationships, inventory adjustments, credit changes and append-only financial history.
- `server/atlas/repository.mjs` reads transaction-consistent snapshots and commits supported changes using a shop revision comparison in a MongoDB transaction.
- `server/atlas/checkout.mjs` supplies server-calculated invoice numbers, price and cost snapshots, payments, stock movements and customer credit.
- `server/atlas/handler.mjs` serves the protected loopback API. `api/atlas.mjs` is the fail-closed Vercel entry.

The frontend preserves its existing modules by exchanging a bounded workspace snapshot. Checkout sends a cart and payment intent instead of financial records. The snapshot design is intended for development and a small dataset. Production needs scoped, paginated endpoints, per-role response filtering and load verification, and should use aggregation pipelines for larger reporting workloads.
