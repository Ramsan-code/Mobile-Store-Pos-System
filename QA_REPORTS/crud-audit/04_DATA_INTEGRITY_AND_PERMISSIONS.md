# Data integrity and permissions

- Owner and Manager use their current catalog and customer permissions. Cashier retains counter reading and checkout. Direct unauthorized workspace saves are rejected. Authenticated employee and account management remain Owner roles.
- An eligible IMEI removal requires a single matching movement for that unit and a stock decrement. Sales, returns and repair references are checked. The unit, quantity and movement are committed in one transaction. Older movement history remains readable.
- Duplicate, stale and concurrent saves use the existing revision check. The application waits for persistence before reporting success. There is no record-specific DELETE endpoint. Submitting a new snapshot that omits an already absent ID does not delete it again.
- Product checks include stock, units, movements, sale and return line identities and SKU history. Category checks include child and product references. Customer checks include outstanding balance, linked sales, repayments, credit reloads, repairs and older sales linked by customer name.
- Account disabling preserves the employee profile. Employee archiving preserves salary and advance history and does not change sign-in access. A demo administrator cannot disable the last active administrator. The authenticated server rejects Owner lifecycle operations and checks disabled status on each protected request.
- The authenticated transaction records the target ID in its audit event. Sales, payments, expenses, income, reload and payroll rows retain existing immutability protection. A paid repair retains its customer, ticket number and received date.
- Product images are retained. No Cloudinary deletion or storage policy changed.

## Compatibility and rollback

Old v4 objects without Customer.active still load as active. New backups retain the optional field and are readable by the updated code. The previous server rejects the new field, so keep the compatible validator when rolling back only the frontend. Rehearse any full rollback with a fresh isolated copy and preserve record IDs and transactions. A rollback cannot recreate intentionally deleted records without a backup and should not replace newer posted transactions with older data.
