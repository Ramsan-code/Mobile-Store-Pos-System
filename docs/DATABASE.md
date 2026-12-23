# Database Schema

## Optional v4 sticker settings

`settings.sticker` holds the shop sticker layout. The synthetic seed uses the 50 × 30 mm default. Existing v4 snapshots without this field still load. The shared validator in `shared/sticker-settings.mjs` checks dimensions, four margins, signed offsets, gaps, module and bar sizes in mm, label font in points, DPI, rotation, copies and the six visibility flags. Only the Owner settings save can publish it. Device overrides remain in browser storage. No product identifiers, sticker samples or print jobs are persisted by test printing.

## Optional v4 warranty records

Structured product warranty policy and sale-line snapshots are optional on older records. Separate warranty claim and verification collections are included in protected backups. Routine stock edits cannot create or recycle Warranty issued units or append warranty movements.

## Phone leases in v4 snapshots

Phone leases add optional immutable `sales.lease` terms and `paymentMethod: Lease` on the handset sale. The existing `payments` collection stores a down payment, repayments and dated reversals. Events keep linked sale and customer IDs, sequence, receipt identity, exact installment component allocations, payment amount, dates and recording actor. A reversal adds an event and references the original payment. The original event is immutable. The existing product, stock unit and movement collections record the handover only once. Amounts in the lease terms and component snapshots are integer LKR cents. Existing v4 backups without leasing fields remain supported. [Compatibility and rollout](../QA_REPORTS/phone-leasing/README.md)

## Optional v4 finance metadata

General income and expense records support optional `reference`, `notes` and `party`. The party object stores an existing customer, employee or supplier `type`, its stable `id` and the saved display `name`. Missing party references remain unassigned. New transactions verify existing active records, and customers linked to a posted finance entry cannot be hard-deleted. Opening balances, supplier payables and internal account transfers have no independent ledger in v4. Finance date indexes are registered by workspace setup. Keep schema and read compatibility when rolling back the UI after new fields have been written.

## Optional v4 business fields

Existing product `unitPrice` remains the cash price. `creditPrice` and `discountPrice` are optional. New sale lines can store `priceType`; the transaction keeps the actual `unitPrice` and `unitCost`. Owner approval when approving a loss is stored in `sales.lossApproval` and authenticated audit history.

`settings.reloadCommissions` is optional. Complete settings yield `commissionMethod`, `commissionRateBps` and `expectedCommission` snapshots. Actual deferred receipts link through `incomes.reloadId`. Repairs add optional accessory fields, `collectedOn` and append-only `parts`. Stock-backed parts share IDs with their negative `stockMovements`; already billed parts reference a sale and add no repair cost. Existing data and schema version remain valid. [Compatibility and rollback](../QA_REPORTS/client-business-enhancements/README.md#compatibility-and-rollback)

`src/data/db.json` is the fictional seed source (schema version 4). `revision` tracks browser saves. Settings include store details, LKR and `Asia/Colombo`.

Collections: `categories`, `media`, `users`, `employees`, `customers`, `suppliers`, `products`, `stockUnits`, `stockMovements`, `sales`, `payments`, `returns`, `expenses`, `incomes`, `repairs`, `reloads`, `salaryPayments`, `auditLogs`.

Schema includes individual phone `StockUnit` records (IMEI, serial, color, condition, status, cost, received date); quantity movement deltas; sale lines and optional unit costs; payments with sale/customer references and payment type; operating expenses/income; repair ticket charge/cost/payment dates; simulated reload provider, number, cost, charged amount, profit and payment mode; employee and salary payment records. Payment methods are Cash, Card and Credit. Reload providers are Dialog, Mobitel, Hutch and Airtel. All seed content is fictional.

The checked-in demo seed has two users, two customers, six products, twelve phone stock units, two sale records with line items and payments, four repair tickets, employee profiles, and sample finance, reload and salary entries. Do not store passwords or card details.

LocalStorage key: `mobile-store-pos-db-v1`. The repository validates versions and collection shapes. Version 1 first converts legacy aggregate phone quantities to placeholder units. Versions 1–3 migrate to v4, preserving operational records and filling missing collections from the older schema with empty defaults. Imported JSON is validated and migrated before it replaces browser state. Browser code cannot update the bundled JSON. Update types, seed, validation/migrations and this document together for schema changes.

## Version 4 additions

Shop settings include contact details, branding and invoice controls. Categories use stable IDs with editable English/Tamil names and ordering. The optional `Category.parentId` points to a top-level category ID in the same workspace. It is absent on roots. `Product.category` still stores one assigned category ID, which can now be either a root or a child. The root is derived from that record. Moving a child changes only its parent reference. Existing category IDs and product assignments remain valid. The schema version, flat demo seed, and collections stay the same. The server validates depth, parent existence, active status, sibling names, product references, and archive safety. IMEI tracking remains independent of category labels. Customers may set the optional v4 field Customer.active to false after settling their balance. Missing means active, so existing seed rows and older backups remain compatible. Archived customers stay linked to existing transactions and are blocked for new sales, credit reloads and repair assignments. The existing workspace save action allows unused product, empty category and unreferenced customer deletions only after checking dependencies against the pre-change snapshot. Users may link to employee IDs. Employees can store email. New sale records capture invoice branding, contact visibility and text alongside unchanged item price and purchase-cost snapshots. Existing sales and employee payments are preserved. Audit records store important administrative actions. Image metadata identifies the immutable blob in IndexedDB.

## Optional hybrid media metadata

Version 4 media records can use the `hybrid` provider with `cloudinaryPublicId`, `secureUrl` and `syncStatus`. Older v4 metadata defaults to local-only behavior. The bundled seed continues to initialize an empty media collection. IndexedDB keys and sales snapshots are preserved.

## Atlas storage

See [Atlas collections and indexes](MONGODB.md). The database stores an existing v4 record per MongoDB document, with optional customer address and shop-wide display defaults. Existing browser seed and operational records remain valid.

The live audit used `integration_test_records` in the development database. The temporary record was verified absent after cleanup. Business collections were outside the live write test.

## Firebase account and media collections

`auth_profiles` uses Firebase UID as the string `_id` and stores the shop, normalized email, display name, optional phone and employee ID, role, status, timestamps and latest sign-in. Unique indexes cover shop/email and optional shop/employee. `auth_setup` stores the single-use bootstrap marker. `auth_audit` stores server actions with actor, target, UTC timestamp and shop, indexed by shop and time. `cloud_upload_receipts` records the server-verified Cloudinary public ID, purpose, delivery URL and shop. New `checkout_requests` records also store the verified actor for scoped receipt recovery. The business schema stays at v4 and the demo seed is unchanged.

An empty Firebase-managed workspace starts at revision 0 in `shop_settings`. Business collections, including legacy `users` and `media`, start empty. Authenticated settings writes validate business records through the v4 schema and derive privileges from the active Firebase profile. See [Database Initialization](DATABASE_INITIALIZATION.md).

## Employee access profile fields

Authenticated profiles can carry `access: { version, grants, updatedAt }` and an internal `operationSequence` used to serialize employee writes with permission changes. Missing `access` indicates legacy defaults. An explicit empty grant array represents a restricted account. The `auth_setup` document `permission-templates` contains versioned Manager, Cashier and Repairer defaults. The existing `auth_audit` collection retains permission changes with the target login UID, linked employee ID, reason, administrator UID, timestamp, version and complete grant diff. No seed or business schema migration is required.

## Minimum prices and discount snapshots

Products support optional `minimumPrice` and server-managed `pricingVersion` in schema v4. The bundled legacy seed deliberately omits minimum prices. Only approved Owner edits set them. An employee login profile can hold `discountPolicy` with `manual` and `maximumBps`. Policy changes share the existing optimistic access version and audit transaction. Checkout records save optional pricing snapshots with canonical reference, discounts, allocated amounts, net line revenue, minimum and pricing version. Sale pricing records carry the discount percentage, amount, gross profit and staff identity. Existing sale records and backups keep their original values.

## Bounded product catalogue reads

The Products page reads current category metadata and paginated product documents. The catalogue summary groups products by stored category ID, rolls children into the parent total and lets the Owner identify existing unresolved IDs. Checkout and stock records keep their existing references. Existing legacy orphaned IDs can be retained as-is during an unrelated validated update. New assignments must point to a valid category. The bounded catalogue and product-device indexes are declared in the existing initialization path. No production schema migration was run.

## Supplier inward stock and payable ledger

The Atlas-only purchasing module adds `supplier_purchases`, `supplier_returns`, `supplier_ledger` and `supplier_identity`. Purchase and return monetary values use integer LKR cents. The existing serialized stock record stores acquisition cost and price terms in LKR through the normal Decimal128 conversion. A purchase links its catalogue lines, stock units and movements with stable IDs. `supplier_identity` contains encrypted reference payloads on a separate Owner-only path. No demo seed changes are needed for these optional fields. See [schema and architecture notes](../QA_REPORTS/purchase-management/02_EXISTING_ARCHITECTURE.md).
