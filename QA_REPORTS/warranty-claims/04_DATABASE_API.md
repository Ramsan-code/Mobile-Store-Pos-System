# Database and API

Optional v4 fields add structured product warranties, original checkout provenance, sale-line policy snapshots and historical identifiers. Existing invoices keep their original values. An authenticated historical lookup can also verify a pre-extension invoice against the original checkout receipt. A separately audited warranty verification record links the evidence to the sale line.

The warranty_claims and warranty_verifications collections are separate from everyday workspace reads and included in protected backups. The existing stock collections record approved negative movements and the Warranty issued status for replacement units. Existing workspace setup declares the warranty, sale and lookup indexes. Hosted indexes were untouched.

Use authenticated POST /api/atlas with the following X-Atlas-Action values:

| Action | Purpose |
| --- | --- |
| warranty:v1:lookup | Verified purchase and eligibility search, capped at 25 results |
| warranty:v1:list | Filtered and counted pages of 10, 25 or 50 rows with approval and status counts |
| warranty:v1:detail and warranty:v1:receipt | Scoped claim and receipt retrieval |
| warranty:v1:verification | Historical evidence and decision. Full correction history is Owner-only |
| warranty:v1:write | Intake, verification, edits, custody, resolution, approvals and collection |

Pagination sorts by received date and ID and rejects stale revisions. A mutation uses role authorization, an exact action payload, a stable request UUID and the current workspace revision. The repository commits inventory, claim and audit changes in one transaction. A committed UUID can be retried without repeating its side effects. Hosted posting is disabled. Only the disposable loopback API test harness opts into authenticated writes.
