# Workflow audit · 2026-12-25

Source review and local test coverage only. Existing functionality is described at its current scope. See [feature review](FEATURE_REVIEW.md) for shop acceptance and [test results](TESTING.md) for environments.

| Workflow | Existing chain and code | Missing or disconnected steps |
|---|---|---|
| A · Purchase to pay | Purchasing.tsx → purchases.mjs → supplier purchases, stock units, supplier ledger, payments and supplier returns in synthetic tests | No complete requisition, quotation, PO, partial GRN and invoice matching chain. Valuation, private evidence recovery and GL posting unresolved. |
| B · POS | Pos.tsx → shared checkout pricing → local save or counter checkout → sale, payment, customer, movements → Invoices.tsx | No opening float, shift close, physical cash reconciliation, general split tender, tax engine or journal. Card is recorded only. |
| C · Order to cash | CustomerManager.tsx, POS credit, history and separate repayment → Finance.tsx | Customer aggregate debt lacks order, dispatch and invoice-level payment allocation. No quotation or partial delivery chain. |
| D · Transfer | Inventory.tsx, Products.tsx and PhoneUnits.tsx handle local quantity and IMEI changes | No source and destination locations, approvals, transit balance or receipt matching. A status change cannot establish a transfer. |
| E · Sales return | Invoices.tsx provides lookup. WarrantyClaims.tsx has separate verification and replacement paths | No authorized return, condition grading, refund, credit note or reversal chain. A returns collection alone supplies no workflow. |
| F · Purchase return | Synthetic supplier returns in purchases.mjs affect supplier and stock records | No full approved accounting reversal or connected recovery drill. |
| G · Close | Dashboard, Reports and Finance aggregate recorded events in Colombo time | No general ledger, bank reconciliation, trial balance, period close or write lock. Reported profit remains an estimate. |

## Other modules

| Module | Present | Gap |
|---|---|---|
| 01 Company | ShopAdmin, Settings, bilingual invoice branding, LKR | Single settings root, no branch, year or opening journal. |
| 02 Access | DemoEntry, UsersPage, PermissionManagement, Firebase profile and scoped grants | No tenant assignment or cross-branch tests. |
| 03 Masters | CatalogAdmin, Products, customers, suppliers, pricing presets and labels | No general UOM, tax master or scoped master import. |
| 04 Inventory | Device status, serials, barcode, reorder threshold and movement history | No warehouse counts, batches or expiry. |
| 05 Procurement | Direct purchases, used-phone inspection and supplier statements | Hosted acceptance gated. |
| 06 Retail | Search, scan, discounts, credit, receipt reprint, printer samples | Device behavior unverified. Connected mode cannot queue offline sales. |
| 07 Sales | Direct retail invoices and customer history | No order lifecycle. |
| 08 Finance | Income, expenses, salary, cost estimates and lease allocations | No balanced books. |
| 09 CRM | Customer details, history and limits | Loyalty, vouchers and campaigns absent. |
| 10 BI | Daily/monthly summaries, finance statements and CSV | No branch consolidation. Large workspace reads remain. |
| 11 HR | Employees, salary payments, advances and repayments | No attendance, payslips or statutory payroll. |
| 12 Administration | Backup, media recovery, audit, role controls and health checks | Isolated recovery and release verification pending. |
| 13 Integrations | IndexedDB staging, Cloudinary adapter, keyboard scan and browser print | No payment gateway or telecom fulfillment. Hardware checks pending. |

Repairs include dated collection, parts and receipts. Phone leasing uses a dedicated schedule and reversal events. Reloads simulate provider charges and commission. These paths share stock or financial reports and must stay in regression coverage. The [existing visual guide audit](../QA_REPORTS/complete-pos-visual-guide/FUNCTIONAL_COVERAGE_REPORT.md) records unavailable controls. No exhaustive new click-through was performed.
