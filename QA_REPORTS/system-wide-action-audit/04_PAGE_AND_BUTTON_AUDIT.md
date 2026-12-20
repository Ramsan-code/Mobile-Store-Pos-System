# Page and button audit

Headed Chromium visited all 21 authenticated routes. Every route rendered in English and Tamil at 130% display scale across 320, 375, 768, 1024, 1440 and 1920 CSS pixels. The **Result** column covers route and listed interaction smoke checks. A control inventory establishes visibility only. *Not rerun* means the underlying action is unverified by this browser run. Nested categories, income, expenses, payroll, advances and permissions are integrated into the listed routes.

| Route | Required page grant | Observed actions | Form / clickable | Validation and backend | Database / refresh | EN / TA route | Result | Source |
|---|---|---|---|---|---|---|---|---|
| `/` | `page.dashboard` | Overview, links and reports; chart fix verified | N/A | N/A | N/A | Both | PASS | `src/pages/Dashboard.tsx` |
| `/pos` | `page.pos` | Scan secondary IMEI, checkout and receipt | Yes | Pass | Sold unit read back | Both | PASS | `src/pages/Pos.tsx` |
| `/products` | `page.products` | Add product opens and closes; category/subcategory, images and edit/archive controls inventoried | Yes | Regression suite | Not rerun for every action | Both | PASS | `src/pages/Products.tsx; src/pages/CatalogAdmin.tsx` |
| `/inventory` | `page.inventory` | Used-phone entry opens purchase form; quantity movement control inventoried | Yes | Purchasing suite | Stock read back | Both | PASS | `src/pages/Inventory.tsx` |
| `/customers` | `page.customers` | Add customer opens and closes; edit, credit, history and archive controls inventoried | Yes | Not rerun for each action | Not rerun | Both | PASS | `src/pages/CustomerManager.tsx` |
| `/repairs` | `page.repairs` | New repair job opens and closes; ticket and parts actions inventoried | Yes | Regression suite | Not rerun | Both | PASS | `src/App.tsx; src/pages/RepairParts.tsx` |
| `/warranty` | `page.warranty` | Registration begins with sale lookup and closes on Escape | Yes | Regression suite | Not rerun | Both | PASS | `src/pages/WarrantyClaims.tsx` |
| `/reloads` | `page.reloads` | Reload form and commission controls visible | Inline | Not rerun | Not rerun | Both | PASS | `src/pages/Reloads.tsx` |
| `/leases` | `page.leases` | New lease opens and closes; posting retains its separate gate | Yes | Regression suite | Not rerun | Both | PASS | `src/pages/PhoneLeasing.tsx; src/pages/LeaseForm.tsx` |
| `/purchases` | `page.purchases` | New purchase, used phone, draft, review, confirm, supplier and model selection | Yes | Pass | Fixture and refresh | Both | PASS | `src/pages/Purchasing.tsx` |
| `/suppliers` | `page.suppliers` | Create, view, edit, archive, history links and payable | Yes | Pass | Fixture; new selector and archived readback | Both | PASS | `src/pages/Purchasing.tsx` |
| `/supplier-returns` | `page.supplier-returns` | New, eligibility, draft, submit, approve, dispatch, credit | Yes | Pass | Stock and ledger read back | Both | PASS | `src/pages/Purchasing.tsx` |
| `/supplier-payments` | `page.supplier-payments` | Record, view, print, reprint and reversal control | Yes | Pass; reversal covered in suite | Ledger read back | Both | PASS | `src/pages/Purchasing.tsx` |
| `/supplier-statements` | `page.supplier-statements` | Supplier, date, all-time, generate, print and PDF | Yes | Pass | Ledger read back; bookmarked supplier | Both | PASS | `src/pages/Purchasing.tsx` |
| `/finance` | `page.finance` | Income and expense forms open and close; filters, paging and supplier statement link inventoried | Yes | Regression suite | Not rerun | Both | PASS | `src/pages/Finance.tsx; src/pages/FinanceEntry.tsx` |
| `/invoices` | `page.invoices` | Sales and payment history, reprint and filters inventoried | Not rerun | Regression suite | Not rerun | Both | PASS | `src/pages/Invoices.tsx` |
| `/reports` | `page.reports` | Daily/monthly and CSV controls inventoried | N/A | Regression suite | Not rerun | Both | PASS | `src/pages/Reports.tsx` |
| `/employees` | `page.employees` | Add and Pay dialogs open and close; payroll and advance controls inventoried | Yes | Not rerun for each action | Not rerun | Both | PASS | `src/pages/Employees.tsx` |
| `/users` | `page.accounts` | Create account form, employee actions and permissions editor inventoried | Inline | Regression suite | Not rerun | Both | PASS | `src/pages/Accounts.tsx; shared/employee-access.mjs` |
| `/settings` | `personal settings; Owner business settings` | Display, language, and business settings controls inventoried | Inline | Regression suite | Not rerun | Both | PASS | `src/pages/Settings.tsx` |
| `/backup` | `page.backup` | Backup export control inspected; purchasing ledger recovery remains blocked | N/A | Backup regression suite | Purchasing restore blocked | Both | BLOCKED for purchasing restore | `src/pages/Backup.tsx` |

[Execution JSON with actual controls and viewport measurements](test-results/purchase-browser.json) · [Screenshots](14_SCREENSHOTS/README.md) · [Detailed purchasing transactions](03_FEATURE_IMPLEMENTATION_MATRIX.md).

Cashier and Repairer route denials, mobile navigation, active page, Back/Forward, direct URLs and authenticated refresh were exercised. No general historical deletion or unrelated creation actions were added.

The final rerun also opened every route in an empty business fixture. It verified that authorized create actions on Products, Customers, Repairs, Warranty, Leasing, Purchasing, Finance and Employees were reachable. Generate Statement remained visible and disabled until supplier selection. [Final empty-state results](test-results/final-recheck-88d0fa6.json).
