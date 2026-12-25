# POS and ERP master plan

Reviewed 2026-12-25. The existing Gunam Mobile application is a single-shop POS. The ERP brief expands the target scope. Preserve the current brand, data and routes during development. Production and client handover remain **NO-GO**.

Use the [task register](MASTER_TODO.md), [workflow audit](WORKFLOW_MATRIX.md), [defect log](BUG_TRACKER.md) and [cycle evidence](IMPLEMENTATION_PROGRESS.md) together. ERP phase numbers are independent of the existing [release roadmap](ROADMAP.md). Release Phase 08 and Stage C remain deferred.

## Dependency order

| ERP phase | Deliverable and exit condition |
|---|---|
| 00–01 | Inventory source paths, transaction boundaries and gaps. Establish local regressions before changing storage. See [architecture](SYSTEM_ARCHITECTURE.md), [data](DATABASE_SCHEMA.md), [API](API_DOCUMENTATION.md). |
| 02 | Approve company, branch and warehouse boundaries. Test assigned, unassigned and revoked access on reads, writes, exports and jobs. |
| 03 | Scope identifiers, prices, tender types and customers to the approved model. Rehearse additive migration and rollback on disposable copies. |
| 04 | Reconcile serialized and quantity inventory, opening balances and movement history. Require balanced paired transfers and a valuation policy. |
| 07 foundation | Before live purchasing or checkout, establish approved accounts, balanced journal entries, posting keys, reversal links and period locks. Prove rollback with stock and receivables in one transaction. |
| 05–06 | Link receiving to purchase documents exactly once. Reconcile supplier payments, cashier shifts, invoices, credit and tender totals. Keep returns behind policy approval. |
| 07 completion | Reconcile inventory, customer and supplier subledgers to the trial balance. Verify close, corrections and financial statements. |
| 08–10 | Add order fulfillment, scoped reporting and CRM after the ledgers agree. Verify partial fulfillment and payment allocation. |
| 11 | Extend payroll and integrations only with verified statutory configuration, authorization and retry controls. |
| 12–13 | Run [acceptance checks](TESTING_CHECKLIST.md) and follow the [release gates](DEPLOYMENT_GUIDE.md). |

## Decisions pending

The owner must establish the company structure, opening balances, valuation, tax treatment, approval limits, return conditions and private evidence retention. No statutory rates inferred. Keep simulated carrier, payment and local purchase operations separate from external settlement. Local integrity fixes can proceed independently of those decisions.
