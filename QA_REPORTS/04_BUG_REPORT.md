# Confirmed defects

The [approved-scope retest](post-fix/approved-implementation/02_DEFECT_VERIFICATION.md) records the latest outcomes. Original observations and images remain below.

## QA-01 · Monthly payroll amount is clipped on a narrow screen

| Field | Result |
|---|---|
| Severity and priority | P2 medium. The financial summary conceals the amount on a supported viewport. |
| Affected page, feature and role | Employees, monthly payroll summary, demo Owner. |
| Browser and viewport | Playwright Chromium 149.0.7827.55, 320 × 844 CSS px, default demo display size at 115%. |
| Preconditions | Clean localhost demo with the practical QA fixture and the Owner profile. The fixture has one active employee with LKR 20,000 monthly salary. |
| Reproduction | Enter the workspace, open Employees and read the monthly payroll card on the 320 px viewport. |
| Expected | The full amount LKR 20,000 is visually readable. |
| Actual | The card shows `LKR …`. The amount element has 123 px of visible width and 204 px of scroll width. Its computed text overflow is ellipsis. |
| Console and HTTP | The layout suite recorded zero console warnings, console errors or failed HTTP responses. |
| Source | [Monthly payroll component](../src/pages/Employees.tsx#L18) · [Metric and mobile grid CSS](../src/modules.css#L1) |
| Verified cause | The card uses a narrow mobile grid column and the shared metric CSS forces one line with hidden overflow and ellipsis. |
| Proposed correction | Allow the financial value to wrap or give it a wider card at narrow widths, then verify Tamil, English and the three display sizes. |
| Status | VERIFIED RESOLVED locally. R05 passed at 320 px and the expanded R07 passed 63 locale, display size, and viewport combinations. |

[After screenshot](post-fix/QA-01/verified/screenshots/chromium-R05-payroll-320-fixed.png) · [Playwright regression](post-fix/QA-01/verified/test-results/chromium-layout.json) · [Failure screenshot](screenshots/chromium-R05-failure.png) · [Playwright trace](traces/chromium-R05.zip) · [Assertion and measurement](test-results/chromium-layout.json)

## QA-02 · Tamil invoice preview table overflows its card at 130%

| Field | Result |
|---|---|
| Severity and priority | P3 low. The settings preview looks broken at the supported enlarged display size. This test covers the settings preview. |
| Affected page, feature and role | Settings, invoice preview, demo Owner. |
| Browser and viewport | Playwright Chromium 149.0.7827.55, 1440 × 900 CSS px. |
| Preconditions | Credential-free QA demo with Owner access and the default invoice preview. |
| Reproduction | Open Settings. Choose Extra large display and Tamil, then scroll to the invoice preview. |
| Expected | The headings and amounts stay inside the preview card. |
| Actual | The table’s right edge is at x=1072 and the card’s at x=945. The final columns extend 127 CSS px beyond the card. |
| Console and HTTP | No browser console warnings, errors or failed HTTP responses in R06. |
| Source | [Invoice preview styles](../src/admin.css#L42) · [Shared receipt and preview](../src/pages/Pos.tsx#L167) |
| Cause | The table’s minimum content width with enlarged Tamil headings exceeds the independently capped preview card. |
| Proposed correction | Let the preview table reflow inside its card, then verify both languages and all display sizes. Recheck printed output after the presentation change. |
| Status | VERIFIED RESOLVED locally. R06 passed at 1440 px and 130% Tamil. R08 passed the preview matrix and R09 rendered four one-page English and Tamil receipts. |

[After screenshot](post-fix/QA-02/completed/screenshots/chromium-R06-tamil-preview-fixed.png) · [Playwright regression](post-fix/QA-02/completed/test-results/chromium-layout.json) · [Failure screenshot](screenshots/chromium-R06-failure.png) · [Playwright trace](traces/chromium-R06.zip) · [Assertion](test-results/chromium-layout.json)

## QA-03 · Repayment recorded without reducing the displayed employee advance balance

| Field | Result |
|---|---|
| Severity and priority | P2 medium. The displayed employee advance balance is incorrect after repayment. |
| Page and scope | Employees in the credential-free local demo. Reproduced in Vite development and build preview. |
| Reproduction | For the synthetic QA Staff employee, record LKR 2,500 as an advance and LKR 750 as an advance repayment on the same day. |
| Expected | The advance balance reads LKR 1,750. Salary paid stays LKR 0. |
| Actual | Both ledger entries are saved and salary paid stays LKR 0. The displayed advance balance stays LKR 2,500. |
| Cause in the tested sequence | New payments are prepended. The balance reduction then evaluates the latest repayment before the earlier advance and clamps it to zero before adding the advance. |
| Status | VERIFIED RESOLVED locally. D05 displays LKR 1,750 after the original repayment and passes full and excess repayment, history and refresh checks. D17 and D14 also passed. |

[After screenshot](post-fix/QA-03/screenshots/chromium-D05-payroll-advance-fixed.png) · [Playwright regression](post-fix/QA-03/test-results/chromium-resume.json) · [Expanded payroll evidence](post-fix/approved-implementation/test-results/chromium-resume.json) · [Calculation and insertion order](../src/pages/Employees.tsx#L14) · [Screenshot](resume/followup/screenshots/chromium-D05-failure.png) · [Trace](resume/followup/traces/chromium-D05.zip)

## QA-04 · Development token input extends beyond the 320 px viewport

| Field | Result |
|---|---|
| Severity and priority | P3 low. The narrow development-only Cloud image sync form clips the token input. |
| Page and scope | Settings in the credential-free Vite development demo at 320 CSS px. The preview build hides the field. |
| Reproduction | Open Settings as demo Owner, use a 320 px viewport, and scroll to Cloud image sync. |
| Expected | The token field fits within the viewport. |
| Actual | The 335 px input extends to x=366.39, about 46 px beyond the right edge. |
| Status | VERIFIED RESOLVED locally. D11 passed at 320 px. D18 verified focus, a long masked synthetic value, keyboard submission and the expected unconfigured localhost response. |

[After screenshot](post-fix/QA-04/screenshots/chromium-D11-token-field-fixed.png) · [Playwright regression](post-fix/QA-04/test-results/chromium-resume-ui.json) · [Cloud form](../src/components/CloudMediaPanel.tsx) · [Screenshot](resume/visual/screenshots/chromium-D11-token-field.png) · [Trace](resume/visual/traces/chromium-D11.zip)
