# Missing actions and known restrictions

The client could not delete products, categories or customers because the shared server save validator rejected almost every existing record omitted from a save. The UI exposed archive mainly through edit checkboxes. Customer records offered no removal or archival. The account page already disabled logins, but submitted immediately.

| Finding | Resolution |
| --- | --- |
| Unused Product, Category and Customer deletion missing in UI and server | Added three guarded actions. Delete requires a confirmation and fails on dependencies. |
| Product and category archive/restore buried; customer lifecycle missing | Added visible archive and restore for all three. Customer archive requires a settled balance. |
| Employee deactivate and demo-account disable buried; connected disable lacked confirmation | Added visible actions and a shared confirmation. Login revocation and employee deactivation remain independent. |
| IMEI removal hid its inventory impact; the status selector offered Sold even though the server reserves it for checkout | Added a protection explanation and explicit minus-one stock confirmation. Sold can only be set by checkout. |
| Demo repair deletion could erase a paid ticket | Removed the deletion path. Paid repairs retain their customer and ticket identity. |
| Hosted or local reversal for posted sales, customer payments, repair receipts, reloads, expenses and payroll | Retained their protections. Recommend a separate approved append-only correction that links the source transaction, records reason and actor, and compensates stock and balances in the same transaction where applicable. |
| Suppliers, purchases and returns | No new modules. The existing collections do not expose these workflows. |

A removed product's photo stays available to any other record that references it. Asset cleanup remains a separate approved task.
