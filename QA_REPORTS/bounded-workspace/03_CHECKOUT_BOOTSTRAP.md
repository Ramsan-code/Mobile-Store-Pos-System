# Stage A checkout and bootstrap

The Firebase gate loads the bounded counter package before mounting the authenticated workspace. Direct POS entry, manual POS reload and checkout recovery use this package. The POS keeps its saved sale count and refreshes current catalog and inventory rather than using historic invoices. The browser aborts a route transition read when navigating away, and a rejected or incomplete scope never enables edits. Checkout replay or lookup acknowledges the receipt and reloads the current counter rather than treating the receipt's revision as a complete stock snapshot.

The repository calls the existing pricing, stock, credit and invoice rules with just the cart products, categories, selected stock units and customer, plus invoice numbers matching the current Asia/Colombo date prefix. It writes shared revision, affected stock and credit, immutable sale/payment/movements, audit and idempotency record together. A sold IMEI disappears from sellable units after refresh. Existing reports and invoices still read the legacy full view when opened.

## Verification scope

The direct service tests use an in-memory adapter with serialized transactions and rollback injection. Browser tests drive the built Firebase-mode app, with Firebase identity responses simulated locally and real API handlers handling serialized HTTP. They exercise cashier cash and credit, Manager readback and reprint, concurrent card checkout for one IMEI, stale refresh, broken transport before and after commit, same-key retry, old-backend response, and Owner route switching. Real Mongo driver retries, Atlas index plans and hosted errors remain deferred. [Regression results](10_REGRESSION_RESULTS.md)

The new path still counts the sales collection and queries the daily invoice prefix. Legacy collections need no migration for the Stage A wire contract. A real Atlas explain and timing review should confirm index support for the prefix query and append-order lookups when authorized. Existing app checkout and generic save use the same root revision while the compatibility window is open. High parallel save traffic can legitimately trigger refresh.

[Bounded API](02_API_CONTRACTS.md) · [Compatibility and rollback](08_COMPATIBILITY_ROLLBACK.md)
