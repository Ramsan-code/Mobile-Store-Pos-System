# History v1 API contracts

All actions use authenticated, exact-origin `POST /api/atlas` and include the existing expected-role check. The actions accept at most **256 KiB** of JSON. Successful replies include `version: 1` and fit within **1 MiB** checked as serialized UTF-8 JSON. Paged requests accept `limit` from 1 through 64, default 30, and an optional opaque `cursor`.

| Action | Parameters and result | Roles |
|---|---|---|
| `history:v1:session` | Empty object. Returns the root settings, schema, revision and optional shop logo metadata. | Owner, Manager, Cashier |
| `history:v1:sales` | Optional `from`, `to`, `method`, literal `query`, exact `imei`, exact `serial` or `customerId`. Returns summaries, line counts and next cursor. | All three. Explicit customer filter is Owner/Manager and serial joins require catalog access. Cashiers can search customer names already on invoices. |
| `history:v1:payments` | Optional `from`, `to`, Cash/Card `method`, `customerId` and `saleId`. Returns linked ledger records and next cursor. Credit tenders remain represented on the sale. Cash collected on a credit sale and later repayments retain their separate ledger entries. | Owner, Manager |
| `history:v1:invoice` | Exact stored invoice number or sale ID. Returns the historical sale, original receipt balance, optional media, legacy brand and linked serials. Authorized staff receive the linked customer's current record. The sale ID can be used to query linked payments. | All three. Cashier reply excludes line cost and the linked customer record. |
| `history:v1:customers` | Optional literal `query` across ID, name, phone and email. Returns directory fields plus stored outstanding balance, one page at a time. The UI requires a search value for this lookup. | Owner, Manager |
| `history:v1:units` | Exact IMEI or serial. Returns unit ID, product ID, IMEI, serial, status and received date. | Owner, Manager |

Paged responses include only the page, next cursor and read revision. The server signs the cursor with a domain-separated HMAC and binds it to user, shop, role, action and filters. The secret defaults to the configured server-side Firebase Admin key. An optional server-only `HISTORY_CURSOR_SECRET` can provide a separate stable key. Key changes expire cursors. Bad limits, dates, cursor signatures and unsupported inputs are rejected. A changed revision returns HTTP 409 so the browser can restart from the first page. Missing exact invoices return 404. Tall individual records that cannot fit fail safely with HTTP 422 `size`.

[Handler](../../../server/atlas/handler.mjs) · [Server queries](../../../server/atlas/history.mjs) · [Browser transport](../../../src/repositories/atlasRepository.ts)
