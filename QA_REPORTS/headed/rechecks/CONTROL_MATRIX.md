# Single-worker browser control execution

Chromium 149.0.7827.55, headed, 1 serial worker. 175 individual control records. 159 PASS, 0 FAIL, 4 BLOCKED, 12 NOT TESTED.

A control PASS records the asserted navigation, selected value, displayed dialog or control response described in that row. Full workflow expectations are tracked in the scripted suite. BLOCKED identifies a disabled state or dependency. NOT TESTED also covers clicks without an independently verified outcome. The evidence JSON preserves network and console details for each action.

[Per-control browser records](test-results/interaction-controls.json)

| ID | Page | State | Control | Status | Observed outcome | Requests / responses | Console / request failures | Screenshot |
|---|---|---|---|---|---|---|---|---|
| I0001 | /products | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0002 | /products | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0003 | /products | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0004 | /products | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0005 | /products | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0006 | /products | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0007 | /products | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0008 | /products | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0009 | /products | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0010 | /products | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0011 | /products | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0012 | /products | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0013 | /products | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0014 | /products | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0015 | /products | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0016 | /products | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0017 | /products | default | Skip to main content | PASS | Keyboard activation focused element main-content and set hash #main-content | 0 / 0 | 0 / 0 |  |
| I0018 | /products | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0019 | /products | default | Search Products | PASS | Expected field value QA, observed QA | 0 / 0 | 0 / 0 |  |
| I0020 | /products | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0021 | /products | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0022 | /products | default | Add product | PASS | Opened dialog Add product | 0 / 0 | 0 / 0 |  |
| I0023 | /products | default | Manage categories | PASS | Opened dialog Manage categories | 0 / 0 | 0 / 0 |  |
| I0024 | /products | default | All products | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0025 | /products | default | QA Accessories | NOT TESTED | Clicked and observed a rendered state change; expected behavior still needs a specific assertion. | 0 / 0 | 0 / 0 |  |
| I0026 | /products | default | QA Phones | NOT TESTED | Clicked and observed a rendered state change; expected behavior still needs a specific assertion. | 0 / 0 | 0 / 0 |  |
| I0027 | /products | default | Scrollable table | PASS | Keyboard scroll offset changed from 0 to 30 | 0 / 0 | 0 / 0 |  |
| I0028 | /products | default | Edit QA USB-C cable – நீளமான உபகரணப் பெயர் | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| I0029 | /products | default | Edit QA Android handset | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| I0030 | /products | default | 3 Devices | PASS | Opened dialog QA Android handset / Receive a phone | 0 / 0 | 0 / 0 |  |
| I0031 | /products | default | Edit QA Out-of-stock adapter | PASS | Opened dialog Edit product | 0 / 0 | 0 / 0 |  |
| I0032 | /products | Add product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0033 | /products | Add product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| I0034 | /products | Add product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| I0035 | /products | Add product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0036 | /products | Add product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0037 | /products | Add product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0038 | /products | Add product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0039 | /products | Add product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| I0040 | /products | Add product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0041 | /products | Add product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0042 | /products | Add product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0043 | /products | Add product | Track individual IMEIs | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| I0044 | /products | Add product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0045 | /products | Add product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0046 | /products | Add product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0047 | /products | Add product | Save | PASS | Visible validation or status response: That SKU or barcode is already in use. | 0 / 0 | 0 / 0 |  |
| I0048 | /products | Manage categories | Close | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0049 | /products | Manage categories | QA Accessories | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0050 | /products | Manage categories | QA Phones | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0051 | /products | Manage categories | New category | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0052 | /products | Manage categories | English category name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0053 | /products | Manage categories | Tamil category name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0054 | /products | Manage categories | Display order | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0055 | /products | Manage categories | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0056 | /products | Manage categories | Save category | PASS | Demo record state changed; app displayed Category saved. | 0 / 0 | 0 / 0 |  |
| I0057 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0058 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| I0059 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| I0060 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0061 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0062 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0063 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0064 | /products | Edit product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| I0065 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0066 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0067 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0068 | /products | Edit product | Track individual IMEIs | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
| I0069 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0070 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0071 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0072 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0073 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0074 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| I0075 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| I0076 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0077 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0078 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0079 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0080 | /products | Edit product | Category | PASS | Selected qa-accessories and read back qa-accessories | 0 / 0 | 0 / 0 |  |
| I0081 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0082 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0083 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0084 | /products | Edit product | Track individual IMEIs | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
| I0085 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0086 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0087 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0088 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0089 | /products | QA Android handset / Receive a phone | Close IMEI inventory | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0090 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000001 status | PASS | Selected Reserved and read back Reserved | 0 / 0 | 0 / 0 |  |
| I0091 | /products | QA Android handset / Receive a phone | Remove IMEI 990000000000001 | PASS | Confirmation or printing prompt: Remove IMEI 990000000000001 from this inventory? | 0 / 0 | 0 / 0 |  |
| I0092 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000002 status | PASS | Selected Reserved and read back Reserved | 0 / 0 | 0 / 0 |  |
| I0093 | /products | QA Android handset / Receive a phone | Remove IMEI 990000000000002 | PASS | Confirmation or printing prompt: Remove IMEI 990000000000002 from this inventory? | 0 / 0 | 0 / 0 |  |
| I0094 | /products | QA Android handset / Receive a phone | Set IMEI 990000000000003 status | PASS | Selected In stock and read back In stock | 0 / 0 | 0 / 0 |  |
| I0095 | /products | QA Android handset / Receive a phone | IMEI | PASS | Expected field value 356789012345674, observed 356789012345674 | 0 / 0 | 0 / 0 |  |
| I0096 | /products | QA Android handset / Receive a phone | Serial number Optional | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0097 | /products | QA Android handset / Receive a phone | Color | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0098 | /products | QA Android handset / Receive a phone | Condition | PASS | Selected Used and read back Used | 0 / 0 | 0 / 0 |  |
| I0099 | /products | QA Android handset / Receive a phone | Unit cost (LKR) | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0100 | /products | QA Android handset / Receive a phone | Add device | PASS | Demo record state changed; app displayed | 0 / 0 | 0 / 0 |  |
| I0101 | /products | QA Android handset / Receive a phone | Done | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0102 | /products | Edit product | Name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0103 | /products | Edit product | SKU | PASS | Expected field value QA-HEADED-01, observed QA-HEADED-01 | 0 / 0 | 0 / 0 |  |
| I0104 | /products | Edit product | Barcode | PASS | Expected field value 2026121500012, observed 2026121500012 | 0 / 0 | 0 / 0 |  |
| I0105 | /products | Edit product | Brand | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0106 | /products | Edit product | Model | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0107 | /products | Edit product | Warranty | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0108 | /products | Edit product | Description | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0109 | /products | Edit product | Category | PASS | Selected qa-phones and read back qa-phones | 0 / 0 | 0 / 0 |  |
| I0110 | /products | Edit product | Purchase cost | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0111 | /products | Edit product | Selling price | PASS | Expected field value 500, observed 500 | 0 / 0 | 0 / 0 |  |
| I0112 | /products | Edit product | Low stock threshold | PASS | Expected field value 2, observed 2 | 0 / 0 | 0 / 0 |  |
| I0113 | /products | Edit product | Track individual IMEIs | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| I0114 | /products | Edit product | Active | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0115 | /products | Edit product | Upload product image | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0116 | /products | Edit product | Cancel | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0117 | /products | Edit product | Save | PASS | Dialog closed | 0 / 0 | 0 / 0 |  |
| I0118 | /settings | default | Gunam Mobile QA ONLY | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0119 | /settings | default | Dashboard | PASS | Expected route /, observed / | 0 / 0 | 0 / 0 |  |
| I0120 | /settings | default | Point of Sale | PASS | Expected route /pos, observed /pos | 0 / 0 | 0 / 0 |  |
| I0121 | /settings | default | Products | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0122 | /settings | default | Customers | PASS | Expected route /customers, observed /customers | 0 / 0 | 0 / 0 |  |
| I0123 | /settings | default | Repairs | PASS | Expected route /repairs, observed /repairs | 0 / 0 | 0 / 0 |  |
| I0124 | /settings | default | Mobile Reloads | PASS | Expected route /reloads, observed /reloads | 0 / 0 | 0 / 0 |  |
| I0125 | /settings | default | Inventory | PASS | Expected route /inventory, observed /inventory | 0 / 0 | 0 / 0 |  |
| I0126 | /settings | default | Finance | PASS | Expected route /finance, observed /finance | 0 / 0 | 0 / 0 |  |
| I0127 | /settings | default | Invoices | PASS | Expected route /invoices, observed /invoices | 0 / 0 | 0 / 0 |  |
| I0128 | /settings | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0129 | /settings | default | Reports | PASS | Expected route /reports, observed /reports | 0 / 0 | 0 / 0 |  |
| I0130 | /settings | default | Users | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0131 | /settings | default | Backup | PASS | Expected route /backup, observed /backup | 0 / 0 | 0 / 0 |  |
| I0132 | /settings | default | Settings | PASS | Expected route /settings, observed /settings | 0 / 0 | 0 / 0 |  |
| I0133 | /settings | default | Switch demo profile. QA Owner Administrator | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0134 | /settings | default | Skip to main content | PASS | Keyboard activation focused element main-content and set hash #main-content | 0 / 0 | 1 / 0 |  |
| I0135 | /settings | default | Collapse navigation | PASS | Changed document language or expanded state | 0 / 0 | 0 / 0 |  |
| I0136 | /settings | default | 1 low stock alerts | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0137 | /settings | default | Switch demo profile | PASS | Expected route /login, observed /login | 0 / 0 | 0 / 0 |  |
| I0138 | /settings | default | Language | PASS | Selected ta and read back ta | 0 / 0 | 0 / 0 |  |
| I0139 | /settings | default | Display size | PASS | Selected normal and read back normal | 0 / 0 | 0 / 0 |  |
| I0140 | /settings | default | Icon size | PASS | Selected normal and read back normal | 0 / 0 | 0 / 0 |  |
| I0141 | /settings | default | High contrast | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| I0142 | /settings | default | Reduce motion | PASS | Checked state true | 0 / 0 | 0 / 0 |  |
| I0143 | /settings | default | Restore display defaults | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0144 | /settings | default | Products & categories | PASS | Expected route /products, observed /products | 0 / 0 | 0 / 0 |  |
| I0145 | /settings | default | Employees | PASS | Expected route /employees, observed /employees | 0 / 0 | 0 / 0 |  |
| I0146 | /settings | default | Demo accounts | PASS | Expected route /users, observed /users | 0 / 0 | 0 / 0 |  |
| I0147 | /settings | default | Shop name | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0148 | /settings | default | Primary phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0149 | /settings | default | Secondary phone | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0150 | /settings | default | Additional phones (one per line) | PASS | Expected field value 0770000015, observed 0770000015 | 0 / 0 | 0 / 0 |  |
| I0151 | /settings | default | Email | PASS | Expected field value headed-qa@example.invalid, observed headed-qa@example.invalid | 0 / 0 | 0 / 0 |  |
| I0152 | /settings | default | Shop address | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0153 | /settings | default | Restore default business profile | NOT TESTED | Clicked and observed a rendered state change; expected behavior still needs a specific assertion. | 0 / 0 | 0 / 0 |  |
| I0154 | /settings | default | Upload shop logo | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0155 | /settings | default | Add background photo | PASS | Preview ready message | 0 / 0 | 0 / 0 |  |
| I0156 | /settings | default | Show background photos | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0157 | /settings | default | Image position | PASS | Selected top and read back top | 0 / 0 | 0 / 0 |  |
| I0158 | /settings | default | Image opacity | PASS | Read back 0 | 0 / 0 | 0 / 0 |  |
| I0159 | /settings | default | Image blur | PASS | Read back 20 | 0 / 0 | 0 / 0 |  |
| I0160 | /settings | default | Overlay intensity | PASS | Read back 0 | 0 / 0 | 0 / 0 |  |
| I0161 | /settings | default | Primary color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| I0162 | /settings | default | Secondary color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| I0163 | /settings | default | Accent color | PASS | Read back #144738 | 0 / 0 | 0 / 0 |  |
| I0164 | /settings | default | Restore original background | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0165 | /settings | default | Default colors | NOT TESTED | Clicked. No independently verified UI, network, download, or storage effect in this state. | 0 / 0 | 0 / 0 |  |
| I0166 | /settings | default | Blue preset | NOT TESTED | Clicked and observed a rendered state change; expected behavior still needs a specific assertion. | 0 / 0 | 0 / 0 |  |
| I0167 | /settings | default | Use shop logo | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0168 | /settings | default | Show phones | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0169 | /settings | default | Show email | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0170 | /settings | default | Show address | PASS | Checked state false | 0 / 0 | 0 / 0 |  |
| I0171 | /settings | default | Invoice footer | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0172 | /settings | default | Thank-you message | PASS | Expected field value QA headed fixture, observed QA headed fixture | 0 / 0 | 0 / 0 |  |
| I0173 | /settings | default | Restore default invoice settings | NOT TESTED | Clicked and observed a rendered state change; expected behavior still needs a specific assertion. | 0 / 0 | 0 / 0 |  |
| I0174 | /settings | default | Save changes | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
| I0175 | /settings | default | Cancel | BLOCKED | Disabled in this captured state. Interaction requires prerequisites. | 0 / 0 | 0 / 0 |  |
