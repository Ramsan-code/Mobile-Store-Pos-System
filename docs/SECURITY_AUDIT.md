# Security review · 2026-12-25

Local source and simulated transaction review. No provider configuration, production audit, penetration test or fresh dependency advisory scan. See [security baseline](SECURITY.md), [permissions](RBAC.md) and [acceptance scope](ACCEPTANCE_ENVIRONMENT.md).

| Priority | Finding | Control or required evidence |
|---|---|---|
| P0 | Shared shop root and global identifiers cannot guarantee tenant segregation | ERP-01 and ERP-02 must cover reads, mutations, retry keys, backups and reporting before multiple shops share infrastructure. |
| P0 | Invalid timestamps could remove a receipt from date-based reporting. Movement IDs could describe a different device. | POS-01 and INV-01 enforce new-event validation in the common update path. Historical anomalies require separate review. |
| P0 | Purchasing holds restricted seller information. Live recovery unverified. | Keep release gates closed. Verify key separation, least privilege, recovery and exact cleanup under ERP-12. |
| P0 | Demo storage and role picker are browser controlled | Keep synthetic data only. Verify disabled and revoked identities at the server for connected acceptance. |
| P1 | Existing review flags process-local throttling, hosting headers and Atlas network policy | Recheck in an approved environment. No inference about current provider settings. |

Preserve origin checks, server-side profile lookup, scoped projections and request limits. Check the active role again on sensitive changes. Keep private evidence, bearer tokens and credentials out of reports and exports.
