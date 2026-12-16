# Stage A API contracts

All calls are authenticated `POST /api/atlas` with existing origin and expected role checks. Action names include the counter contract version. Successful v1 responses include `version: 1`.

| Action | Request | Response |
|---|---|---|
| `counter:v1:bootstrap` | No JSON body | Revision, schema version, settings and exact saved sale count. No historical rows. |
| `counter:v1:page` | Section, revision and optional exclusive cursor | Up to 64 records and next cursor. Allowed sections are categories, active products, available serialized stock, customers and media metadata. Revision change returns 409 before producing a mixed snapshot. |
| `counter:v1:checkout` | Existing cart, method, customer, discount, amount, checkout key and workspace revision | Committed sale, revision, optional historical receipt logo metadata and changes to affected product stock, unit status and customer balance. Exact replay returns the sale with `changes: null`. |
| `counter:v1:lookup` | Existing checkout key | Actor-scoped committed sale and optional receipt logo metadata. The server returns no delta because current stock may include other changes. |

The counter JSON commands are limited to 256 KiB and direct responses to 1 MiB. Page splits use encoded byte size as well as record count. A malformed command, a stale revision and a known receipt that cannot fit its response are rejected using existing error conventions. Receipt size is checked before a new checkout mutates any documents. Oversized bootstrap or individual page records fail explicitly. Legacy paths still have their earlier budgets and contracts.

Cashiers receive the existing cost and customer projections. Invoice branding, payment, stock movement, sale, audit, customer balance and key records keep their original collections and shapes. The role profile is trusted server state. The loopback development token continues using the legacy API.

[API handler](../../server/atlas/handler.mjs) · [Repository](../../server/atlas/repository.mjs) · [Browser transport](../../src/repositories/atlasRepository.ts)
