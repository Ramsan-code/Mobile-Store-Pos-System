# Checkpoint continuation · 2026-12-16

Resumed after **C15 PASS**, the Settings skip-link draft-protection check. The previous run had visited all 15 demo routes and the fallback. Its 722 observed control states and 49 scripted and API cases remain preserved. This run used headed Playwright Chromium 149.0.7827.55, one worker, and the disposable local fixture. It added **16 browser cases**, with **14 PASS and 2 FAIL**. A clean-profile test restored actual image bytes. The localhost API preflight retained the four existing expected guard outcomes separately.

## New executed cases

| Case | Check | Result | Evidence |
|---|---|---|---|
| D01 | Owner, Manager and Cashier menus and direct navigation against all 14 workspace routes | PASS | [Role checks](followup/test-results/chromium-resume-preview.json) |
| D02 | Hold Enter during checkout and verify exactly one sale, payment and stock decrement | PASS | [Browser results](test-results/chromium-resume.json) |
| D03 | Submit a stale sale from a second tab and verify the first sale is preserved | PASS | [Browser results](test-results/chromium-resume.json) · [Stale-tab error](screenshots/chromium-D03-stale-tab.png) |
| D04 | Receive an IMEI, reject a duplicate, reserve, release and remove the disposable unit | PASS | [Browser results](test-results/chromium-resume.json) |
| D05 | Record a same-day salary advance and repayment and verify outstanding balance | FAIL | [Browser results](followup/test-results/chromium-resume-preview.json) · [Screenshot](followup/screenshots/chromium-D05-failure.png) · [Trace](followup/traces/chromium-D05.zip) |
| D06 | Rename a customer and view the linked invoice after reload with sales history preserved | PASS | [Browser results](test-results/chromium-resume.json) |
| D07 | Archive and reactivate a catalog listing while preserving historical sales | PASS | [Browser results](test-results/chromium-resume.json) |
| D08 | Export a portable image backup, restore in a new browser context and compare stored bytes | PASS | [Browser results](test-results/chromium-resume.json) |
| D09 | Tap navigation and the cart shortcut, then rotate the emulated viewport with cart state intact | PASS | [Browser results](followup/test-results/chromium-resume-ui.json) · [Screenshot](followup/screenshots/chromium-D09-touch-rotation.png) |
| D10 | Verify Tab and Shift+Tab wrapping and Escape focus return in the product dialog | PASS | [Browser results](followup/test-results/chromium-resume-ui.json) |
| D11 | Identify the clipped control and measure visible Settings inputs at 320 px | FAIL | [Measurements](visual/test-results/chromium-resume-ui.json) · [Field screenshot](visual/screenshots/chromium-D11-token-field.png) · [Trace](visual/traces/chromium-D11.zip) |
| D12 | Inspect browser accessibility roles for checkout and Settings and verify high contrast persists | PASS | [Accessibility tree](followup/test-results/chromium-resume-ui.json) · [High contrast](followup/screenshots/chromium-D12-high-contrast.png) |
| D13 | Measure one throttled cold-cache POS navigation in the built demo | PASS | [Lab metrics](followup/test-results/chromium-resume-ui-preview.json) |
| D14 | Verify salary paid totals at the November and December boundary | PASS | [Browser results](edge/test-results/chromium-resume-edge-preview.json) |
| D15 | Reject a corrupted backup PNG and preserve current records and IndexedDB image | PASS | [Browser results](edge/test-results/chromium-resume-edge-preview.json) |
| D16 | Verify unsaved Settings survives browser Back and the discard prompt after a skip link | PASS | [Browser results and warning](edge/test-results/chromium-resume-edge-preview.json) |

D01 initially sampled the menu before the shell was ready. The completed rerun waited for the shell and passed. Both D05 runs displayed the incorrect balance. D11 was rerun to capture the named field on-screen. The prior runs, original assertions and failure evidence remain in place. D16 reproduced the recorded router warning and preserved the unsaved draft when the prompt was dismissed.

## Coverage disposition

| Prior matrix area | Current disposition | Evidence or blocker |
|---|---|---|
| N01 · Local pages and controls | PASS for the captured inventory | All declared routes and the fallback already had browser evidence. The seven disabled-state rows remain explicitly blocked in those states. The new run tested enabled paths where applicable. |
| N02 · Repeated and concurrent actions | PASS for local repeated checkout, stale-tab rejection, corrupt restore and browser Back | D02, D03, D15, D16. Hosted latency, interrupted transactions and concurrent use depend on B03 and B08. |
| N03 · Catalog and stock lifecycle | PASS for tested workflows | Prior C12 and new D04, D07. Two existing-product tracking toggles remain disabled in their captured states. |
| N04 · Customer and repair lifecycle | PASS for tested workflows | Customer edit and linked invoice readback in D06. Prior headed controls exercised repair edit, and C06 covered filter and delete confirmation. |
| N05 · Finance and payroll | FAIL for advance balance. PASS for month selection | D05, D14 and prior F08/F09. Keep the payroll balance issue open before using advances for shop accounting. |
| N06 · POS and reports | PASS for the documented local variants | Prior C02/C03/C08 and F16 covered discount, cart controls, print invocation, disclosures and invoice search. New D02/D03 cover duplicate and stale checkout. |
| N07 · Settings | FAIL for the development token field at 320 px. PASS for sampled preferences | D11/D12 and prior C07/C10/C11/C14. The built demo hides the token form. The enlarged Tamil invoice preview remains open as QA-02. |
| N08 · Browser engines | BLOCKED for Firefox, Edge, WebKit and native Safari | Chromium and Chrome have evidence. Installed Firefox could not run under Playwright in its Snap integration. Edge and WebKit are unavailable to the audit. Native Safari needs an Apple device. |
| N09 · Responsive and device QA | PASS for emulated touch and rotation. BLOCKED for real devices | D09. Physical touch, real soft keyboard and orientation depend on access to representative counter devices. |
| N10 · Accessibility | PASS for the targeted browser checks. BLOCKED for full conformance assessment | D10/D12 and prior C01/C04. Full contrast, target-size exceptions, assistive-technology output and a complete WCAG assessment need dedicated accessibility evidence. |
| N11 · Performance | PASS for one local lab sample. BLOCKED for hosted and representative-device results | D13 sampled LCP 1,496 ms, FCP 1,496 ms, CLS 0.00030 and TTFB 11 ms under 100 ms configured latency and 200,000 B/s download. Field INP, production timings, TBT, sustained memory and query performance remain unmeasured. |
| N12 · Defensive evidence | PASS for the limited local artifact check. BLOCKED for deployed assessment and comprehensive history review | Selected PEM and credential-bearing URI patterns found no matches in the clean demo bundle. The named sensitive file paths did not occur in reachable Git history. A complete historical content scan and deployed headers are outside that evidence. [Sanitized result](test-results/artifact-check.json) |
| B01/B02 · Identity and roles | BLOCKED | Hosted Firebase sign-in, verification, reset, refresh, revocation, and connected Owner/Manager/Cashier isolation and account changes require approved identities and targets. Demo role access passed D01. |
| B03/B05/B09 · Atlas and recovery | BLOCKED | Both local endpoints have guard evidence. Hosted Atlas read/save/checkout/lookup/backup/account actions, transaction durability, indexes, and separate restore are pending an approved workspace, access, and cleanup scope. D08/D15 cover browser-only recovery. |
| B04 · Cloudinary | BLOCKED | Local image controls and unconfigured endpoint behavior have evidence. Connected upload, delivery, replacement and readback require approved folders, scoped keys and cleanup. |
| B06/B07 · Scanner and printer | BLOCKED | Driver, feed, cutter, USB/Bluetooth scanners and physical checkout need shop hardware. Browser and PDF evidence remain available. |
| B08 · Hosted runtime | BLOCKED | Deployed headers, cold starts, service load and latency are outside the authorized localhost run. |

The unsupported integrations and unapproved extensions retain their NOT APPLICABLE disposition. Hosted acceptance stays at 3 PASS and 15 BLOCKED. [Prior execution matrix](../03_TEST_EXECUTION_MATRIX.md) · [Known and new defects](../04_BUG_REPORT.md)
