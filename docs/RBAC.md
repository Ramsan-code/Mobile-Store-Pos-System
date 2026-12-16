# Role-based access control

## Warranty Claims

Owner and Manager access Warranty Claims. Owner-only actions include coverage decisions, cancellation, part use, replacements and historical correction. Managers handle intake, inspection, custody, repair notes and collection. Cashiers have no warranty access.

## Phone Leasing

The Owner’s existing finance permission governs lease list, details and all lease write operations. Managers and Cashiers do not access the lease module. Existing customer and invoice permissions still apply to their existing views. Hosted posting is disabled pending separate approval.

`shared/permissions.mjs` defines permissions and maps routes to permissions. The API derives permission from the MongoDB profile linked to the verified Firebase UID. The current implementation is for one shop.

- **Owner / Administrator** can manage all approved POS modules, operating finance, payroll, shop and invoice settings, employee login accounts, image purposes and business backup exports.
- **Manager** can use counter workflows, manage products, stock, customers and credit repayments, and view financial reporting before payroll. Managers can upload product photos. Payroll, account management, operating finance edits, shop and invoice settings, branding uploads and backup exports are owner permissions.
- **Cashier** can check out, find and reprint invoices, select customers, register new repairs and record simulated reloads. The browser receives customer credit fields needed by checkout and credit reloads. Its Atlas responses omit payroll, operating finance and payment ledgers, redact product and unit costs, repair costs, existing reload margins and costs, and remove invoice line costs. The default cashier route is `/pos`.

Atlas authorizes each changed collection against the caller's projected workspace while preserving restricted records and checking revisions and business integrity transactionally. Checkout computes prices, costs, stock and credit on the server. Development-only role checks remain separate.
