# Defect verification

All four original reproductions ran in headed Chromium with disposable localhost data. Historical screenshots and traces remain in place.

| Defect | Status | Original reproduction and follow-up |
|---|---|---|
| QA-03 | VERIFIED RESOLVED | D05 recorded a LKR 2,500 advance and LKR 750 repayment and displayed LKR 1,750. Further repayments of LKR 1,750 and 100 each displayed LKR 0. A later LKR 525 advance remained LKR 525 after refresh, with all five ledger entries retained. D17 and D14 passed backdated order and monthly totals. [D05 and D17](test-results/chromium-resume.json) · [D14](test-results/chromium-resume-edge.json) |
| QA-01 | VERIFIED RESOLVED | R05 displayed the complete LKR 20,000 at 320 px. R07 passed all 63 combinations of seven widths, three languages and three text scales. [Measurements](test-results/chromium-layout.json) |
| QA-02 | VERIFIED RESOLVED | R06 fit the 130% Tamil table inside its card. R08 passed 18 preview combinations and checked keyboard scrolling at narrow widths. R09 rendered English and Tamil receipts at 58 mm and 80 mm. All four were one page and contained the expected totals. [Preview](test-results/chromium-layout.json) · [Printing](test-results/chromium-print-regression.json) · [Paper sizes](logs/receipt-metrics.log) · [Extracted totals](test-results/receipt-text.json) |
| QA-04 | VERIFIED RESOLVED | D11 fit the development token field at 320 px. D18 verified English and Tamil bounds and focus at 320, 375 and 1440 px, a long masked synthetic value, Tab and Shift+Tab navigation, and submission by Enter. The endpoint returned the expected 503 unconfigured response. [Cases and response](test-results/chromium-resume-ui.json) |

The Playwright JSON keeps relevant console and network events. Payroll checks reported no provider writes, and the development-token check exercised the existing localhost guard. The receipt renders were browser-generated. [Before and after captures](04_BEFORE_AFTER_COMPARISON.md)
