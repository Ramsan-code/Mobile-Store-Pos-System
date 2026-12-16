# Test execution matrix

The [independent release report](release-verification/RELEASE_READINESS.md) compares the four initial failures with their passing release retests and records the remaining gates.

The [post-fix assessment and execution evidence](post-fix/QUALITY_ASSESSMENT.md) record the latest results for the four corrected defects. This matrix retains the original reproduction outcomes.

The [resumed execution matrix](resume/EXECUTION_SUMMARY.md) adds 16 browser cases and records the current dispositions for the remaining areas below. The original audit and headed evidence are preserved.

The [headed execution](headed/EXECUTION_SUMMARY.md) records 49 scripted and local API cases, with 47 PASS and two FAIL. The [individual control matrix](headed/CONTROL_MATRIX.md) records 722 captured states, with 715 PASS and seven BLOCKED by the control’s disabled state. The earlier audit is retained below.

59 audit rows, 57 applicable. 34 PASS, 2 FAIL, 9 BLOCKED, 12 NOT TESTED and 2 NOT APPLICABLE. Pass rate 94.4%. Case execution coverage 63.2%. The 92 existing Vitest tests and the 140 measurements inside R01 are tracked separately to avoid double-counting.

| Test ID | Page | Feature | Element | Action | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| S01 | /login, /, /pos, /products, /inventory, /customers, /repairs, /finance, /reloads, /employees, /reports, /invoices, /users, /backup, /settings | Entry, desktop navigation and screenshots for each Owner route | Point of Sale, Products, Inventory, Customers, Repairs, Finance, Mobile Reloads, Employees | select, click | Entry, desktop navigation and screenshots for each Owner route | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| A01 | /login, /, /pos | Cashier POS access, hidden Users, direct route redirect | Point of Sale | select, click | Cashier POS access, hidden Users, direct route redirect | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| A02 | /login, /, /products | Manager authorized Products and Owner-only routes hidden | Products | select, click | Manager authorized Products and Owner-only routes hidden | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F01 | /login, /, /pos, /invoices | Cash barcode sale, sequential keyboard, refresh and persisted records | Point of Sale, Scan barcode or search products, Empty scanner field, Checkout, Complete sale, Reprint | select, click, Enter | Cash barcode sale, sequential keyboard, refresh and persisted records | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F02 | /login, /, /pos | Select serialized phone and finish card sale | Point of Sale, Scan barcode or search products, Available IMEI, Checkout, Card, Complete sale | select, click, Enter | Select serialized phone and finish card sale | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F03 | /login, /, /pos | Credit validation and partial payment | Point of Sale, Scan barcode or search products, Checkout, Credit, Complete sale, Customer | select, click, Enter | Credit validation and partial payment | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F04 | /login, /, /inventory | Accessory quantity validation and adjustment | Inventory, Product, Unit change, Save stock movement, Reason | select, click, fill | Accessory quantity validation and adjustment | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F05 | /login, /, /products | Create bilingual category and disposable product | Products, Manage categories, English category name, Tamil category name, Save category, Close category dialog, Add product, Name | select, click, fill | Create bilingual category and disposable product | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F06 | /login, /, /customers | Create customer and record separate repayment | Customers, Add customer, Name, Phone, Credit limit (LKR), Save customer, Repay, Amount (LKR) | select, click, fill | Create customer and record separate repayment | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F07 | /login, /, /repairs | Reject repair overpayment, create ticket and advance status | Repairs, New repair job, Device model, Reported issue, Customer charge (LKR), Amount received (LKR), Create repair ticket, Update RPR-202612-001 status | select, click, fill | Reject repair overpayment, create ticket and advance status | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F08 | /login, /, /finance, /reports | Income, expenses and report period controls | Finance, Add income, Description, Amount (LKR), Save income, Add expense, Save expense, Reports | select, click, fill | Income, expenses and report period controls | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F09 | /login, /, /reloads, /employees | Record synthetic mobile reload and staff salary | Mobile Reloads, Reload value (LKR), Provider cost, Record reload, Employees, Pay, Amount (LKR), Save payment | select, click, fill | Record synthetic mobile reload and staff salary | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F10 | /login, /, /settings | Save shop profile and persist Tamil and display preferences | Settings, Shop name, Primary phone, Email, Shop address, Save changes, Display size, Icon size | select, click, fill | Save shop profile and persist Tamil and display preferences | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F11 | /login, /, /backup | Portable backup download and UI restore | Backup, Download backup | select, click | Portable backup download and UI restore | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F12 | /login, /, /pos | Offline checkout without network call | Point of Sale, Scan barcode or search products, Checkout, Complete sale | select, click, Enter | Offline checkout without network call | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F13 | /login, /, /settings | Local image upload and IndexedDB persistence | Settings, Upload shop logo, Save changes after image selection | select, click, select file | Local image upload and IndexedDB persistence | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| E01 | /login, /, /products, /customers | Browser history navigation and direct unknown URL | Products, Customers | select, click | Browser history navigation and direct unknown URL | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| X01 | /login, /, /products | Keyboard modal Escape and focus restoration | Products, Add product, Product modal | select, click, Enter, Escape | Keyboard modal Escape and focus restoration | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| P01 | /login | Local browser navigation timings | Navigation timing | Inspect/measure | Local browser navigation timings | Assertions passed | PASS | [JSON](test-results/chromium-workflows.json) |
| F14 | /login, /, /products | Catalog search, empty state, price edit and history preservation | Products, Search Products, Edit cable, Selling price, Save product edit | select, click, fill | Catalog search, empty state, price edit and history preservation | Assertions passed | PASS | [JSON](test-results/chromium-extended.json) |
| F15 | /login, /, /users | Create demo account, reject duplicate and disable the disposable profile | Users, Add user, Name, Username, Save profile, Role, Edit demo clerk, Active profile | select, click, fill, uncheck | Create demo account, reject duplicate and disable the disposable profile | Assertions passed | PASS | [JSON](test-results/chromium-extended.json) |
| F16 | /login, /, /reports, /invoices | Download report CSV and search an invoice | Reports, Report date, Export CSV, Invoices, Search invoice, customer or IMEI | select, click, fill | Download report CSV and search an invoice | Assertions passed | PASS | [JSON](test-results/chromium-extended.json) |
| F17 | /login, /, /backup | Reject invalid restore and rehearse simulated backup copy | Backup, Choose backup file, Save simulated copy, Restore copy | select, click, select invalid file | Reject invalid restore and rehearse simulated backup copy | Assertions passed | PASS | [JSON](test-results/chromium-extended.json) |
| F18 | /login, /, /settings, /products | Use all four local image controls and reject a non-image | Settings, Upload shop logo, Add background photo, Use shop logo, Upload invoice logo, Save changes, Products, Edit cable | select, click, select file, uncheck | Use all four local image controls and reject a non-image | Assertions passed | PASS | [JSON](test-results/chromium-extended.json) |
| R01 | 14 workspace routes | Viewport and overflow sweep | Viewport, route navigation, document width | select, click | Viewport and overflow sweep | 140 combinations within root overflow tolerance | PASS | [JSON](test-results/chromium-layout.json) |
| R02 | /login, /, /pos | Drawer keyboard dismissal and mobile POS scan | Open navigation, Navigation drawer, Point of Sale, Scan barcode or search products | select, click, Escape, Enter | Drawer keyboard dismissal and mobile POS scan | Assertions passed | PASS | [JSON](test-results/chromium-layout.json) |
| R03 | /login, /, /pos | Drawer keyboard dismissal and mobile POS scan | Open navigation, Navigation drawer, Point of Sale, Scan barcode or search products | select, click, Escape, Enter | Drawer keyboard dismissal and mobile POS scan | Assertions passed | PASS | [JSON](test-results/chromium-layout.json) |
| R04 | /login, /, /pos | Drawer keyboard dismissal and mobile POS scan | Point of Sale, Scan barcode or search products | select, click, Enter | Drawer keyboard dismissal and mobile POS scan | Assertions passed | PASS | [JSON](test-results/chromium-layout.json) |
| R05 | /employees | Read the complete monthly payroll amount at 320 px | Monthly payroll card | select, click | Read the complete monthly payroll amount at 320 px | Monthly payroll {"text":"LKR 20,000","visibleWidth":123,"contentWidth":204,"overflow":"ellipsis"} is clipped | FAIL | [JSON](test-results/chromium-layout.json) |
| R06 | /login, /, /settings | Keep the invoice preview table inside its card at 130% Tamil display size | Settings, Display size, Language | select, click | Keep the invoice preview table inside its card at 130% Tamil display size | Invoice preview bounds {"cardRight":945,"tableRight":1072} | FAIL | [JSON](test-results/chromium-layout.json) |
| Chrome-S01 | /login, /, /pos, /products, /inventory, /customers, /repairs, /finance, /reloads, /employees, /reports, /invoices, /users, /backup, /settings | Entry, desktop navigation and screenshots for each Owner route | Point of Sale, Products, Inventory, Customers, Repairs, Finance, Mobile Reloads, Employees | select, click | Entry, desktop navigation and screenshots for each Owner route | Assertions passed | PASS | [JSON](test-results/chrome-workflows.json) |
| Chrome-F01 | /login, /, /pos, /invoices | Cash barcode sale, sequential keyboard, refresh and persisted records | Point of Sale, Scan barcode or search products, Empty scanner field, Checkout, Complete sale, Reprint | select, click, Enter | Cash barcode sale, sequential keyboard, refresh and persisted records | Assertions passed | PASS | [JSON](test-results/chrome-workflows.json) |
| API01 | /api/atlas | Loopback API contract | /api/atlas | GET | 405 method | 405 method | PASS | [JSON](test-results/localhost-api.json) |
| API02 | /api/atlas | Loopback API contract | /api/atlas | POST | 403 origin | 403 origin | PASS | [JSON](test-results/localhost-api.json) |
| API03 | /api/atlas | Loopback API contract | /api/atlas | POST | 503 configuration | 503 configuration | PASS | [JSON](test-results/localhost-api.json) |
| API04 | /api/cloudinary | Loopback API contract | /api/cloudinary | POST | 503 unconfigured | 503 unconfigured | PASS | [JSON](test-results/localhost-api.json) |
| B01 | Login | Hosted Firebase auth | Credential entry, verification, expiry, logout and reset | Pending | Credential entry, verification, expiry, logout and reset | No approved isolated identity or connected test scope | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B02 | Users / API | Connected RBAC | Owner, Manager and Cashier account isolation and lifecycle | Pending | Owner, Manager and Cashier account isolation and lifecycle | Isolated provider identities and scope pending | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B03 | POS / API | Atlas durability | Concurrent checkout, interrupted save, idempotency, transaction readback | Pending | Concurrent checkout, interrupted save, idempotency, transaction readback | Approved isolated Atlas workspace unavailable | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B04 | Settings / Products | Connected Cloudinary | Four uploads, replacements and exact asset readback | Pending | Four uploads, replacements and exact asset readback | Provider target, exact grants and cleanup pending | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B05 | Backup / API | Connected recovery | Archive reconstruction, repair of missing media and separate restore | Pending | Archive reconstruction, repair of missing media and separate restore | Isolated Atlas restore and Cloudinary scope pending | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B06 | Invoices | Physical printer | 58 mm and 80 mm thermal driver, feed and cutter | Pending | 58 mm and 80 mm thermal driver, feed and cutter | Requires shop hardware | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B07 | POS | Physical scanner | USB/Bluetooth keyboard profile and rapid consecutive scans | Pending | USB/Bluetooth keyboard profile and rapid consecutive scans | Requires shop hardware | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B08 | Managed runtime | Hosted treatment | Headers, rate limits, cold start and latency | Pending | Headers, rate limits, cold start and latency | Current batch restricted to demo and simulated scope | BLOCKED | [Plan](02_TEST_PLAN.md) |
| B09 | Data stores | Managed database | Query plans, indexes, live isolation and database quota | Pending | Query plans, indexes, live isolation and database quota | No authorized isolated live database | BLOCKED | [Plan](02_TEST_PLAN.md) |
| N01 | All | Remaining control variants | Row-level variants, duplicate instances, tooltips and menu/control transitions | Pending | Row-level variants, duplicate instances, tooltips and menu/control transitions | See unexercised captured groups below | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N02 | All forms | Boundary and concurrency cases | Full input limits, repeated actions, multiple tabs, race and network-delay paths | Pending | Full input limits, repeated actions, multiple tabs, race and network-delay paths | Selected negative cases completed | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N03 | Products / Inventory | Catalog lifecycle | Archive, restore, filter variants, receive/remove IMEI and edit status | Pending | Archive, restore, filter variants, receive/remove IMEI and edit status | Price edit, category create, sale and adjustment exercised | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N04 | Customers / Repairs | Record lifecycle | Edit, delete confirmation, history and all status filters | Pending | Edit, delete confirmation, history and all status filters | Create, repay and one repair status change exercised | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N05 | Finance / Employees | Finance lifecycle | Advance, detailed salary periods and all finance category variants | Pending | Advance, detailed salary periods and all finance category variants | One salary and two finance entries exercised | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N06 | POS / Reports | Advanced reporting and counter controls | Discount, out-of-stock click, quantity adjustments, lookup, print trigger and report disclosures | Pending | Discount, out-of-stock click, quantity adjustments, lookup, print trigger and report disclosures | Core checkout, report toggle and CSV verified | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N07 | Settings | Design preferences | All color presets, ranges, typography options, theme contrast and background removal | Pending | All color presets, ranges, typography options, theme contrast and background removal | Selected language, scaling and media tested | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N08 | All | Cross-engine browsers | Firefox, WebKit, Safari and Edge behavior | Pending | Firefox, WebKit, Safari and Edge behavior | Firefox Snap launch failed. WebKit and Edge executables absent. Native Safari unavailable. | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N09 | All | Full device QA | Touch targets, software keyboard, rotation, real devices, all responsive interaction states | Pending | Touch targets, software keyboard, rotation, real devices, all responsive interaction states | Viewport sweep and three simulated viewport interactions performed | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N10 | All | WCAG assessment | Contrast, axe scan, complete keyboard order and screen reader | Pending | Contrast, axe scan, complete keyboard order and screen reader | Keyboard and semantic observations sampled | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N11 | All | Performance | Throttled production-build lab, LCP, INP, CLS, TBT and rendering profile | Pending | Throttled production-build lab, LCP, INP, CLS, TBT and rendering profile | Limited localhost timings and build sizes captured | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| N12 | Server / build | Extended defensive review | Git-history secrets, built-asset audit and deployed headers | Pending | Git-history secrets, built-asset audit and deployed headers | Tracked env files, defensive source review and public advisory query checked | NOT TESTED | [Plan](02_TEST_PLAN.md) |
| NA01 | Project scope | Unsupported integrations | Real payment, carrier, social login, Firestore, Firebase Storage and webhooks | — | Real payment, carrier, social login, Firestore, Firebase Storage and webhooks | No implemented route for these integrations | NOT APPLICABLE | [Plan](02_TEST_PLAN.md) |
| NA02 | Project scope | Unapproved business extensions | Returns, refunds and full supplier purchasing | — | Returns, refunds and full supplier purchasing | Outside the current implemented scope | NOT APPLICABLE | [Plan](02_TEST_PLAN.md) |

## Observed interactive controls

510 page, control-kind and label groups representing 520 observed instances using the maximum count per group across captured states. 283 groups map to a successful logged interaction, including shared navigation already exercised in the shell. 227 groups lack a direct evidence mapping. The successful case logs contain 118 distinct labelled route/action targets. Interaction evidence is grouped and does not establish that each repeated table row or each dynamic instance was exercised. This inventory covers captured pages and dialog states. Connected and uncaptured states are tracked above.

| Page | Kind | Captured label | Max instances | States | Status | Evidence |
|---|---|---|---|---|---|---|
| / | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| / | a | Adjust inventory | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | All invoices | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | All repairs | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| / | a | Customers | 1 | cashier dashboard, desktop default | PASS | E01, F06, R01, S01 |
| / | a | Dashboard | 1 | cashier dashboard, desktop default | PASS | R01 |
| / | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| / | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| / | a | Find an invoice | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Gunam Mobile QA ONLY | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| / | a | Invoices | 1 | cashier dashboard, desktop default | PASS | F16, R01, S01 |
| / | a | Low stock alerts 1 Products at or below threshold | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Mobile Reloads | 1 | cashier dashboard, desktop default | PASS | F09, R01, S01 |
| / | a | New sale | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Open checkout | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Pending repairs 1 Uncollected · 0 Ready | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Point of Sale | 1 | cashier dashboard, desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| / | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| / | a | QA Out-of-stock adapter Out of stock | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | QA training handset Diagnosing | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Record income or expense | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Repairs | 1 | cashier dashboard, desktop default | PASS | F07, R01, S01 |
| / | a | Reports | 2 | cashier dashboard, desktop default | PASS | F08, F16, R01, S01 |
| / | a | See today's profit | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Settings | 1 | cashier dashboard, desktop default | PASS | F10, F13, F18, R01, S01 |
| / | a | Simulated mobile reloads 0 Completed · LKR 0 Margin | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Skip to main content | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Switch demo profile | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | a | Switch demo profile. QA Cashier Cashier | 1 | cashier dashboard | NOT TESTED | No direct action mapping |
| / | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| / | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| / | a | View products | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| / | button | Collapse navigation | 1 | cashier dashboard, desktop default | NOT TESTED | No direct action mapping |
| /backup | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /backup | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /backup | a | Dashboard | 1 | desktop default | PASS | R01 |
| /backup | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /backup | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /backup | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /backup | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /backup | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /backup | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /backup | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /backup | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /backup | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /backup | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /backup | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /backup | button | Choose backup file | 1 | desktop default | PASS | F17 |
| /backup | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /backup | button | Download backup | 1 | desktop default | PASS | F11 |
| /backup | button | Restore copy | 1 | desktop default | PASS | F17 |
| /backup | button | Save simulated copy | 1 | desktop default | PASS | F17 |
| /customers | a | 1 low stock alerts | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | a | Backup | 1 | add customer, desktop default | PASS | F11, F17, R01, S01 |
| /customers | a | Customers | 1 | add customer, desktop default | PASS | E01, F06, R01, S01 |
| /customers | a | Dashboard | 1 | add customer, desktop default | PASS | R01 |
| /customers | a | Employees | 1 | add customer, desktop default | PASS | F09, R01, S01 |
| /customers | a | Finance | 1 | add customer, desktop default | PASS | F08, R01, S01 |
| /customers | a | Gunam Mobile QA ONLY | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | a | Inventory | 1 | add customer, desktop default | PASS | F04, R01, S01 |
| /customers | a | Invoices | 1 | add customer, desktop default | PASS | F16, R01, S01 |
| /customers | a | Mobile Reloads | 1 | add customer, desktop default | PASS | F09, R01, S01 |
| /customers | a | Point of Sale | 1 | add customer, desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /customers | a | Products | 1 | add customer, desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /customers | a | Repairs | 1 | add customer, desktop default | PASS | F07, R01, S01 |
| /customers | a | Reports | 1 | add customer, desktop default | PASS | F08, F16, R01, S01 |
| /customers | a | Settings | 1 | add customer, desktop default | PASS | F10, F13, F18, R01, S01 |
| /customers | a | Skip to main content | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | a | Switch demo profile | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | a | Switch demo profile. QA Owner Administrator | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | a | Users | 1 | add customer, desktop default | PASS | F15, R01, S01 |
| /customers | button | Add customer | 1 | add customer, desktop default | PASS | F06 |
| /customers | button | Cancel | 1 | add customer | NOT TESTED | No direct action mapping |
| /customers | button | Close | 1 | add customer | NOT TESTED | No direct action mapping |
| /customers | button | Collapse navigation | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | button | Edit QA Cash Customer | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | button | Edit QA Credit Customer | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | button | History | 2 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | button | Repay | 1 | add customer, desktop default | PASS | F06 |
| /customers | email | Email | 1 | add customer | NOT TESTED | No direct action mapping |
| /customers | input | Address | 1 | add customer | NOT TESTED | No direct action mapping |
| /customers | input | Name | 1 | add customer | PASS | F06 |
| /customers | input | Phone | 1 | add customer | PASS | F06 |
| /customers | input | Search Customers | 1 | add customer, desktop default | NOT TESTED | No direct action mapping |
| /customers | number | Credit limit (LKR) | 1 | add customer | PASS | F06 |
| /customers | submit | Save customer | 1 | add customer | PASS | F06 |
| /employees | a | 1 low stock alerts | 1 | 320 px payroll, desktop default | NOT TESTED | No direct action mapping |
| /employees | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /employees | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /employees | a | Dashboard | 1 | desktop default | PASS | R01 |
| /employees | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /employees | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /employees | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /employees | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /employees | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /employees | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /employees | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /employees | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /employees | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /employees | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /employees | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /employees | a | Skip to main content | 1 | 320 px payroll, desktop default | NOT TESTED | No direct action mapping |
| /employees | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /employees | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /employees | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /employees | button | Add employee | 1 | 320 px payroll, desktop default | NOT TESTED | No direct action mapping |
| /employees | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /employees | button | Edit QA Staff | 1 | 320 px payroll, desktop default | NOT TESTED | No direct action mapping |
| /employees | button | Open navigation | 1 | 320 px payroll | PASS | R01 |
| /employees | button | Pay | 1 | 320 px payroll, desktop default | PASS | F09 |
| /employees | month | Select a month | 1 | 320 px payroll, desktop default | NOT TESTED | No direct action mapping |
| /finance | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /finance | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /finance | a | Dashboard | 1 | desktop default | PASS | R01 |
| /finance | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /finance | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /finance | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /finance | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /finance | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /finance | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /finance | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /finance | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /finance | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /finance | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /finance | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /finance | button | Add | 2 | desktop default | NOT TESTED | No direct action mapping |
| /finance | button | Add expense | 1 | desktop default | PASS | F08 |
| /finance | button | Add income | 1 | desktop default | PASS | F08 |
| /finance | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | button | Daily | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | button | Monthly | 1 | desktop default | NOT TESTED | No direct action mapping |
| /finance | date | Select a date | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /inventory | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /inventory | a | Dashboard | 1 | desktop default | PASS | R01 |
| /inventory | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /inventory | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /inventory | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /inventory | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /inventory | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /inventory | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /inventory | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /inventory | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /inventory | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /inventory | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /inventory | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /inventory | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | button | Manage phone IMEIs | 1 | desktop default | NOT TESTED | No direct action mapping |
| /inventory | input | Reason | 1 | desktop default | PASS | F04 |
| /inventory | number | Unit change | 1 | desktop default | PASS | F04 |
| /inventory | select | Product QA USB-C cable – நீளமான உபகரணப் பெயர் · 8 On hand QA Out-of-stock adapter · 0 On hand | 1 | desktop default | PASS | F04 |
| /inventory | submit | Save stock movement | 1 | desktop default | PASS | F04 |
| /invoices | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /invoices | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /invoices | a | Dashboard | 1 | desktop default | PASS | R01 |
| /invoices | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /invoices | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /invoices | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /invoices | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /invoices | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /invoices | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /invoices | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /invoices | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /invoices | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /invoices | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /invoices | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /invoices | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /invoices | button | Reprint | 2 | desktop default | PASS | F01 |
| /invoices | input | Search invoice, customer or IMEI | 1 | desktop default | PASS | F16 |
| /login | a | Settings | 1 | entry | PASS | F10, F13, F18, R01, S01 |
| /login | select | Demo profile Choose a profile QA Owner · Administrator QA Manager · Manager QA Cashier · Cashier | 1 | entry | PASS | A01, A02, E01, F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11, F12, F13, F14, F15, F16, F17, F18, R01, R02, R03, R04, S01, X01 |
| /login | submit | Enter workspace | 1 | entry | PASS | A01, A02, E01, F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11, F12, F13, F14, F15, F16, F17, F18, R01, R02, R03, R04, S01, X01 |
| /pos | a | 1 low stock alerts | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | a | Backup | 1 | IMEI picker, cash checkout, desktop default | PASS | F11, F17, R01, S01 |
| /pos | a | Customers | 1 | IMEI picker, cash checkout, desktop default | PASS | E01, F06, R01, S01 |
| /pos | a | Dashboard | 1 | IMEI picker, cash checkout, desktop default | PASS | R01 |
| /pos | a | Employees | 1 | IMEI picker, cash checkout, desktop default | PASS | F09, R01, S01 |
| /pos | a | Finance | 1 | IMEI picker, cash checkout, desktop default | PASS | F08, R01, S01 |
| /pos | a | Gunam Mobile QA ONLY | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | a | Inventory | 1 | IMEI picker, cash checkout, desktop default | PASS | F04, R01, S01 |
| /pos | a | Invoices | 1 | IMEI picker, cash checkout, desktop default | PASS | F16, R01, S01 |
| /pos | a | Mobile Reloads | 1 | IMEI picker, cash checkout, desktop default | PASS | F09, R01, S01 |
| /pos | a | Point of Sale | 1 | IMEI picker, cash checkout, desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /pos | a | Products | 1 | IMEI picker, cash checkout, desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /pos | a | Repairs | 1 | IMEI picker, cash checkout, desktop default | PASS | F07, R01, S01 |
| /pos | a | Reports | 1 | IMEI picker, cash checkout, desktop default | PASS | F08, F16, R01, S01 |
| /pos | a | Settings | 1 | IMEI picker, cash checkout, desktop default | PASS | F10, F13, F18, R01, S01 |
| /pos | a | Skip to main content | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | a | Switch demo profile | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | a | Switch demo profile. QA Owner Administrator | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | a | Users | 1 | IMEI picker, cash checkout, desktop default | PASS | F15, R01, S01 |
| /pos | button | All | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | Back to sale | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | Cancel | 1 | IMEI picker | NOT TESTED | No direct action mapping |
| /pos | button | Card | 1 | cash checkout | PASS | F02 |
| /pos | button | Cash | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | Clear | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | Close checkout | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | Close device selector | 1 | IMEI picker | NOT TESTED | No direct action mapping |
| /pos | button | Collapse navigation | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | Complete sale | 1 | cash checkout | PASS | F01, F02, F03, F12 |
| /pos | button | Continue to payment LKR 0 | 1 | IMEI picker, desktop default | PASS | F01, F02, F03, F12 |
| /pos | button | Continue to payment LKR 1,500 | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | Credit | 1 | cash checkout | PASS | F03 |
| /pos | button | Decrease quantity | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | IMEI 990000000000001 Black · New · S/N QA-PHN-UNIT-1 Select | 1 | IMEI picker | NOT TESTED | No direct action mapping |
| /pos | button | IMEI 990000000000002 Black · New · S/N QA-PHN-UNIT-2 Select | 1 | IMEI picker | NOT TESTED | No direct action mapping |
| /pos | button | Increase quantity | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | button | QA Accessories | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | QA Android handset QA-PHN-01 LKR 25,000 2 Available IMEI selection | 1 | IMEI picker, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | QA Out-of-stock adapter QA-ZERO-01 LKR 1,000 0 Available | 1 | IMEI picker, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | QA Phones | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | button | QA USB-C cable – நீளமான உபகரணப் பெயர் QA-CAB-01 LKR 1,500 8 Available | 1 | IMEI picker, desktop default | NOT TESTED | No direct action mapping |
| /pos | input | Scan barcode or search products | 1 | IMEI picker, cash checkout, desktop default | PASS | F01, F02, F03, F12, R02, R03, R04 |
| /pos | number | Amount received (LKR) | 1 | cash checkout | NOT TESTED | No direct action mapping |
| /pos | number | Discount (LKR) | 1 | IMEI picker, cash checkout, desktop default | NOT TESTED | No direct action mapping |
| /pos | select | Customer | 1 | cash checkout | PASS | F03 |
| /products | a | 1 low stock alerts | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | a | Backup | 1 | add product, desktop default, manage categories | PASS | F11, F17, R01, S01 |
| /products | a | Customers | 1 | add product, desktop default, manage categories | PASS | E01, F06, R01, S01 |
| /products | a | Dashboard | 1 | add product, desktop default, manage categories | PASS | R01 |
| /products | a | Employees | 1 | add product, desktop default, manage categories | PASS | F09, R01, S01 |
| /products | a | Finance | 1 | add product, desktop default, manage categories | PASS | F08, R01, S01 |
| /products | a | Gunam Mobile QA ONLY | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | a | Inventory | 1 | add product, desktop default, manage categories | PASS | F04, R01, S01 |
| /products | a | Invoices | 1 | add product, desktop default, manage categories | PASS | F16, R01, S01 |
| /products | a | Mobile Reloads | 1 | add product, desktop default, manage categories | PASS | F09, R01, S01 |
| /products | a | Point of Sale | 1 | add product, desktop default, manage categories | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /products | a | Products | 1 | add product, desktop default, manage categories | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /products | a | Repairs | 1 | add product, desktop default, manage categories | PASS | F07, R01, S01 |
| /products | a | Reports | 1 | add product, desktop default, manage categories | PASS | F08, F16, R01, S01 |
| /products | a | Settings | 1 | add product, desktop default, manage categories | PASS | F10, F13, F18, R01, S01 |
| /products | a | Skip to main content | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | a | Switch demo profile | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | a | Switch demo profile. QA Owner Administrator | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | a | Users | 1 | add product, desktop default, manage categories | PASS | F15, R01, S01 |
| /products | button | 3 Devices | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | Add product | 1 | add product, desktop default, manage categories | PASS | F05, X01 |
| /products | button | All products | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | Cancel | 1 | add product | NOT TESTED | No direct action mapping |
| /products | button | Close | 1 | manage categories | NOT TESTED | No direct action mapping |
| /products | button | Collapse navigation | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | Edit QA Android handset | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | Edit QA Out-of-stock adapter | 1 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | Edit QA USB-C cable – நீளமான உபகரணப் பெயர் | 1 | add product, desktop default, manage categories | PASS | F14, F18 |
| /products | button | Manage categories | 1 | add product, desktop default, manage categories | PASS | F05 |
| /products | button | New category | 1 | manage categories | NOT TESTED | No direct action mapping |
| /products | button | QA Accessories | 2 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | QA Phones | 2 | add product, desktop default, manage categories | NOT TESTED | No direct action mapping |
| /products | button | QA cases | 1 | add product | NOT TESTED | No direct action mapping |
| /products | checkbox | Active | 1 | add product, manage categories | NOT TESTED | No direct action mapping |
| /products | checkbox | Track individual IMEIs | 1 | add product | NOT TESTED | No direct action mapping |
| /products | file | Upload product image | 1 | add product | PASS | F18 |
| /products | input | Barcode | 1 | add product | NOT TESTED | No direct action mapping |
| /products | input | Brand | 1 | add product | NOT TESTED | No direct action mapping |
| /products | input | English category name | 1 | manage categories | PASS | F05 |
| /products | input | Model | 1 | add product | NOT TESTED | No direct action mapping |
| /products | input | Name | 1 | add product | PASS | F05 |
| /products | input | SKU | 1 | add product | PASS | F05 |
| /products | input | Search Products | 1 | add product, desktop default, manage categories | PASS | F14 |
| /products | input | Tamil category name | 1 | manage categories | PASS | F05 |
| /products | input | Warranty | 1 | add product | NOT TESTED | No direct action mapping |
| /products | number | Display order | 1 | manage categories | NOT TESTED | No direct action mapping |
| /products | number | Low stock threshold | 1 | add product | NOT TESTED | No direct action mapping |
| /products | number | Purchase cost | 1 | add product | NOT TESTED | No direct action mapping |
| /products | number | Selling price | 1 | add product | PASS | F05, F14 |
| /products | select | Category Choose a category QA Accessories QA Phones QA cases | 1 | add product | PASS | F05 |
| /products | submit | Save | 1 | add product | PASS | F05 |
| /products | submit | Save category | 1 | manage categories | PASS | F05 |
| /products | textarea | Description | 1 | add product | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | 1 low stock alerts | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | Backup | 1 | unknown route resolution | PASS | F11, F17, R01, S01 |
| /qa-unrecognized-page | a | Customers | 1 | unknown route resolution | PASS | E01, F06, R01, S01 |
| /qa-unrecognized-page | a | Dashboard | 1 | unknown route resolution | PASS | R01 |
| /qa-unrecognized-page | a | Employees | 1 | unknown route resolution | PASS | F09, R01, S01 |
| /qa-unrecognized-page | a | Finance | 1 | unknown route resolution | PASS | F08, R01, S01 |
| /qa-unrecognized-page | a | Gunam Mobile QA ONLY | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | Inventory | 1 | unknown route resolution | PASS | F04, R01, S01 |
| /qa-unrecognized-page | a | Invoices | 1 | unknown route resolution | PASS | F16, R01, S01 |
| /qa-unrecognized-page | a | Mobile Reloads | 1 | unknown route resolution | PASS | F09, R01, S01 |
| /qa-unrecognized-page | a | Point of Sale | 1 | unknown route resolution | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /qa-unrecognized-page | a | Products | 1 | unknown route resolution | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /qa-unrecognized-page | a | Repairs | 1 | unknown route resolution | PASS | F07, R01, S01 |
| /qa-unrecognized-page | a | Reports | 1 | unknown route resolution | PASS | F08, F16, R01, S01 |
| /qa-unrecognized-page | a | Settings | 1 | unknown route resolution | PASS | F10, F13, F18, R01, S01 |
| /qa-unrecognized-page | a | Skip to main content | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | Switch demo profile | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | Switch demo profile. QA Owner Administrator | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /qa-unrecognized-page | a | Users | 1 | unknown route resolution | PASS | F15, R01, S01 |
| /qa-unrecognized-page | button | Collapse navigation | 1 | unknown route resolution | NOT TESTED | No direct action mapping |
| /reloads | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /reloads | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /reloads | a | Dashboard | 1 | desktop default | PASS | R01 |
| /reloads | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /reloads | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /reloads | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /reloads | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /reloads | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /reloads | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /reloads | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /reloads | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /reloads | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /reloads | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /reloads | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /reloads | button | A Airtel | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | button | D Dialog | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | button | H Hutch | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | button | M Mobitel | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | button | Record Dialog reload | 1 | desktop default | PASS | F09 |
| /reloads | input | Mobile number | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | input | Search | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | number | Charge customer | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reloads | number | Provider cost | 1 | desktop default | PASS | F09 |
| /reloads | number | Reload value (LKR) | 1 | desktop default | PASS | F09 |
| /reloads | select | Received by Cash Card Credit | 1 | desktop default | NOT TESTED | No direct action mapping |
| /repairs | a | 1 low stock alerts | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | a | Backup | 1 | desktop default, new repair | PASS | F11, F17, R01, S01 |
| /repairs | a | Customers | 1 | desktop default, new repair | PASS | E01, F06, R01, S01 |
| /repairs | a | Dashboard | 1 | desktop default, new repair | PASS | R01 |
| /repairs | a | Employees | 1 | desktop default, new repair | PASS | F09, R01, S01 |
| /repairs | a | Finance | 1 | desktop default, new repair | PASS | F08, R01, S01 |
| /repairs | a | Gunam Mobile QA ONLY | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | a | Inventory | 1 | desktop default, new repair | PASS | F04, R01, S01 |
| /repairs | a | Invoices | 1 | desktop default, new repair | PASS | F16, R01, S01 |
| /repairs | a | Mobile Reloads | 1 | desktop default, new repair | PASS | F09, R01, S01 |
| /repairs | a | Point of Sale | 1 | desktop default, new repair | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /repairs | a | Products | 1 | desktop default, new repair | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /repairs | a | Repairs | 1 | desktop default, new repair | PASS | F07, R01, S01 |
| /repairs | a | Reports | 1 | desktop default, new repair | PASS | F08, F16, R01, S01 |
| /repairs | a | Settings | 1 | desktop default, new repair | PASS | F10, F13, F18, R01, S01 |
| /repairs | a | Skip to main content | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | a | Switch demo profile | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | a | Switch demo profile. QA Owner Administrator | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | a | Users | 1 | desktop default, new repair | PASS | F15, R01, S01 |
| /repairs | button | All jobs 1 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Cancel | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Close form | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Collapse navigation | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Collected 0 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Delete QA-REP-001 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Diagnosing 1 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Edit QA-REP-001 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | In progress 0 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | New repair job | 1 | desktop default, new repair | PASS | F07 |
| /repairs | button | QA-REP-001 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Ready for pickup 0 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Received 0 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | button | Waiting for parts 0 | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | date | Target date | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | input | Device model | 1 | new repair | PASS | F07 |
| /repairs | input | IMEI / serial Optional | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | input | Search Repairs | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | number | Actual parts / cost (LKR) | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | number | Amount received (LKR) | 1 | new repair | PASS | F07 |
| /repairs | number | Customer charge (LKR) | 1 | new repair | PASS | F07 |
| /repairs | number | Estimated parts / cost (LKR) | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | select | Customer | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | select | Status Received Diagnosing Waiting for parts In progress Ready for pickup Collected | 1 | new repair | NOT TESTED | No direct action mapping |
| /repairs | select | Update QA-REP-001 status | 1 | desktop default, new repair | NOT TESTED | No direct action mapping |
| /repairs | submit | Create repair ticket | 1 | new repair | PASS | F07 |
| /repairs | textarea | Reported issue | 1 | new repair | PASS | F07 |
| /repairs | textarea | Technician notes Optional | 1 | new repair | NOT TESTED | No direct action mapping |
| /reports | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /reports | a | Customer credit LKR 1,000 Outstanding | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /reports | a | Dashboard | 1 | desktop default | PASS | R01 |
| /reports | a | Employees | 1 | desktop default | PASS | F09, R01, S01 |
| /reports | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /reports | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /reports | a | Inventory 1 Low-stock products | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /reports | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /reports | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /reports | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /reports | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /reports | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /reports | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /reports | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /reports | button | Collapse navigation | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | button | Daily report | 1 | desktop default | PASS | F08 |
| /reports | button | Export CSV | 1 | desktop default | PASS | F16 |
| /reports | button | Monthly report | 1 | desktop default | PASS | F08 |
| /reports | date | Report date | 1 | desktop default | PASS | F16 |
| /reports | summary | Completed reloads in period 0 | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | summary | Inventory levels 3 | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | summary | Outstanding customer credit 1 | 1 | desktop default | NOT TESTED | No direct action mapping |
| /reports | summary | Repair receipts in period 0 | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | 1 low stock alerts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Backup | 1 | desktop default | PASS | F11, F17, R01, S01 |
| /settings | a | Customers | 1 | desktop default | PASS | E01, F06, R01, S01 |
| /settings | a | Dashboard | 1 | desktop default | PASS | R01 |
| /settings | a | Demo accounts | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Employees | 2 | desktop default | PASS | F09, R01, S01 |
| /settings | a | Finance | 1 | desktop default | PASS | F08, R01, S01 |
| /settings | a | Gunam Mobile QA ONLY | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Inventory | 1 | desktop default | PASS | F04, R01, S01 |
| /settings | a | Invoices | 1 | desktop default | PASS | F16, R01, S01 |
| /settings | a | Mobile Reloads | 1 | desktop default | PASS | F09, R01, S01 |
| /settings | a | Open Atlas workspace | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Point of Sale | 1 | desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /settings | a | Products | 1 | desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /settings | a | Products & categories | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Repairs | 1 | desktop default | PASS | F07, R01, S01 |
| /settings | a | Reports | 1 | desktop default | PASS | F08, F16, R01, S01 |
| /settings | a | Settings | 1 | desktop default | PASS | F10, F13, F18, R01, S01 |
| /settings | a | Skip to main content | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Switch demo profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Switch demo profile. QA Owner Administrator | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | a | Users | 1 | desktop default | PASS | F15, R01, S01 |
| /settings | button | Blue preset | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Cancel | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Collapse navigation | 1 | desktop default | PASS | S01 |
| /settings | button | Default colors | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Restore default business profile | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Restore default invoice settings | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Restore display defaults | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | button | Restore original background | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | High contrast | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Reduce motion | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Show address | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Show background photos | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Show email | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Show phones | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | checkbox | Use shop logo | 1 | desktop default | PASS | F18 |
| /settings | color | Accent color | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | color | Primary color | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | color | Secondary color | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | email | Email | 1 | desktop default | PASS | F10 |
| /settings | file | Add background photo | 1 | desktop default | PASS | F18 |
| /settings | file | Upload shop logo | 1 | desktop default | PASS | F13, F18 |
| /settings | input | Shop name | 1 | desktop default | PASS | F10 |
| /settings | password | Development access token | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | range | Image blur | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | range | Image opacity | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | range | Overlay intensity | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | select | Display size Normal · 100% Large · 115% Extra large · 130% | 1 | desktop default | PASS | F10 |
| /settings | select | Icon size Normal Large Extra large | 1 | desktop default | PASS | F10 |
| /settings | select | Image position Center Top Bottom | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | select | Language தமிழ் English தமிழ் + English | 1 | desktop default | PASS | F10 |
| /settings | submit | Connect cloud sync | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | submit | Save changes | 1 | desktop default | PASS | F10, F18 |
| /settings | tel | Primary phone | 1 | desktop default | PASS | F10 |
| /settings | tel | Secondary phone | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | textarea | Additional phones (one per line) | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | textarea | Invoice footer | 1 | desktop default | NOT TESTED | No direct action mapping |
| /settings | textarea | Shop address | 1 | desktop default | PASS | F10 |
| /settings | textarea | Thank-you message | 1 | desktop default | NOT TESTED | No direct action mapping |
| /users | a | 1 low stock alerts | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | a | Backup | 1 | add demo user, desktop default | PASS | F11, F17, R01, S01 |
| /users | a | Customers | 1 | add demo user, desktop default | PASS | E01, F06, R01, S01 |
| /users | a | Dashboard | 1 | add demo user, desktop default | PASS | R01 |
| /users | a | Employees | 2 | add demo user, desktop default | PASS | F09, R01, S01 |
| /users | a | Finance | 1 | add demo user, desktop default | PASS | F08, R01, S01 |
| /users | a | Gunam Mobile QA ONLY | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | a | Inventory | 1 | add demo user, desktop default | PASS | F04, R01, S01 |
| /users | a | Invoices | 1 | add demo user, desktop default | PASS | F16, R01, S01 |
| /users | a | Mobile Reloads | 1 | add demo user, desktop default | PASS | F09, R01, S01 |
| /users | a | Point of Sale | 1 | add demo user, desktop default | PASS | A01, F01, F02, F03, F12, R01, R02, R03, R04, S01 |
| /users | a | Products | 1 | add demo user, desktop default | PASS | A02, E01, F05, F14, F18, R01, S01, X01 |
| /users | a | Repairs | 1 | add demo user, desktop default | PASS | F07, R01, S01 |
| /users | a | Reports | 1 | add demo user, desktop default | PASS | F08, F16, R01, S01 |
| /users | a | Settings | 1 | add demo user, desktop default | PASS | F10, F13, F18, R01, S01 |
| /users | a | Skip to main content | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | a | Switch demo profile | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | a | Switch demo profile. QA Owner Administrator | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | a | Users | 1 | add demo user, desktop default | PASS | F15, R01, S01 |
| /users | button | Add user | 1 | add demo user, desktop default | PASS | F15 |
| /users | button | Cancel | 1 | add demo user | NOT TESTED | No direct action mapping |
| /users | button | Close | 1 | add demo user | NOT TESTED | No direct action mapping |
| /users | button | Collapse navigation | 1 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | button | Edit | 3 | add demo user, desktop default | NOT TESTED | No direct action mapping |
| /users | checkbox | Active profile | 1 | add demo user | PASS | F15 |
| /users | input | Name | 1 | add demo user | PASS | F15 |
| /users | input | Username | 1 | add demo user | PASS | F15 |
| /users | select | Employee No employee linked QA Staff | 1 | add demo user | NOT TESTED | No direct action mapping |
| /users | select | Role Administrator Manager Cashier | 1 | add demo user | PASS | F15 |
| /users | submit | Save profile | 1 | add demo user | PASS | F15 |
