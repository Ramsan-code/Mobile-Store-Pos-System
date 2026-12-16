# Admin panel

## Authenticated owner workspace

Use **Users** for Firebase employee login accounts and recent account/shop activity. Use **Employees** for employee details and payroll. Managers can manage products, stock and customers and sync product images. Cashiers can select customers at the counter and register repairs. Role restrictions and media upload authorization are enforced by the server. See [User management](USER_MANAGEMENT.md) and [RBAC](RBAC.md).

The following panel notes describe demo profiles and the protected loopback development mode.

Settings contains Language & Display for every demo role. Administrators also see Business Profile, Branding & Appearance, and Invoice Settings. Links go to Products & Categories, Employees, and Demo Accounts in existing modules.

- **Administrator** can use all modules, including employee salaries, backups, account management and shop customization.
- **Manager** can use operational modules, catalogue, stock, finance and reports.
- **Cashier** can use Dashboard, POS, Customers, Repairs, Mobile Reloads, Invoices and personal display settings.

Use Employees for staff details and payroll. Use Demo Accounts to link a profile to an employee, set a role and enable or disable demo access. Account changes are separate from employment and payroll status. The last active administrator cannot be demoted or disabled through the editor. The login screen shows active demo profiles.

Add or edit products from **Products**. In **Manage categories**, use **New category** for a parent or **Add subcategory** on an active parent. Expand a parent to see its children. Select a category name to edit its labels or order. Edit a child’s **Parent category** to move it with its assigned products. Use **Archive** or **Restore** next to the record. Before archiving a parent, move its products away and archive any active children. **Delete** is available only for empty categories with no child or product references.

Use **Delete** only for products with zero stock, no device records and no history. Archive a used product to remove it from POS while retaining stock and history. In Customers, archive a settled profile to retain its credit and transaction history while excluding it from new selections. In Employees, archive staff records to remove them from the active list. Use **Users** to disable login access separately. Each action asks for confirmation and explains dependencies.

In the product form, select **Category** and optionally **Subcategory**. Changing the parent clears the previous child. In Products and Inventory, use the category rows and the page search. In POS, selecting a parent includes directly assigned products and all its active children. Select a subcategory to narrow the grid or **All in this category** to restore the parent’s results. Category selection leaves the cart intact. Change stock using Inventory for quantities or the IMEI dialog for individual units. Product editing updates future prices and preserves sales snapshots.

Administrative settings, category, product, employee and profile edits add local audit events. The role picker and route checks demonstrate navigation and access rules in the browser. See [Security](SECURITY.md).

## Cloud image sync

The Settings panel displays the status of referenced media, upload progress, and retry controls during an authorized development session. Regular image controls continue to use the local store in the hosted demo.

## Atlas development

Settings links to the optional Atlas development workspace when running the local development server. The developer token gates access. Use Reload Atlas records when another device commits a change first.
