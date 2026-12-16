# Scalability options

| Option | Effect | Decision |
|---|---|---|
| Smaller bootstrap projection and bounded invoice queries | Removes old sales, payments, movements and payroll records from counter entry. Cursor pagination and date/receipt search keep history reachable. | Required for the retained-data target. Keep existing navigation and table, with simple page controls and exact invoice reprint. |
| Checkout-specific response and bounded reconnect | Return committed invoice, new revision and changed stock/customer fields. Retry and lookup return the same actor-scoped receipt. | Required. An uncertain checkout must remain recoverable even at large history sizes. |
| Narrow operational saves | Replace the full workspace upload with per-workflow commands. Use server validation, optimistic concurrency, transactional writes and revisions. | Required for every workflow whose current save grows with history. A single shared authenticated transport can carry scoped actions. |
| Server-side report aggregation and indices | Date-bounded sums and exact all-time totals replace browser scans. Add or confirm indices for date, invoice and current supported search keys. | Required for correctness on bounded read paths. Compare totals with legacy results. Let explain plans and synthetic timings guide index additions. |
| Incremental sync or on-demand fetch | Re-read updated slices by revision or page instead of refreshing unrelated data. | Start with on-demand reads and targeted refresh. Plan incremental events only if testing shows a genuine need. |
| Separate backup and recovery path | Preserve one authorized snapshot and original media refs. Stream or page one consistent export and retain portable JSON and an isolated import procedure. | Required. Compare immutable snapshot totals and media bytes, including failures. Keep raw media handling outside routine workspace traffic. |
| Increase hosting limits, compress or buy capacity | May improve transfer or runtime headroom. Cannot eliminate the app's full-history work, default response ceiling, save cap or growing browser memory. | No plan or architecture purchase in this phase. Avoid beta body limits as the primary fix. |
| Archive or purge history | Moving history to a distinct store adds visibility, operational and recovery obligations. Purging loses required records. | Preserve all three years. Start with bounded access to one existing Atlas database and reassess archival only if there is a measured need. |

Keep the stack, roles, Tamil/English labels, receipts and reporting semantics. [Implementation proposal](07_PROPOSED_IMPLEMENTATION_PLAN.md)
