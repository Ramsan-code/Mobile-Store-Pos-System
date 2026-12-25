# Data model and integrity map

The [v4 data dictionary](DATABASE.md) remains authoritative. No schema or seed change in this cycle. See server/atlas/schema.mjs for logical keys and repository.mjs for storage and index creation.

| Aggregate | Relationships and controls |
|---|---|
| Shop | shop_settings holds one shop revision and settings. auth_profiles links a verified UID to access. auth_audit records activity. |
| Catalogue | Product category references categories. Optional product image links media. Product SKU and barcode have partial unique keys. |
| Inventory | stock_units.productId and stock_movements.productId link products. Unit ID identifies the device movement. IMEI has a partial unique key. Movement history indexes product and time. |
| Billing | Sales snapshot items, price, invoice identity and customer. Invoice number has a partial unique key. Payments link customer or sale. Customer and receipt time are indexed. checkout_requests tracks retries. |
| Other sources | Repairs connect customer and consumed parts. Credit reloads affect customer balances. Salary records reference employees. Lease events reference sales. |
| Purchasing | supplier_purchases, supplier_returns, supplier_ledger and restricted supplier_identity use a dedicated service. Check recovery scope before enabling posting. |
| Reporting | Income, expenses, payments and cost snapshots feed reports. There are no general journal lines or period locks. |

Core documents use _id, record and order. Application validation enforces references and immutable history. The MongoDB envelope validator alone cannot enforce these relationships. Selected money fields are encoded as Decimal128 from cents. Lease components use integer cents. Repository transactions use snapshot reads, majority writes and revision checks. Index definitions are source evidence only.

Before any future migration, inventory orphan IDs, reconcile balances, rehearse restore on a disposable copy, compare row counts and monetary totals, and test rollback before enabling writes. New unique keys must account for the approved branch and company scope.
