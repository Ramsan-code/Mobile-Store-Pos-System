# API guide

See [action contracts](API.md) and [access control](RBAC.md). The SPA uses POST /api/atlas with X-Atlas-Action. Firebase requests require the allowed origin, bearer ID token and authorized active profile. Never put credentials in examples or logs.

| Action family | Purpose |
|---|---|
| account, session | Identity and account administration. Login can write activity metadata. |
| workspace:v1, catalog:v1 | Scoped pages, catalogue operations and revision-bound changes. |
| counter:v1 | Bootstrap, page, quote, checkout and lookup. Retain the original request key across uncertain results. |
| history:v1, finance:v1 | Invoice, payment and customer lookup, financial entries, statements and paging. |
| purchase:v1, lease:v1, warranty:v1 | Dedicated commands with separate authorization and posting gates. |
| read, save, backup, checkout | Legacy workspace and recovery operations. Backup can record an audit event. |
| /api/cloudinary | Separate protected media handler. Confirm both provider receipt and workspace reference. |

## Write validation · 2026-12-25

No new endpoints. New ordinary credit receipts accept id, customerId, kind, method, amount and receivedAt. Use Cash or Card and positive exact cents. New manual movements and receipts use UTC timestamps with seconds and optional three-digit milliseconds. The current browser sends ISO strings ending in Z. Invalid updates return 422 before persistence. For example, a movement attached to the wrong IMEI returns stock. Reload stale revisions before retrying. Treat an uncertain checkout as pending until lookup resolves it. See [rules](BUSINESS_RULES.md).
