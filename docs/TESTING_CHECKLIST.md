# ERP verification checklist

Use Node 24 and credential-free synthetic fixtures. [Run evidence](TESTING.md) distinguishes environments. A checked item covers only the named boundary.

- [x] jsdom POS credit at the exact limit, excessive debt and fractional-cent tender, single stock change and persisted payment.
- [x] Schema checks for partial cash and full card repayment, invalid amount, customer, metadata and calendar date.
- [x] Scoped simulated API rejection with unchanged revision and absent payment, followed by a valid save.
- [x] Simulated device receipt, reservation, wrong unit, duplicate movement, zero-delta status transition and removal rollback.
- [x] Run Vitest and TypeScript/Vite build. Review warning and source diff.
- [ ] Run client browser, Tamil and English scaling, real scanner and physical print checks separately.
- [ ] On approved isolated infrastructure verify concurrent last-unit checkout, stale access, timeout lookup, duplicate posting and rollback with actual Atlas transactions.
- [ ] Verify partial GRN, returns, split tender, declined payment, tax, credit notes and two-branch isolation after implementation.
- [ ] Reject unbalanced journals and closed periods. Reconcile trial balance and supplier/customer statements after restoring a disposable backup.

Follow the [shop checklist](TESTING.md#client-acceptance-checklist) for handover.
