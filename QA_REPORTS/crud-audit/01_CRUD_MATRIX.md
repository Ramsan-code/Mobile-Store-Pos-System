# CRUD audit matrix

29 record and tool surfaces × 10 operations = 290 matrix slots. Two surfaces have no working module. The count includes restricted and inapplicable operations. It does not represent the number of executed browser tests.

**E** existing, **A** added or corrected, **R** intentionally restricted, **G** approval-dependent gap, **—** inapplicable. Roles are connected permissions unless stated otherwise. **O** Owner, **M** Manager, **C** Cashier.

| Surface and roles | Create | Read | Update | Delete | Archive | Restore | Cancel | Void | Refund | Reversal | Finding |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Products · O/M; C uses POS | E | E | E | A | A | A | E draft | — | — | — | Delete only unused zero-stock products. |
| Parent categories · O/M; C filters | E | E | E | A | A | A | E draft | — | — | — | Products and children block deletion. |
| Subcategories · O/M; C filters | E | E | E move | A | A | A | E draft | — | — | — | Products block deletion; restore requires active parent. |
| Inventory quantities · O/M | E via receipt | E | E adjustment | R | — | — | E draft | — | — | E correction | Quantity changes record a signed movement. |
| Stock movement ledger · O/M | E via stock actions | E | R | R | — | — | — | — | — | E via new adjustment | Previous movements are preserved. |
| IMEI and serial · O/M; C chooses device | E | E | E status and missing IMEI | A protected removal | — | — | A confirmation | — | — | E through stock correction | Sold, reserved and referenced units are retained. |
| Customers · O/M | E | E | E | A | A | A | E draft | — | — | — | Transactions and balances block deletion. Archive requires settlement. |
| Credit limit and balance · O/M, C checkout | E through credit sale/reload | E | E limit; balance derived | R | — | — | E before sale | G | G | G | Repayment is settlement, not reversal. |
| Credit repayment ledger · O/M | E | E | R | R | — | — | E draft | G | G | G | Posted payments are immutable. |
| Sales · O/M/C | E checkout | E | R | R | — | — | E before posting | G | G | G | Posted sales are protected. |
| Returns · no module | G | — | — | — | — | — | — | — | G | G | Legacy collection only. |
| Invoices and payment history · O/M/C | E during sale | E pages and reprint | R | R | — | — | — | G | G | G | Requires correction linked to the sale. |
| Repairs · O/M manage; C register/view | E | E | E, with paid identity protected | R | G | — | E draft; G posted | G | G | G | Demo repair deletion removed. |
| Mobile reloads · O/M/C | E simulated | E | R | R | — | — | E draft | G | G | G | Preserve margin and linked credit. |
| Expenses · O | E | E period filters | R | R | — | — | E draft | G | — | G | No approved correction workflow. |
| Other income · O | E | E period filters | R | R | — | — | E draft | G | — | G | No approved correction workflow. |
| Employees · O | E | E | E | R | A | A | E draft | — | — | — | Retains payroll, advance history and account links. |
| Employee login accounts · O | E Firebase | E | E | R | A disable confirmation | E activation | A confirmation | — | — | — | Lifecycle commands cannot target the Owner. |
| Demo accounts · demo administrator | E | E | E | R | A disable | A activation | E/A | — | — | — | Last active administrator protected. |
| Employee advances · O | E | E | R | R | — | — | E draft | G | — | G | Repayment does not correct an erroneous advance. |
| Advance repayments · O | E | E | R | R | — | — | E draft | G | — | G | Entries stay in date order. |
| Payroll salaries · O | E | E month filter | R | R | — | — | E draft | G | — | G | Historical names and amounts preserved. |
| Suppliers and purchases · no module | G | — | — | — | — | — | — | — | — | — | Stock adjustment is not purchase processing. |
| Business profile · O | E singleton setup | E | E | R | — | E field defaults | E draft | — | — | — | No destructive shop reset. |
| Branding and invoice settings · O | E staged images | E | E | E reference detach | — | E defaults | E draft | — | — | — | Detaching a reference retains the asset. |
| Display preferences · O/M/C | E defaults | E | E | — | — | E defaults | — | — | — | — | Personal browser settings. |
| Backup · O | E export | E | — | — | — | E local; hosted gated | E confirmation | — | — | — | No live import or restore. |
| Dashboard and reports · O/M where allowed | Computed | E filters and CSV | Via source records | R | — | — | — | — | — | — | Corrections belong in source ledgers. |
| Account and shop activity · O | E generated | E | R | R | — | — | — | — | — | — | New actions record the target ID. |
