# Initialize the Gunam Mobile Atlas development workspace

Use Node 24 and the existing ignored `.env`. The initializer uses the same MongoDB driver and schema as the POS. It checks `POS_AUTH_MODE=firebase` and an explicit database ending in `_dev`, `_staging` or `_test`, including a suffixed namespace. It rejects a different database or URI supplied by the shell.

```sh
npm run db:init -- --dry-run
npm run auth:init-owner -- --check ramsandota@gmail.com
```

The default `npm run db:init` also runs read-only. The dry run pings Atlas and checks for a shop settings root and existing workspace records. If it finds data without a shop root, resolve the data or migration separately before initializing. An existing root is left as-is.

Once the designated operator approves empty setup, apply the initialization.

```sh
npm run db:init -- --apply
```

The command creates the POS collections and indexes, then writes and reads back the v4 shop settings root at revision 0 in one transaction. The settings use Gunam Mobile branding, LKR, Asia/Colombo, English, 115% display size, and standard invoice display options. The contact fields are blank for the Owner to complete. Collections for media and upload receipts start with no images or references. Roles come from the existing permission map and Firebase profiles. All business collections are empty. Rerunning the command after a successful apply leaves settings, revisions, accounts and records in place.

## Collections and indexes

| Area | Collections and indexes |
| --- | --- |
| System | `shop_settings`, `migration_records` and `checkout_requests`, using their `_id` keys |
| Business | `users`, `categories`, `media`, `employees`, `customers`, `suppliers`, `products`, `stock_units`, `stock_movements`, `sales`, `payments`, `returns`, `expenses`, `incomes`, `repairs`, `reloads`, `salary_payments` and `audit_logs`. New collections validate the v4 record envelope |
| Business indexes | Partial unique indexes on product barcode and SKU, IMEI, invoice number and legacy username. Date indexes on sales and stock movements, and customer plus date on payments |
| Authentication and upload receipts | `auth_profiles`, `auth_setup`, `auth_audit` and `cloud_upload_receipts`. Profiles have unique shop/email and partial unique shop/employee indexes. Auth audit uses shop and timestamp. Upload receipts use the Cloudinary public ID as `_id` |

## Owner login and existing data

If the exact verified Firebase UID already has an active Owner profile, use it. If the shop has never linked an Owner, follow [User Management](USER_MANAGEMENT.md) after the identity check reports verified. The authenticated workspace uses Atlas profiles as the role source.

At the local Vite URL, sign in privately with the existing Firebase account and select **Retry** if the login tab was already open. Confirm the Owner dashboard and Settings, then refresh to verify the workspace loads from Atlas. Verify the existing Cloudinary controls only after confirming access to an isolated test namespace and cleanup authority. See [System Health](SYSTEM_HEALTH.md).

For a recovery from an existing POS backup, decide on the restore before running empty initialization. Follow [Database Migration](DATABASE_MIGRATION.md) for the backup path. Vercel reachability requires a separate check in the authorized deployment runtime. See [Deployment](DEPLOYMENT.md).
