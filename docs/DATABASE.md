# Database Schema

`src/data/db.json` is the fictional seed source (schema version 3). `revision` tracks browser saves. Settings include store details, LKR and `Asia/Colombo`.

Collections: `users`, `employees`, `customers`, `suppliers`, `products`, `stockUnits`, `stockMovements`, `sales`, `payments`, `returns`, `expenses`, `incomes`, `repairs`, `reloads`, `salaryPayments`, `auditLogs`.

Schema includes individual phone `StockUnit` records (IMEI, serial, color, condition, status, cost, received date); quantity movement deltas; sale lines and optional unit costs; payments with sale/customer references and payment type; operating expenses/income; repair ticket charge/cost/payment dates; simulated reload provider, number, cost, charged amount, profit and payment mode; employee and salary payment records. Payment methods are Cash, Card and Credit. Reload providers are Dialog, Mobitel, Hutch and Airtel. All seed content is fictional.

The checked-in demo seed has two users, two customers, six products, twelve phone stock units, two sale records with line items and payments, four repair tickets, employee profiles, and sample finance, reload and salary entries. Do not store passwords or card details.

LocalStorage key: `mobile-store-pos-db-v1`. The repository validates versions and collection shapes. Version 1 migrates to v2, preserving records and converting legacy aggregate phone quantities to placeholder units; v2 migrates to v3 by adding the new operational collections and optional fields with safe defaults. Imported JSON is validated and migrated before it replaces browser state. Browser code cannot update the bundled JSON. Update types, seed, validation/migrations and this document together for schema changes.
