# Employee access control

Firebase authenticates the user. The server looks up the verified UID in the single shop's MongoDB `auth_profiles` collection and requires an active account. The shared registry defines route and action IDs. Page visibility, application action controls and server authorization use the same effective grants.

## Owner workflow

Open **Users → Permission management** or use the shortcut from **Employees**. Select a login account and confirm the linked payroll record and job title. Tick page access, choose the actions the employee needs and review the sidebar preview. Enter a change reason and confirm **Save permissions**. The history shows who granted or revoked access and when. Selecting the Owner displays locked controls.

Manager, Cashier and Repairer templates are starting points. Apply a template to populate the draft and save the individual assignment. **Save as role template** updates the reusable template for that role. Existing assignments change only when the Owner saves an individual assignment. New login accounts start disabled with zero assigned pages. Activation and password reset use the existing secure Firebase account flow.

## Protected and delegated actions

| Area | Enforcement |
|---|---|
| Accounts, payroll, business settings and backup | Owner only. All accounts retain personal Settings and sign-out. |
| Warranty | Manager grants can include intake, inspection, supplier custody, repair notes, collection and requests. Owner approves coverage, cancellation, parts, replacement and historical verification. Cashier and Repairer warranty access stays disabled. |
| Phone Leasing | View, create and repayment can be assigned separately. Owner alone reverses repayments and approves below-cost handover. Hosted posting remains disabled. |
| Finance | Delegated Finance shows permitted manual entries. Separate grants cover recording income, recording expenses and exporting statements. Payroll, operating sources outside the delegated view and existing financial corrections stay protected. |
| Reports and cost data | Reports, financial totals, historical cost reporting, current product costs, stock costs and invoice line costs have distinct grants. Report CSV requires the report export and historical cost grants. |
| POS | Sales, discounts, cost visibility and application print controls have separate grants. The below-cost request control directs staff to the Owner. The Owner completes the transaction using the existing confirmation and reason requirement. |
| Other business records | Independent action gates cover catalogue, category maintenance, stock movements, customer changes, credit, repair operations and reload recording. Purchasing and supplier records use dedicated page and action grants for the isolated local workflow. |

Employees receive bounded page responses with authorized fields. Full-workspace read, save, backup and legacy checkout are Owner-only in Firebase mode. Staff use the versioned counter, history and scoped workspace APIs. Application print and export controls respect grants. Standard browser functions can still copy or print data the browser legitimately received.

## Persistence and revocation

`auth_profiles.access` contains a version, a grant list and its update timestamp. A missing field uses the existing role baseline. An explicit empty list grants zero business pages. Unknown and locked IDs are denied. Owner changes use optimistic versions and write the audit event in the same transaction. Role changes keep only currently assigned grants that remain valid for the new role. The system keeps customizable templates in `auth_setup` and permission events in `auth_audit`. This rollout requires no bulk migration.

The server reloads the active profile on each protected request. Employee transaction writes serialize against concurrent permission changes on the affected profile. The browser checks at initialization, on focus or visibility, on relevant authorization failures and every 60 seconds while visible. A changed grant version unmounts the old workspace and reloads the authorized destination. Access to information already seen or printed cannot be recalled.

See the [registry](../shared/employee-access.mjs) for the maintained IDs and [local QA](../QA_REPORTS/employee-access-control/11_FINAL_READINESS.md) for verified evidence and remaining gates.

## Checkout discounts

The Owner controls product minimum prices and employee percentage caps. The POS registry distinguishes preset discount prices, total bill discounts, product discounts, percentage and fixed amounts, manual price adjustments and the visibility of costs and minimum prices. A saved permission and a configured employee limit are both required to apply an employee discount. See [Selling prices and checkout discounts](PRICING.md).

## Product details and device visibility

Products permission covers bounded lists and details. Purchase costs and minimum prices use their separate existing grants. Exact IMEI search and the device list also require Inventory page access. Product mutations, stock changes and protected minimum-price edits keep their existing action and Owner checks.


## Supplier purchasing grants

Purchases, Suppliers, Supplier Returns, Supplier Payments and Supplier Statements each require their own page grant. Grant drafts, IMEI entry, inspections, cost visibility, return requests, payment history and document printing separately. Supplier edits, purchase or payment posting and reversal, ownership evidence, device price changes, return approval and financial resolution require the Owner on the server. Existing employee accounts inherit no purchasing grants. See [purchase permissions QA](../QA_REPORTS/purchase-management/10_PERMISSION_SECURITY.md).

2026-12-23 · The versioned purchasing policy allows active Owners and existing delegated actions on an approved target. No UID pin or automatic employee grants apply. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)

## Retail label access

Under **Users → Permission management → Products**, assign **Print barcode and price labels** (`catalog.labels`) with Products page access. Remove the action and save to revoke it. Existing employee templates do not gain this action. Inventory access is additionally required for serialized labels and IMEI visibility. Purchase details require the Purchases page. Local demo printing is restricted to Administrator.

The authenticated catalogue label read checks the grant again before printing and returns only sticker fields and selection identifiers. It grants no editing, checkout discount, cost, minimum price or evidence permission. A simulated employee grant, inventory restriction and subsequent revocation were tested in [label QA](../QA_REPORTS/barcode-label-printing/README.md).

## Printer tests

Under **Users → Permission management → Business settings**, grant **Run test prints and scanner checks** independently of the locked business settings page. This action lives on personal Settings. It grants no catalogue printing, financial posting or configuration authority. The server checks the current grant before printing and Owner access before saving browser preferences. Simulated grant, denial and revocation results are in [printer QA](../QA_REPORTS/printer-settings/README.md).
