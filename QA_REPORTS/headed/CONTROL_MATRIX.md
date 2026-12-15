# Single-worker browser control execution

Chromium 149.0.7827.55, headed, 1 serial worker. 722 individual control records. 715 PASS, 0 FAIL, 7 BLOCKED, 0 NOT TESTED.

A control PASS records the asserted navigation, selected value, displayed dialog or control response described in that row. Full workflow expectations are tracked in the scripted suite. BLOCKED identifies a disabled state or dependency. NOT TESTED also covers clicks without an independently verified outcome. The evidence JSON preserves network and console details for each action.

[Per-control browser records](test-results/verified-controls.json)

| ID | Page | State | Control | Status | Observed outcome | Requests / responses | Console / request failures | Screenshot |
|---|---|---|---|---|---|---|---|---|
| I0001 | /login | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0002 | /login | default | Demo profile | PASS | Selected usr-manager and read back usr-manager | 0 / 0 | 0 / 0 |  |
| I0003 | /login | default | Enter workspace | PASS | Opened / | 0 / 0 | 0 / 0 |  |
| I0004 | / | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0005 | / | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0006 | / | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0007 | / | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0008 | / | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0009 | / | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0010 | / | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0011 | / | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0012 | / | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0013 | / | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0014 | / | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0015 | / | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0016 | / | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0017 | / | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0018 | / | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0019 | / | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0020 | / | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0021 | / | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0022 | / | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0023 | / | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0024 | / | default | New sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0025 | / | default | Low stock alerts 1 Products at or below threshold | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0026 | / | default | Pending repairs 1 Uncollected · 0 Ready | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0027 | / | default | Simulated mobile reloads 0 Completed · LKR 0 Margin | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0028 | / | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0029 | / | default | Open checkout | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0030 | / | default | Adjust inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0031 | / | default | See today's profit | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0032 | / | default | Record income or expense | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0033 | / | default | Find an invoice | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0034 | / | default | All invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0035 | / | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0036 | / | default | All repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0037 | / | default | QA training handset Diagnosing | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0038 | / | default | View products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0039 | / | default | QA Out-of-stock adapter Out of stock | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0040 | /pos | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0041 | /pos | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0042 | /pos | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0043 | /pos | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0044 | /pos | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0045 | /pos | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0046 | /pos | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0047 | /pos | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0048 | /pos | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0049 | /pos | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0050 | /pos | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0051 | /pos | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0052 | /pos | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0053 | /pos | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0054 | /pos | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0055 | /pos | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0056 | /pos | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0057 | /pos | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0058 | /pos | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0059 | /pos | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0060 | /pos | default | Scan barcode or search products | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| I0061 | /pos | default | All | PASS | Verified visible phone and accessory listings for the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0062 | /pos | default | QA Accessories | PASS | Verified visible phone and accessory listings for the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0063 | /pos | default | QA Phones | PASS | Verified visible phone and accessory listings for the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0064 | /pos | default | QA USB-C cable – நீளமான உபகரணப் பெயர் QA-CAB-01 LKR 1,500 8 Available | PASS | Clicked the product tile and verified a QA cable cart line (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0065 | /pos | default | QA Android handset QA-PHN-01 LKR 25,000 2 Available IMEI selection | PASS | Opened dialog QA Android handset | 0 / 0 | 0 / 0 |  |
| I0066 | /pos | default | QA Out-of-stock adapter QA-ZERO-01 LKR 1,000 0 Available | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. C12 verified the expected disabled state. | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0067 | /pos | default | Discount (LKR) | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. C12 verified the expected disabled state. | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0068 | /pos | default | Continue to payment LKR 0 | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. C12 verified the expected disabled state. | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0069 | /pos | QA Android handset | Close device selector | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0070 | /pos | QA Android handset | IMEI 990000000000001 Black · New · S/N QA-PHN-UNIT-1 Select | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0071 | /pos | QA Android handset | IMEI 990000000000002 Black · New · S/N QA-PHN-UNIT-2 Select | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0072 | /pos | QA Android handset | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0190 | /inventory | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0191 | /inventory | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0192 | /inventory | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0193 | /inventory | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0194 | /inventory | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0195 | /inventory | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0196 | /inventory | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0197 | /inventory | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0198 | /inventory | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0199 | /inventory | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0200 | /inventory | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0201 | /inventory | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0202 | /inventory | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0203 | /inventory | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0204 | /inventory | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0205 | /inventory | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0206 | /inventory | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0207 | /inventory | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0208 | /inventory | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0209 | /inventory | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0210 | /inventory | default | Manage phone IMEIs | PASS | Opened /products | 0 / 1 | 0 / 0 |  |
| I0211 | /inventory | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0212 | /inventory | default | Product | PASS | Selected qa-zero and read back qa-zero | 0 / 0 | 0 / 0 |  |
| I0213 | /inventory | default | Unit change | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0214 | /inventory | default | Reason | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0215 | /inventory | default | Save stock movement | PASS | Demo record state changed; app displayed | 0 / 0 | 0 / 0 |  |
| I0216 | /inventory | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0217 | /customers | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0218 | /customers | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0219 | /customers | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0220 | /customers | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0221 | /customers | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0222 | /customers | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0223 | /customers | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0224 | /customers | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0225 | /customers | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0226 | /customers | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0227 | /customers | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0228 | /customers | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0229 | /customers | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0230 | /customers | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0231 | /customers | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0232 | /customers | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0233 | /customers | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0234 | /customers | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0235 | /customers | default | Search Customers | PASS | Expected field value QA, observed QA | 0 / 0 | 0 / 0 |  |
| I0236 | /customers | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0237 | /customers | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0238 | /customers | default | Add customer | PASS | Opened dialog Add customer | 0 / 0 | 0 / 0 |  |
| I0239 | /customers | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0240 | /customers | default | History | PASS | Opened dialog Purchase history · QA Cash Customer | 0 / 0 | 0 / 0 |  |
| I0241 | /customers | default | Edit QA Cash Customer | PASS | Opened dialog Edit customer | 0 / 0 | 0 / 0 |  |
| I0242 | /customers | default | History | PASS | Opened dialog Purchase history · QA Credit Customer | 0 / 0 | 0 / 0 |  |
| I0243 | /customers | default | Repay | PASS | Opened dialog Receive credit · QA Credit Customer | 0 / 0 | 0 / 0 |  |
| I0244 | /customers | default | Edit QA Credit Customer | PASS | Opened dialog Edit customer | 0 / 0 | 0 / 0 |  |
| I0245 | /customers | Add customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0246 | /customers | Add customer | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0247 | /customers | Add customer | Phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0248 | /customers | Add customer | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0249 | /customers | Add customer | Address | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0250 | /customers | Add customer | Credit limit (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0251 | /customers | Add customer | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0252 | /customers | Add customer | Save customer | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0253 | /customers | Purchase history · QA Cash Customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0254 | /customers | Purchase history · QA Cash Customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0255 | /customers | Edit customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0256 | /customers | Edit customer | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0257 | /customers | Edit customer | Phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0258 | /customers | Edit customer | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0259 | /customers | Edit customer | Address | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0260 | /customers | Edit customer | Credit limit (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0261 | /customers | Edit customer | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0262 | /customers | Edit customer | Save customer | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0263 | /customers | Purchase history · QA Credit Customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0264 | /customers | Purchase history · QA Credit Customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0265 | /customers | Receive credit · QA Credit Customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0266 | /customers | Receive credit · QA Credit Customer | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0267 | /customers | Receive credit · QA Credit Customer | Received by | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0268 | /customers | Receive credit · QA Credit Customer | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0269 | /customers | Receive credit · QA Credit Customer | Record repayment | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0270 | /customers | Edit customer | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0271 | /customers | Edit customer | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0272 | /customers | Edit customer | Phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0273 | /customers | Edit customer | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0274 | /customers | Edit customer | Address | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0275 | /customers | Edit customer | Credit limit (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0276 | /customers | Edit customer | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0277 | /customers | Edit customer | Save customer | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0278 | /repairs | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0279 | /repairs | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0280 | /repairs | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0281 | /repairs | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0282 | /repairs | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0283 | /repairs | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0284 | /repairs | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0285 | /repairs | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0286 | /repairs | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0287 | /repairs | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0288 | /repairs | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0289 | /repairs | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0290 | /repairs | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0291 | /repairs | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0292 | /repairs | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0293 | /repairs | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0294 | /repairs | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0295 | /repairs | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0296 | /repairs | default | Search Repairs | PASS | Expected field value QA, observed QA | 0 / 0 | 0 / 0 |  |
| I0297 | /repairs | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0298 | /repairs | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0299 | /repairs | default | New repair job | PASS | Opened dialog New repair job | 0 / 0 | 0 / 0 |  |
| I0300 | /repairs | default | All jobs 1 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C06). | 0 / 0 | 0 / 0 | [C06](followup/test-results/chromium-controls.json) |
| I0301 | /repairs | default | Received 0 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0302 | /repairs | default | Diagnosing 1 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0303 | /repairs | default | Waiting for parts 0 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0304 | /repairs | default | In progress 0 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0305 | /repairs | default | Ready for pickup 0 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0306 | /repairs | default | Collected 0 | PASS | Verified whether the synthetic ticket is visible under the selected filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0307 | /repairs | default | QA-REP-001 | PASS | Opened dialog QA training handset | 0 / 0 | 0 / 0 |  |
| I0308 | /repairs | default | Update QA-REP-001 status | PASS | Selected Received and read back Received | 0 / 0 | 0 / 0 |  |
| I0309 | /repairs | default | Edit QA-REP-001 | PASS | Opened dialog Update repair job | 0 / 0 | 0 / 0 |  |
| I0310 | /repairs | default | Delete QA-REP-001 | PASS | Confirmation or printing prompt: Delete repair ticket QA-REP-001? | 0 / 0 | 0 / 0 |  |
| I0311 | /repairs | New repair job | Close form | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0312 | /repairs | New repair job | Customer | PASS | Selected qa-customer-credit and read back qa-customer-credit | 0 / 0 | 0 / 0 |  |
| I0313 | /repairs | New repair job | Device model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0314 | /repairs | New repair job | IMEI / serial Optional | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| I0315 | /repairs | New repair job | Reported issue | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0316 | /repairs | New repair job | Status | PASS | Selected Diagnosing and read back Diagnosing | 0 / 0 | 0 / 0 |  |
| I0317 | /repairs | New repair job | Target date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0318 | /repairs | New repair job | Estimated parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0319 | /repairs | New repair job | Actual parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0320 | /repairs | New repair job | Customer charge (LKR) | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0321 | /repairs | New repair job | Amount received (LKR) | PASS | Expected field value 0, observed 0 | 0 / 0 | 0 / 0 |  |
| I0322 | /repairs | New repair job | Technician notes Optional | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0323 | /repairs | New repair job | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0324 | /repairs | New repair job | Create repair ticket | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0325 | /repairs | QA training handset | Close details | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0326 | /repairs | QA training handset | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0327 | /repairs | QA training handset | Edit ticket | PASS | Opened dialog Update repair job | 0 / 0 | 0 / 0 |  |
| I0328 | /repairs | Update repair job | Close form | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0329 | /repairs | Update repair job | Customer | PASS | Selected qa-customer-cash and read back qa-customer-cash | 0 / 0 | 0 / 0 |  |
| I0330 | /repairs | Update repair job | Device model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0331 | /repairs | Update repair job | IMEI / serial Optional | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| I0332 | /repairs | Update repair job | Reported issue | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0333 | /repairs | Update repair job | Status | PASS | Selected Received and read back Received | 0 / 0 | 0 / 0 |  |
| I0334 | /repairs | Update repair job | Target date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0335 | /repairs | Update repair job | Estimated parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0336 | /repairs | Update repair job | Actual parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0337 | /repairs | Update repair job | Customer charge (LKR) | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0338 | /repairs | Update repair job | Amount received (LKR) | PASS | Expected field value 0, observed 0 | 0 / 0 | 0 / 0 |  |
| I0339 | /repairs | Update repair job | Technician notes Optional | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0340 | /repairs | Update repair job | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0341 | /repairs | Update repair job | Save changes | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0342 | /repairs | Update repair job | Close form | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0343 | /repairs | Update repair job | Customer | PASS | Selected qa-customer-cash and read back qa-customer-cash | 0 / 0 | 0 / 0 |  |
| I0344 | /repairs | Update repair job | Device model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0345 | /repairs | Update repair job | IMEI / serial Optional | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| I0346 | /repairs | Update repair job | Reported issue | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0347 | /repairs | Update repair job | Status | PASS | Selected Received and read back Received | 0 / 0 | 0 / 0 |  |
| I0348 | /repairs | Update repair job | Target date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0349 | /repairs | Update repair job | Estimated parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0350 | /repairs | Update repair job | Actual parts / cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0351 | /repairs | Update repair job | Customer charge (LKR) | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0352 | /repairs | Update repair job | Amount received (LKR) | PASS | Expected field value 0, observed 0 | 0 / 0 | 0 / 0 |  |
| I0353 | /repairs | Update repair job | Technician notes Optional | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0354 | /repairs | Update repair job | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0355 | /repairs | Update repair job | Save changes | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0356 | /finance | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0357 | /finance | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0358 | /finance | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0359 | /finance | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0360 | /finance | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0361 | /finance | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0362 | /finance | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0363 | /finance | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0364 | /finance | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0365 | /finance | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0366 | /finance | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0367 | /finance | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0368 | /finance | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0369 | /finance | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0370 | /finance | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0371 | /finance | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0372 | /finance | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0373 | /finance | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0374 | /finance | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0375 | /finance | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0376 | /finance | default | Add income | PASS | Opened dialog Record income | 0 / 0 | 0 / 0 |  |
| I0377 | /finance | default | Add expense | PASS | Opened dialog Record expense | 0 / 0 | 0 / 0 |  |
| I0378 | /finance | default | Daily | PASS | Verified the date input or monthly metric after changing the finance period (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0379 | /finance | default | Monthly | PASS | Verified the date input or monthly metric after changing the finance period (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0380 | /finance | default | Select a date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0381 | /finance | default | Add | PASS | Opened dialog Record income | 0 / 0 | 0 / 0 |  |
| I0382 | /finance | default | Add | PASS | Opened dialog Record expense | 0 / 0 | 0 / 0 |  |
| I0383 | /finance | Record income | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0384 | /finance | Record income | Date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0385 | /finance | Record income | Category | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0386 | /finance | Record income | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0387 | /finance | Record income | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0388 | /finance | Record income | Payment method | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0389 | /finance | Record income | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0390 | /finance | Record income | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0391 | /finance | Record expense | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0392 | /finance | Record expense | Date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0393 | /finance | Record expense | Category | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0394 | /finance | Record expense | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0395 | /finance | Record expense | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0396 | /finance | Record expense | Payment method | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0397 | /finance | Record expense | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0398 | /finance | Record expense | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0399 | /finance | Record income | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0400 | /finance | Record income | Date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0401 | /finance | Record income | Category | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0402 | /finance | Record income | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0403 | /finance | Record income | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0404 | /finance | Record income | Payment method | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0405 | /finance | Record income | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0406 | /finance | Record income | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0407 | /finance | Record expense | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0408 | /finance | Record expense | Date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0409 | /finance | Record expense | Category | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0410 | /finance | Record expense | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0411 | /finance | Record expense | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0412 | /finance | Record expense | Payment method | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0413 | /finance | Record expense | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0414 | /finance | Record expense | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0415 | /reloads | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0416 | /reloads | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0417 | /reloads | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0418 | /reloads | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0419 | /reloads | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0420 | /reloads | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0421 | /reloads | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0422 | /reloads | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0423 | /reloads | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0424 | /reloads | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0425 | /reloads | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0426 | /reloads | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0427 | /reloads | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0428 | /reloads | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0429 | /reloads | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0430 | /reloads | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0431 | /reloads | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0432 | /reloads | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0433 | /reloads | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0434 | /reloads | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0435 | /reloads | default | D Dialog | PASS | Verified the carrier-specific reload action after making the selection (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0436 | /reloads | default | M Mobitel | PASS | Verified the carrier-specific reload action after making the selection (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0437 | /reloads | default | H Hutch | PASS | Verified the carrier-specific reload action after making the selection (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0438 | /reloads | default | A Airtel | PASS | Verified the carrier-specific reload action after making the selection (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| I0439 | /reloads | default | Mobile number | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0440 | /reloads | default | Reload value (LKR) | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0441 | /reloads | default | Provider cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0442 | /reloads | default | Charge customer | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0443 | /reloads | default | Received by | PASS | Selected Card and read back Card | 0 / 0 | 0 / 0 |  |
| I0444 | /reloads | default | Record Dialog reload | PASS | Visible validation or status response: Enter a valid Sri Lankan mobile number. | 0 / 0 | 0 / 0 |  |
| I0445 | /reloads | default | Search | PASS | Expected field value QA, observed QA | 0 / 0 | 0 / 0 |  |
| I0446 | /reloads | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0447 | /employees | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0448 | /employees | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0449 | /employees | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0450 | /employees | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0451 | /employees | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0452 | /employees | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0453 | /employees | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0454 | /employees | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0455 | /employees | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0456 | /employees | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0457 | /employees | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0458 | /employees | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0459 | /employees | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0460 | /employees | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0461 | /employees | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0462 | /employees | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0463 | /employees | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0464 | /employees | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0465 | /employees | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0466 | /employees | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0467 | /employees | default | Add employee | PASS | Opened dialog Add employee | 0 / 0 | 0 / 0 |  |
| I0468 | /employees | default | Select a month | PASS | Expected field value 2026-11, observed 2026-11 | 0 / 0 | 0 / 0 |  |
| I0469 | /employees | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0470 | /employees | default | Pay | PASS | Opened dialog Record payment · QA Staff | 0 / 0 | 0 / 0 |  |
| I0471 | /employees | default | Edit QA Staff | PASS | Opened dialog Edit employee | 0 / 0 | 0 / 0 |  |
| I0472 | /employees | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0473 | /employees | Add employee | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0474 | /employees | Add employee | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0475 | /employees | Add employee | Phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0476 | /employees | Add employee | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0477 | /employees | Add employee | Position | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0478 | /employees | Add employee | Monthly salary (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0479 | /employees | Add employee | Start date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0480 | /employees | Add employee | Active employee | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0481 | /employees | Add employee | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0482 | /employees | Add employee | Save employee | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0483 | /employees | Record payment · QA Staff | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0484 | /employees | Record payment · QA Staff | Payment type | PASS | Selected Advance and read back Advance | 0 / 0 | 0 / 0 |  |
| I0485 | /employees | Record payment · QA Staff | Amount (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0486 | /employees | Record payment · QA Staff | Date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0487 | /employees | Record payment · QA Staff | Note | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0488 | /employees | Record payment · QA Staff | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0489 | /employees | Record payment · QA Staff | Save payment | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0490 | /employees | Edit employee | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0491 | /employees | Edit employee | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0492 | /employees | Edit employee | Phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0493 | /employees | Edit employee | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0494 | /employees | Edit employee | Position | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0495 | /employees | Edit employee | Monthly salary (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0496 | /employees | Edit employee | Start date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0497 | /employees | Edit employee | Active employee | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0498 | /employees | Edit employee | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0499 | /employees | Edit employee | Save employee | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0500 | /reports | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0501 | /reports | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0502 | /reports | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0503 | /reports | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0504 | /reports | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0505 | /reports | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0506 | /reports | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0507 | /reports | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0508 | /reports | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0509 | /reports | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0510 | /reports | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0511 | /reports | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0512 | /reports | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0513 | /reports | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0514 | /reports | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0515 | /reports | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0516 | /reports | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0517 | /reports | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0518 | /reports | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0519 | /reports | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0520 | /reports | default | Export CSV | PASS | Browser download mobile-store-day-report-2026-12-16.csv | 0 / 0 | 0 / 0 |  |
| I0521 | /reports | default | Daily report | PASS | Verified the report summary heading after changing periods (F08). | 0 / 0 | 0 / 0 | [F08](test-results/chromium-workflows.json) |
| I0522 | /reports | default | Monthly report | PASS | Verified the report summary heading after changing periods (F08). | 0 / 0 | 0 / 0 | [F08](test-results/chromium-workflows.json) |
| I0523 | /reports | default | Report date | PASS | Expected field value 2026-12-15, observed 2026-12-15 | 0 / 0 | 0 / 0 |  |
| I0524 | /reports | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0525 | /reports | default | Inventory 1 Low-stock products | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0526 | /reports | default | Customer credit LKR 1,000 Outstanding | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0527 | /reports | default | Inventory levels 3 | PASS | Clicked the disclosure in both directions and verified its expanded state (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0528 | /reports | default | Inventory levels | PASS | Opened the parent disclosure, focused the table region and closed it (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0529 | /reports | default | Outstanding customer credit 1 | PASS | Clicked the disclosure in both directions and verified its expanded state (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0530 | /reports | default | Outstanding customer credit | PASS | Opened the parent disclosure, focused the table region and closed it (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0531 | /reports | default | Repair receipts in period 0 | PASS | Clicked the disclosure in both directions and verified its expanded state (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0532 | /reports | default | Completed reloads in period 0 | PASS | Clicked the disclosure in both directions and verified its expanded state (C08). | 0 / 0 | 0 / 0 | [C08](followup/test-results/chromium-controls.json) |
| I0533 | /invoices | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0534 | /invoices | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0535 | /invoices | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0536 | /invoices | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0537 | /invoices | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0538 | /invoices | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0539 | /invoices | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0540 | /invoices | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0541 | /invoices | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0542 | /invoices | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0543 | /invoices | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0544 | /invoices | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0545 | /invoices | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0546 | /invoices | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0547 | /invoices | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0548 | /invoices | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0549 | /invoices | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0550 | /invoices | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0551 | /invoices | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0552 | /invoices | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0553 | /invoices | default | Search invoice, customer or IMEI | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| I0554 | /invoices | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0555 | /invoices | default | Reprint | PASS | Opened dialog INV-20261215-002 | 0 / 0 | 0 / 0 |  |
| I0556 | /invoices | default | Reprint | PASS | Opened dialog INV-20261215-001 | 0 / 0 | 0 / 0 |  |
| I0557 | /invoices | INV-20261215-002 | Close invoice preview | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0558 | /invoices | INV-20261215-002 | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0559 | /invoices | INV-20261215-002 | Print invoice | PASS | Browser print call observed with the native dialog intercepted | 0 / 0 | 0 / 0 |  |
| I0560 | /invoices | INV-20261215-001 | Close invoice preview | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0561 | /invoices | INV-20261215-001 | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0562 | /invoices | INV-20261215-001 | Print invoice | PASS | Browser print call observed with the native dialog intercepted | 0 / 0 | 0 / 0 |  |
| I0563 | /users | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0564 | /users | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0565 | /users | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0566 | /users | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0567 | /users | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0568 | /users | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0569 | /users | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0570 | /users | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0571 | /users | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0572 | /users | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0573 | /users | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0574 | /users | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0575 | /users | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0576 | /users | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0577 | /users | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0578 | /users | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0579 | /users | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0580 | /users | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0581 | /users | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0582 | /users | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0583 | /users | default | Add user | PASS | Opened dialog Add user | 0 / 0 | 0 / 0 |  |
| I0584 | /users | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0585 | /users | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| I0586 | /users | default | Edit | PASS | Opened dialog Edit user | 0 / 0 | 0 / 0 |  |
| I0587 | /users | default | Edit | PASS | Opened dialog Edit user | 0 / 0 | 0 / 0 |  |
| I0588 | /users | default | Edit | PASS | Opened dialog Edit user | 0 / 0 | 0 / 0 |  |
| I0589 | /users | Add user | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0590 | /users | Add user | Employee | PASS | Selected qa-employee and read back qa-employee | 0 / 0 | 0 / 0 |  |
| I0591 | /users | Add user | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0592 | /users | Add user | Username | PASS | Expected field value headed-qa-clerk, observed headed-qa-clerk | 0 / 0 | 0 / 0 |  |
| I0593 | /users | Add user | Role | PASS | Selected admin and read back admin | 0 / 0 | 0 / 0 |  |
| I0594 | /users | Add user | Active profile | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0595 | /users | Add user | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0596 | /users | Add user | Save profile | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0597 | /users | Edit user | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0598 | /users | Edit user | Employee | PASS | Selected qa-employee and read back qa-employee | 0 / 0 | 0 / 0 |  |
| I0599 | /users | Edit user | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0600 | /users | Edit user | Username | PASS | Expected field value headed-qa-clerk, observed headed-qa-clerk | 0 / 0 | 0 / 0 |  |
| I0601 | /users | Edit user | Role | PASS | Selected manager and read back manager | 0 / 0 | 0 / 0 |  |
| I0602 | /users | Edit user | Active profile | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0603 | /users | Edit user | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0604 | /users | Edit user | Save profile | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0605 | /users | Edit user | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0606 | /users | Edit user | Employee | PASS | Selected qa-employee and read back qa-employee | 0 / 0 | 0 / 0 |  |
| I0607 | /users | Edit user | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0608 | /users | Edit user | Username | PASS | Expected field value headed-qa-clerk, observed headed-qa-clerk | 0 / 0 | 0 / 0 |  |
| I0609 | /users | Edit user | Role | PASS | Selected admin and read back admin | 0 / 0 | 0 / 0 |  |
| I0610 | /users | Edit user | Active profile | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0611 | /users | Edit user | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0612 | /users | Edit user | Save profile | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0613 | /users | Edit user | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0614 | /users | Edit user | Employee | PASS | Selected qa-employee and read back qa-employee | 0 / 0 | 0 / 0 |  |
| I0615 | /users | Edit user | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0616 | /users | Edit user | Username | PASS | Expected field value headed-qa-clerk, observed headed-qa-clerk | 0 / 0 | 0 / 0 |  |
| I0617 | /users | Edit user | Role | PASS | Selected admin and read back admin | 0 / 0 | 0 / 0 |  |
| I0618 | /users | Edit user | Active profile | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0619 | /users | Edit user | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0620 | /users | Edit user | Save profile | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0621 | /backup | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0622 | /backup | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0623 | /backup | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0624 | /backup | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0625 | /backup | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0626 | /backup | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0627 | /backup | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0628 | /backup | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0629 | /backup | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0630 | /backup | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0631 | /backup | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0632 | /backup | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0633 | /backup | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0634 | /backup | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0635 | /backup | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0636 | /backup | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0637 | /backup | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0638 | /backup | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0639 | /backup | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0640 | /backup | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0641 | /backup | default | Download backup | PASS | Browser download mobile-store-pos-backup-2026-12-15.json | 0 / 0 | 0 / 0 |  |
| I0642 | /backup | default | Choose backup file | PASS | Confirmation or printing prompt: Import this backup and replace the current local database? | 0 / 0 | 0 / 0 |  |
| I0643 | /backup | default | Save simulated copy | PASS | Visible validation or status response: Simulated backup saved in this browser at 12/16/2026, 1:53:30 AM. It was not uploaded. | 0 / 0 | 0 / 0 |  |
| I0644 | /backup | default | Restore copy | PASS | Confirmation or printing prompt: Restore this browser backup and replace the current demo database? | 0 / 0 | 0 / 0 |  |
| I0703 | /qa-unrecognized-page | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0704 | /qa-unrecognized-page | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0705 | /qa-unrecognized-page | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0706 | /qa-unrecognized-page | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0707 | /qa-unrecognized-page | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0708 | /qa-unrecognized-page | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0709 | /qa-unrecognized-page | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0710 | /qa-unrecognized-page | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0711 | /qa-unrecognized-page | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0712 | /qa-unrecognized-page | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0713 | /qa-unrecognized-page | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0714 | /qa-unrecognized-page | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0715 | /qa-unrecognized-page | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0716 | /qa-unrecognized-page | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0717 | /qa-unrecognized-page | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0718 | /qa-unrecognized-page | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0719 | /qa-unrecognized-page | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| I0720 | /qa-unrecognized-page | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0721 | /qa-unrecognized-page | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0722 | /qa-unrecognized-page | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| R-I0001 | /products | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| R-I0002 | /products | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| R-I0003 | /products | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| R-I0004 | /products | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| R-I0005 | /products | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| R-I0006 | /products | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| R-I0007 | /products | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| R-I0008 | /products | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| R-I0009 | /products | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| R-I0010 | /products | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| R-I0011 | /products | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| R-I0012 | /products | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| R-I0013 | /products | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| R-I0014 | /products | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| R-I0015 | /products | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| R-I0016 | /products | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| R-I0017 | /products | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 0 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| R-I0018 | /products | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| R-I0019 | /products | default | Search Products | PASS | Expected field value QA, observed QA | 0 / 0 | 0 / 0 |  |
| R-I0020 | /products | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| R-I0021 | /products | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| R-I0022 | /products | default | Add product | PASS | Opened dialog Add product | 0 / 0 | 0 / 0 |  |
| R-I0023 | /products | default | Manage categories | PASS | Opened dialog Manage categories | 0 / 0 | 0 / 0 |  |
| R-I0024 | /products | default | All products | PASS | Verified the expected cable and phone rows for the selected catalog filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| R-I0025 | /products | default | QA Accessories | PASS | Verified the expected cable and phone rows for the selected catalog filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| R-I0026 | /products | default | QA Phones | PASS | Verified the expected cable and phone rows for the selected catalog filter (C12). | 0 / 0 | 0 / 0 | [C12](validation/test-results/chromium-controls.json) |
| R-I0027 | /products | default | Scrollable table | PASS | Verified keyboard focus and horizontal movement where columns overflowed (C04). | 0 / 0 | 0 / 0 | [C04](final-recheck/test-results/chromium-controls.json) |
| R-I0028 | /products | default | Edit QA USB-C cable – நீளமான உபகரணப் பெயர் | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| R-I0029 | /products | default | Edit QA Android handset | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| R-I0030 | /products | default | 3 Devices | PASS | Opened dialog QA Android handset / Receive a phone | 0 / 0 | 0 / 0 |  |
| R-I0031 | /products | default | Edit QA Out-of-stock adapter | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| R-I0032 | /products | Add product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0033 | /products | Add product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| R-I0034 | /products | Add product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| R-I0035 | /products | Add product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0036 | /products | Add product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0037 | /products | Add product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0038 | /products | Add product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0039 | /products | Add product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| R-I0040 | /products | Add product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0041 | /products | Add product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0042 | /products | Add product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| R-I0043 | /products | Add product | Track individual IMEIs | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| R-I0044 | /products | Add product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0045 | /products | Add product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0046 | /products | Add product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0047 | /products | Add product | Save | PASS | Visible validation or status response: That SKU or barcode is already in use. | 0 / 0 | 0 / 0 |  |
| R-I0048 | /products | Manage categories | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0049 | /products | Manage categories | QA Accessories | PASS | Verified the English category field after selecting each record and both fields after reset (C13). | 0 / 0 | 0 / 0 | [C13](final-recheck/test-results/chromium-controls.json) |
| R-I0050 | /products | Manage categories | QA Phones | PASS | Verified the English category field after selecting each record and both fields after reset (C13). | 0 / 0 | 0 / 0 | [C13](final-recheck/test-results/chromium-controls.json) |
| R-I0051 | /products | Manage categories | New category | PASS | Verified the English category field after selecting each record and both fields after reset (C13). | 0 / 0 | 0 / 0 | [C13](final-recheck/test-results/chromium-controls.json) |
| R-I0052 | /products | Manage categories | English category name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0053 | /products | Manage categories | Tamil category name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0054 | /products | Manage categories | Display order | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| R-I0055 | /products | Manage categories | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0056 | /products | Manage categories | Save category | PASS | Demo record state changed; app displayed Category saved. | 0 / 0 | 0 / 0 |  |
| R-I0057 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0058 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| R-I0059 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| R-I0060 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0061 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0062 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0063 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0064 | /products | Edit product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| R-I0065 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0066 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0067 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| R-I0068 | /products | Edit product | Track individual IMEIs | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
| R-I0069 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0070 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0071 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0072 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0073 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0074 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| R-I0075 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| R-I0076 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0077 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0078 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0079 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0080 | /products | Edit product | Category | PASS | Selected qa-accessories and read back qa-accessories | 0 / 0 | 0 / 0 |  |
| R-I0081 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0082 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0083 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| R-I0084 | /products | Edit product | Track individual IMEIs | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
| R-I0085 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0086 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0087 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0088 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0089 | /products | QA Android handset / Receive a phone | Close IMEI inventory | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0090 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000001 status | PASS | Selected Reserved and read back Reserved | 0 / 0 | 0 / 0 |  |
| R-I0091 | /products | QA Android handset / Receive a phone | Remove IMEI 990000000000001 | PASS | Confirmation or printing prompt: Remove IMEI 990000000000001 from this inventory? | 0 / 0 | 0 / 0 |  |
| R-I0092 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000002 status | PASS | Selected Reserved and read back Reserved | 0 / 0 | 0 / 0 |  |
| R-I0093 | /products | QA Android handset / Receive a phone | Remove IMEI 990000000000002 | PASS | Confirmation or printing prompt: Remove IMEI 990000000000002 from this inventory? | 0 / 0 | 0 / 0 |  |
| R-I0094 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000003 status | PASS | Selected In stock and read back In stock | 0 / 0 | 0 / 0 |  |
| R-I0095 | /products | QA Android handset / Receive a phone | IMEI | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| R-I0096 | /products | QA Android handset / Receive a phone | Serial number Optional | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0097 | /products | QA Android handset / Receive a phone | Color | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0098 | /products | QA Android handset / Receive a phone | Condition | PASS | Selected Used and read back Used | 0 / 0 | 0 / 0 |  |
| R-I0099 | /products | QA Android handset / Receive a phone | Unit cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0100 | /products | QA Android handset / Receive a phone | Add device | PASS | Demo record state changed; app displayed | 0 / 0 | 0 / 0 |  |
| R-I0101 | /products | QA Android handset / Receive a phone | Done | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0102 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0103 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| R-I0104 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| R-I0105 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0106 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0107 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0108 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0109 | /products | Edit product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| R-I0110 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0111 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| R-I0112 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| R-I0113 | /products | Edit product | Track individual IMEIs | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| R-I0114 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0115 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0116 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0117 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| R-I0118 | /settings | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| R-I0119 | /settings | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| R-I0120 | /settings | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| R-I0121 | /settings | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| R-I0122 | /settings | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| R-I0123 | /settings | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| R-I0124 | /settings | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| R-I0125 | /settings | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| R-I0126 | /settings | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| R-I0127 | /settings | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| R-I0128 | /settings | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| R-I0129 | /settings | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| R-I0130 | /settings | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| R-I0131 | /settings | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| R-I0132 | /settings | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| R-I0133 | /settings | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| R-I0134 | /settings | default | Skip to main content | PASS | Activated with Enter and verified hash and main-region focus (C01). | 0 / 0 | 1 / 0 | [C01](rechecks/test-results/chromium-controls.json) |
| R-I0135 | /settings | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| R-I0136 | /settings | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| R-I0137 | /settings | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| R-I0138 | /settings | default | Language | PASS | Selected ta and read back ta | 0 / 0 | 0 / 0 |  |
| R-I0139 | /settings | default | Display size | PASS | Selected normal and read back normal | 0 / 0 | 0 / 0 |  |
| R-I0140 | /settings | default | Icon size | PASS | Selected normal and read back normal | 0 / 0 | 0 / 0 |  |
| R-I0141 | /settings | default | High contrast | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| R-I0142 | /settings | default | Reduce motion | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| R-I0143 | /settings | default | Restore display defaults | PASS | Verified checkbox defaults and restored 115% scale (C07). | 0 / 0 | 0 / 0 | [C07](followup/test-results/chromium-controls.json) |
| R-I0144 | /settings | default | Products & categories | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| R-I0145 | /settings | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| R-I0146 | /settings | default | Demo accounts | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| R-I0147 | /settings | default | Shop name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0148 | /settings | default | Primary phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| R-I0149 | /settings | default | Secondary phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| R-I0150 | /settings | default | Additional phones (one per line) | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| R-I0151 | /settings | default | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| R-I0152 | /settings | default | Shop address | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0153 | /settings | default | Restore default business profile | PASS | Verified the shop name default in the unsaved draft (C14). | 0 / 0 | 0 / 0 | [C14](final-recheck/test-results/chromium-controls.json) |
| R-I0154 | /settings | default | Upload shop logo | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0155 | /settings | default | Add background photo | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| R-I0156 | /settings | default | Show background photos | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0157 | /settings | default | Image position | PASS | Selected top and read back top | 0 / 0 | 0 / 0 |  |
| R-I0158 | /settings | default | Image opacity | PASS | Read back 0 | 0 / 0 | 0 / 0 |  |
| R-I0159 | /settings | default | Image blur | PASS | Read back 20 | 0 / 0 | 0 / 0 |  |
| R-I0160 | /settings | default | Overlay intensity | PASS | Read back 0 | 0 / 0 | 0 / 0 |  |
| R-I0161 | /settings | default | Primary color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| R-I0162 | /settings | default | Secondary color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| R-I0163 | /settings | default | Accent color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| R-I0164 | /settings | default | Restore original background | PASS | Verified the custom photo is no longer selected (C11). | 0 / 0 | 0 / 0 | [C11](final-recheck/test-results/chromium-controls.json) |
| R-I0165 | /settings | default | Default colors | PASS | Verified the previously selected blue color was reset (C10). | 0 / 0 | 0 / 0 | [C10](final-recheck/test-results/chromium-controls.json) |
| R-I0166 | /settings | default | Blue preset | PASS | Verified the primary color field matches the preset (C10). | 0 / 0 | 0 / 0 | [C10](final-recheck/test-results/chromium-controls.json) |
| R-I0167 | /settings | default | Use shop logo | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0168 | /settings | default | Show phones | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0169 | /settings | default | Show email | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0170 | /settings | default | Show address | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| R-I0171 | /settings | default | Invoice footer | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0172 | /settings | default | Thank-you message | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| R-I0173 | /settings | default | Restore default invoice settings | PASS | Verified the temporary invoice footer was replaced (C14). | 0 / 0 | 0 / 0 | [C14](final-recheck/test-results/chromium-controls.json) |
| R-I0174 | /settings | default | Save changes | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. Enabled state separately verified in F10. | 0 / 0 | 0 / 0 | [F10](test-results/chromium-workflows.json) |
| R-I0175 | /settings | default | Cancel | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. Enabled state separately verified in C10. | 0 / 0 | 0 / 0 | [C10](final-recheck/test-results/chromium-controls.json) |
