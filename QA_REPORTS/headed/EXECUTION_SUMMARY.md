# Headed browser execution · 2026-12-16

Playwright Chromium 149.0.7827.55 ran in headed mode with one serial worker. The browser opened all 15 declared local pages and the unknown-route fallback. The individual sweep used the credential-free development server and build preview with disposable records and API requests blocked. Dedicated browser cases exercised localhost developer connection forms and recorded the actual 503 responses from the unconfigured endpoints.

The final Control Matrix has **722 individual records**, with **715 PASS**, **7 BLOCKED**, **0 FAIL**, and **0 NOT TESTED** in the captured control states. The seven controls were disabled in those states. They include empty-cart discount and checkout, an out-of-stock product, two existing-product IMEI tracking toggles, and Settings Save and Cancel before an edit. Enabled checkout, discount, Save and Cancel behavior passed separate cases. The sweep recorded 26 passing form-submit interactions.

The separate scripted and API suite has **47 PASS and 2 FAIL** across 49 cases. Both failures reproduced the existing typography and layout defects. The 320 px payroll card hid the full salary total, and the Tamil 130% invoice preview table extended past its card. The 390 px drawer case passed after waiting for the mobile layout. [Defects](../04_BUG_REPORT.md) · [Payroll screenshot](screenshots/chromium-R05-failure.png) · [Payroll trace](traces/chromium-R05.zip) · [Tamil preview screenshot](screenshots/chromium-R06-failure.png) · [Tamil preview trace](traces/chromium-R06.zip)

Each control record includes the captured UI outcome and relevant requests, responses, request failures and console output. The individual sweep recorded one React Router warning after using the Settings skip link. C15 reproduced the warning and verified that dismissing the navigation prompt kept the draft and left the stored settings intact. [Draft verification](draft-check/test-results/chromium-controls.json)

The control matrix uses the completed Products and Settings retest and explicit follow-up assertions for initial interaction observations. Raw initial and retest records and screenshots remain in the evidence directory. Scripted results use the last definitive rerun for each ID. Connected identities, provider storage and physical devices remain outside this local run.

[Individual control matrix](CONTROL_MATRIX.md) · [Effective JSON](test-results/verified-controls.json) · [Initial raw sweep](test-results/interaction-controls.json) · [Products and Settings retest](rechecks/test-results/interaction-controls.json)

| Case | Observed workflow | Status | Evidence |
|---|---|---|---|
| S01 | Entry, desktop navigation and screenshots for each Owner route | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| A01 | Cashier POS access, hidden Users, direct route redirect | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| A02 | Manager authorized Products and Owner-only routes hidden | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F01 | Cash barcode sale, sequential keyboard, refresh and persisted records | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F02 | Select serialized phone and finish card sale | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F03 | Credit validation and partial payment | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F04 | Accessory quantity validation and adjustment | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F05 | Create bilingual category and disposable product | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F06 | Create customer and record separate repayment | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F07 | Reject repair overpayment, create ticket and advance status | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F08 | Income, expenses and report period controls | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F09 | Record synthetic mobile reload and staff salary | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F10 | Save shop profile and persist Tamil and display preferences | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F11 | Portable backup download and UI restore | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F12 | Offline checkout without network call | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F13 | Local image upload and IndexedDB persistence | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| E01 | Browser history navigation and direct unknown URL | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| X01 | Keyboard modal Escape and focus restoration | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| P01 | Local browser navigation timings | PASS | [Browser or API result](test-results/chromium-workflows.json) |
| F14 | Catalog search, empty state, price edit and history preservation | PASS | [Browser or API result](test-results/chromium-extended.json) |
| F15 | Create demo account, reject duplicate and disable the disposable profile | PASS | [Browser or API result](test-results/chromium-extended.json) |
| F16 | Download report CSV and search an invoice | PASS | [Browser or API result](test-results/chromium-extended.json) |
| F17 | Reject invalid restore and rehearse simulated backup copy | PASS | [Browser or API result](test-results/chromium-extended.json) |
| F18 | Use all four local image controls and reject a non-image | PASS | [Browser or API result](test-results/chromium-extended.json) |
| R01 | Viewport and overflow sweep | PASS | [Browser or API result](test-results/chromium-layout.json) |
| R02 | Drawer keyboard dismissal and mobile POS scan | PASS | [Browser or API result](final-recheck/test-results/chromium-layout.json) |
| R03 | Drawer keyboard dismissal and mobile POS scan | PASS | [Browser or API result](test-results/chromium-layout.json) |
| R04 | Drawer keyboard dismissal and mobile POS scan | PASS | [Browser or API result](test-results/chromium-layout.json) |
| R05 | Read the complete monthly payroll amount at 320 px | FAIL | [Browser or API result](test-results/chromium-layout.json) |
| R06 | Keep the invoice preview table inside its card at 130% Tamil display size | FAIL | [Browser or API result](test-results/chromium-layout.json) |
| C01 | Keyboard skip link moves focus to main on all workspace routes | PASS | [Browser or API result](rechecks/test-results/chromium-controls.json) |
| C02 | Cart quantity, discount, removal and payment controls | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C03 | Receipt actions call browser print and return to a new cart | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C04 | Table regions accept focus and keyboard scrolling when columns overflow | PASS | [Browser or API result](final-recheck/test-results/chromium-controls.json) |
| C05 | Archive a disposable catalog listing while preserving its historical sale | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C06 | Repair filters and confirmed deletion of the synthetic repair | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C07 | Change display toggles and restore defaults | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C08 | Toggle every report disclosure and inspect its corresponding content | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C09 | Exercise unconfigured localhost cloud and Atlas forms with a synthetic placeholder | PASS | [Browser or API result](followup/test-results/chromium-controls.json) |
| C10 | Discard shop draft and verify named color presets | PASS | [Browser or API result](final-recheck/test-results/chromium-controls.json) |
| C11 | Add, select, replace and remove a disposable background image | PASS | [Browser or API result](final-recheck/test-results/chromium-controls.json) |
| C12 | Verify default filter controls and disabled checkout and out-of-stock states | PASS | [Browser or API result](validation/test-results/chromium-controls.json) |
| C13 | Select both category drafts and clear them with New category | PASS | [Browser or API result](final-recheck/test-results/chromium-controls.json) |
| C14 | Restore business and invoice draft defaults with the original records preserved | PASS | [Browser or API result](final-recheck/test-results/chromium-controls.json) |
| C15 | Check draft protection after activating the Settings skip link | PASS | [Browser or API result](draft-check/test-results/chromium-controls.json) |
| API01 | GET /api/atlas returned 405 method | PASS | [Browser or API result](test-results/localhost-api.json) |
| API02 | POST /api/atlas returned 403 origin | PASS | [Browser or API result](test-results/localhost-api.json) |
| API03 | POST /api/atlas returned 503 configuration | PASS | [Browser or API result](test-results/localhost-api.json) |
| API04 | POST /api/cloudinary returned 503 unconfigured | PASS | [Browser or API result](test-results/localhost-api.json) |
