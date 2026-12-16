# Production deployment checklist

**Verified** applies only to the stated evidence scope. **Pending** needs later action/evidence. **Deferred** denotes an owner decision. **Blocked** has an explicit unmet release gate.

| Gate | Status | Evidence or condition |
|---|---|---|
| Commercial hosting eligibility | Blocked | Hobby historically reported. Obtain account readback and commercial plan approval before business use. |
| Account ownership and recovery | Pending | Confirm shop control of GitHub, Vercel, Firebase, Atlas, Cloudinary, billing and backup access. Record delegated roles and critical recovery contacts. |
| Node and local build | Verified | Node 24, clean local build and regression baseline recorded at `a3915eb`; later acceptance suite passed on `68b16c2`. |
| Production env and release revision | Pending | Verify exact deployed SHA, deployment target, branch mapping and environment scope. Confirm Firebase web/Admin alignment, exact origin and secret integrity with redacted readback. |
| Firebase configuration and staff sign-ins | Deferred | Initial Owner login developer-confirmed historically. Approved target role access, session refresh, expiry, logout and revocation remain open. |
| Atlas permissions and restricted access | Blocked | Last reported broad access exception requires owner review and least-privilege/TLS confirmation. Keep working path until a restricted path is approved and verified. |
| Cloudinary permissions | Deferred | Historical Contributor evidence. Release upload, delivery and exact cleanup grants and readback remain open. |
| Shop custom domain | Pending | Optional, pending owner selection, registrar and DNS. Existing HTTPS hostname remains the proposed initial origin after commercial approval. |
| HTTPS and security headers | Pending | Verify trusted certificate, HTTP redirect, headers, exact origin and authenticated denial responses under hosted approval. |
| Monitoring and error logging | Pending | Confirm log redaction, alert routing, owner access and a verified failure signal. Historical logs cover guards only. |
| Backup procedure and recovery | Blocked | Local export/restore passed. Establish verified daily exports, encryption, Atlas and media recovery drill, and documented time/revision reconciliation. |
| Code and data rollback separation | Pending | Pin approved SHA and prior stable release. Review restoration separately against a tested fixture and define operator response. |
| Reload integrity | Blocked | SEC-01 server-side validation gap requires approved remediation and regression. |
| Capacity | Pending | Verify typical and long-history payloads, expected headroom and transaction timing against Vercel and Atlas. |
| Connected acceptance | Deferred | Phase 08 paused by owner. Historical hosted matrix remains 3 PASS and 15 BLOCKED. |
| Physical barcode scanner | Pending | Application keyboard scan passed historically. Test device, Enter suffix and real SKU/IMEI labels. |
| Physical thermal printing | Pending | Chromium 58 mm and 80 mm evidence exists for English and Tamil. Driver, paper, fed receipt, cutter and readability still need device verification. |
| Client acceptance and training | Pending | Use approved disposable profile, basic sale/credit, stock, repairs/payroll, reprints, outage and backup procedures. Record client sign-off. |
| Production deployment and final handover | Blocked | Commercial, financial, security and recovery gates remain open. |

[Independent QA evidence](../release-verification/RELEASE_READINESS.md) · [Phase 08 hosted matrix](../connected-acceptance/06_HOSTED_ACCEPTANCE_MATRIX.md) · [Hardware checklist](../../docs/HARDWARE_QA.md)
